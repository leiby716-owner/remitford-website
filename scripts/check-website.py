from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import xml.etree.ElementTree as ET
import subprocess, sys, re
root=Path(__file__).resolve().parent.parent
errors=[]
class Page(HTMLParser):
    def __init__(self,path):
        super().__init__(); self.path=path; self.title=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="title": self.title=True
        if tag=="img" and not a.get("alt") and "alt" not in a: errors.append(f"{self.path.name}: image missing alt attribute")
        if tag=="form" and "inquiry" in a.get("class","").split():
            if a.get("method","").upper()!="POST" or not a.get("action","").startswith("https://script.google.com/"): errors.append(f"{self.path.name}: inquiry form endpoint or method invalid")
        for key in ("href","src"):
            value=a.get(key)
            if not value: continue
            u=urlsplit(value)
            if u.scheme or u.netloc or not u.path: continue
            dest=(root / unquote(u.path.lstrip("/"))) if u.path.startswith("/") else (self.path.parent / unquote(u.path))
            if dest.is_dir(): dest=dest/"index.html"
            if not dest.exists(): errors.append(f"{self.path.name}: missing {value}")
pages=list(root.glob("*.html"))
for path in pages:
    p=Page(path); p.feed(path.read_text(encoding="utf-8"))
    if not p.title: errors.append(f"{path.name}: missing title")
for path in root.glob("*.js"):
    result=subprocess.run(["node","--check",str(path)],capture_output=True,text=True)
    if result.returncode: errors.append(result.stderr)
tree=ET.parse(root/"sitemap.xml")
for loc in tree.findall(".//{*}loc"):
    path=unquote(urlsplit(loc.text).path).lstrip("/") or "index.html"
    if not (root/path).exists(): errors.append("Sitemap missing: "+path)

# Each sitemap URL should describe a distinct page, including when JavaScript is disabled.
seen_fields = {}
for loc in tree.findall(".//{*}loc"):
    file = root / (unquote(urlsplit(loc.text).path).lstrip("/") or "index.html")
    if not file.is_file():
        continue
    source = file.read_text(encoding="utf-8")
    for field, pattern in {
        "title": r"<title>(.*?)</title>",
        "description": r'<meta name="description" content="([^"]+)"',
        "canonical": r'<link rel="canonical" href="([^"]+)"',
    }.items():
        values = re.findall(pattern, source, re.I | re.S)
        if len(values) != 1 or not values[0].strip():
            errors.append(f"{file.name}: expected one nonempty {field}")
            continue
        value = values[0].strip()
        if field == "canonical" and value != loc.text:
            errors.append(f"{file.name}: canonical does not match sitemap")
        key = (field, value.casefold())
        if key in seen_fields:
            errors.append(f"{file.name}: duplicate {field} with {seen_fields[key]}")
        seen_fields[key] = file.name

# Regression checks for the business model and the most important conversion pages.
homepage=(root/"index.html").read_text(encoding="utf-8")
catalog=(root/"catalog.html").read_text(encoding="utf-8")
application=(root/"business-application.html").read_text(encoding="utf-8")
shared=(root/"cookie-consent.js").read_text(encoding="utf-8")
for phrase in ("Full accounts receivable management", "Overdue balances", "One invoice or a small group"):
    if phrase.casefold() not in homepage.casefold(): errors.append("Homepage missing service category: "+phrase)
for phrase in ("Manage all our accounts receivable", "Collections on a few overdue invoices", "Collections on one unpaid invoice"):
    if phrase not in application: errors.append("Business application missing choice: "+phrase)
if '<form class="inquiry"' not in application or 'method="POST"' not in application:
    errors.append("Business application POST form missing")
if "remitford-logo%20(1).jpg" not in homepage or "remitford-logo%20(1).jpg" not in catalog:
    errors.append("Official brand logo missing from a key page")
if len(__import__("re").findall(r'<article class="cat-card"', catalog)) != 12:
    errors.append("Catalog must contain 12 industry cards")
if len(__import__("re").findall(r'<article class="cat-service"', catalog)) != 6:
    errors.append("Catalog must contain 6 service cards")
for card in __import__("re").findall(r'<article class="cat-card"[\s\S]*?</article>', catalog):
    if '<img ' not in card or 'alt=' not in card:
        errors.append("Catalog card has no accessible photograph")
for card in __import__("re").findall(r'<article class="cat-service"[\s\S]*?</article>', catalog):
    if '<img ' not in card or 'alt=' not in card:
        errors.append("Service card has no accessible photograph")
if "remitford-photos.js" not in shared: errors.append("Approved photo loader missing")
if not (root/"404.html").exists(): errors.append("Branded not-found page missing")

print(f"Checked {len(pages)} HTML pages, JavaScript syntax, catalog cards, application options and sitemap.")
for e in sorted(set(errors)): print(e)
sys.exit(bool(errors))
