from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import xml.etree.ElementTree as ET
import subprocess, sys
root=Path(__file__).resolve().parent.parent
errors=[]
class Page(HTMLParser):
    def __init__(self,path):
        super().__init__(); self.path=path; self.title=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="title": self.title=True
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
print(f"Checked {len(pages)} HTML pages, JavaScript syntax and sitemap.")
for e in sorted(set(errors)): print(e)
sys.exit(bool(errors))
