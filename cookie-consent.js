/* Remitford consent manager: no optional analytics before affirmative consent. */
(()=>{
"use strict";
const KEY="remitford_cookie_choice_v5";
const LEGACY="remitford_analytics_consent_v4";
const GA="G-4E2NY7K4G8";
let analyticsStarted=false;
const get=()=>{try{return localStorage.getItem(KEY)}catch(_){return null}};
const save=value=>{try{localStorage.setItem(KEY,value)}catch(_){}};
function stopAnalytics(){window["ga-disable-"+GA]=true;try{document.cookie.split(";").forEach(entry=>{const name=entry.trim().split("=")[0];if(name==="_ga"||name.startsWith("_ga_")){for(const domain of ["","; domain=.remitford.com","; domain=remitford.com"])document.cookie=name+"=; Max-Age=0; path=/"+domain}})}catch(_){}}
function startAnalytics(){
 if(analyticsStarted)return;
 analyticsStarted=true;
 window["ga-disable-"+GA]=false;
 window.dataLayer=window.dataLayer||[];
 window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};
 window.gtag("js",new Date());
 window.gtag("config",GA,{allow_google_signals:false,allow_ad_personalization_signals:false});
 const tag=document.createElement("script");tag.async=true;tag.src="https://www.googletagmanager.com/gtag/js?id="+encodeURIComponent(GA);document.head.append(tag);
}
function closeDialog(){const dlg=document.getElementById("cookie-dialog");if(!dlg)return;if(dlg.open)dlg.close();dlg.remove()}
function choose(value){save(value);closeDialog();if(value==="yes")startAnalytics();else stopAnalytics()}
function show(){
 const existing=document.getElementById("cookie-dialog");if(existing){if(!existing.open)existing.showModal();return}
 const dlg=document.createElement("dialog");dlg.id="cookie-dialog";dlg.setAttribute("aria-labelledby","cookie-title");
 dlg.innerHTML='<img src="./remitford-logo%20(1).jpg" alt="Remitford LLC"><h2 id="cookie-title">Your privacy choices</h2><p>Essential browser storage supports site preferences. Optional analytics helps us understand visits to our public website only if you agree.</p><p>Choose your preference below. You can change it anytime using Cookie settings in the footer.</p><div class="cookie-actions"><button type="button" class="btn" data-rf-consent="yes">Accept optional analytics</button><button type="button" class="btn outline" data-rf-consent="no">Decline optional analytics</button></div><details class="cookie-extra"><summary>Customize preferences</summary><p>Essential preferences: always available. Optional analytics: disabled until enabled.</p><label class="rf-cookie-check"><input type="checkbox" id="rf-analytics-option"> Enable optional analytics</label><button type="button" class="btn" id="rf-save-cookie">Save preferences</button></details><p><a href="./privacy.html">Read our privacy notice</a></p>';
 document.body.append(dlg);
 dlg.querySelectorAll("[data-rf-consent]").forEach(button=>button.addEventListener("click",()=>choose(button.dataset.rfConsent)));
 dlg.querySelector("#rf-analytics-option").checked=get()==="yes";
 dlg.querySelector("#rf-save-cookie").addEventListener("click",()=>choose(dlg.querySelector("#rf-analytics-option").checked?"yes":"no"));
 dlg.addEventListener("cancel",e=>{e.preventDefault();});
 if(typeof dlg.showModal==="function")dlg.showModal();else dlg.setAttribute("open","");
}
function init(){
 // Show one fresh consent request for the updated setup, but respect previous refusal.
 const choice=get();
 if(choice==="yes")startAnalytics();else stopAnalytics();
 if(choice!=="yes"&&choice!=="no")show();
 if(!document.querySelector("[data-rf-cookie-settings]")){
  const button=document.createElement("button");button.type="button";button.className="cookie-settings btn outline";button.dataset.rfCookieSettings="1";button.textContent="Cookie settings";button.addEventListener("click",show);
  const footer=document.querySelector("footer");
  if(footer)footer.append(button);else document.body.append(button);
 }
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();


(()=>{"use strict";
function init(){
if(document.getElementById("rf-chat"))return;
const host=document.createElement("aside");host.id="rf-chat";host.setAttribute("aria-label","Remitford virtual website assistant");
host.innerHTML='<button id="rf-launch" type="button" aria-expanded="false" aria-controls="rf-panel"><span aria-hidden="true">💬</span> Chat with Remitford</button><section id="rf-panel" hidden aria-label="Remitford virtual assistant"><div class="rf-chat-head"><img src="./remitford-logo%20(1).jpg" alt="Remitford LLC"><button type="button" id="rf-close" aria-label="Close chat">×</button></div><div class="rf-chat-sub">Remitford virtual assistant · Automated answers</div><div id="rf-log" role="log" aria-live="polite" aria-relevant="additions"></div><div id="rf-topics"></div><form id="rf-ask"><label class="rf-sr" for="rf-question">Your question</label><input id="rf-question" maxlength="350" placeholder="Type your question…" autocomplete="off"><button type="submit" aria-label="Send question">Send</button></form><div class="rf-chat-note">Automated responses, not a live employee. Do not share names of debtors, account numbers or financial details. <a href="./contact.html">Contact our team</a>.</div></section>';
document.body.append(host);
const $=id=>host.querySelector(id),panel=$("#rf-panel"),launch=$("#rf-launch"),log=$("#rf-log"),input=$("#rf-question"),topics=$("#rf-topics");
let previous="",turns=0;
const replies={
services:{text:"We can take over the agreed collections workflow for your business, or help with just one overdue invoice. That can include organized follow-up, tracking responses and reporting. Are you looking to hand over your whole collections process or a particular unpaid account?",url:"services.html",label:"Explore our services"},
takeover:{text:"Yes. If you want to hand over your collections process, we can discuss taking responsibility for the agreed follow-up work, customer communication and account reporting. We define the scope and approvals together before starting. Would you like to tell us about your business?",url:"outsourced-collections.html",label:"Full collections management"},
invoices:{text:"Absolutely. You can ask us to review a single unpaid invoice or several overdue accounts. We'll discuss the supporting records, the follow-up approach and the terms before any work begins.",url:"overdue-accounts.html",label:"Overdue invoice services"},
fees:{text:"For collections under our standard contingency arrangement, there is no upfront collection fee. The commission and terms depend on the services agreed in writing. Would you like to request a consultation about your accounts?",url:"business-application.html",label:"Request a consultation"},
locations:{text:"Remitford works with businesses across the United States. Whether we can accept a particular account depends on the account details and applicable requirements. What type of collections help do you need?",url:"services.html",label:"Nationwide business services"},
process:{text:"We start by understanding what you want us to handle. Next, we review the available account information and agree on responsibilities, fees and approvals in writing. After that, we document follow-ups and keep you informed. Would you like to discuss getting started?",url:"collection-process.html",label:"See how it works"},
reporting:{text:"We can discuss account activity reports, outstanding balances, payments, unresolved questions and next steps as part of your service arrangement. Existing clients can contact our team for account-specific updates.",url:"client-support.html",label:"Client support"},
payment:{text:"For payment questions or account verification, please call 929-627-3221. This chat cannot look up balances or take payments, so please don't enter payment details here.",url:"payment-assistance.html",label:"Payment assistance"},
dispute:{text:"I can point you to the right place, but I can't investigate an individual account here. Please contact Remitford directly so your question can be reviewed through an appropriate channel.",url:"disputes.html",label:"Account questions and disputes"},
contact:{text:"Of course. You can call Remitford at 929-627-3221, email leo@remitford.com, or send a message through our contact page. This chat is automated, so a team member isn't typing these replies.",url:"contact.html",label:"Contact our team"},
start:{text:"Happy to help you get started. Tell us whether you're interested in full collections management or selected overdue invoices. You can also send your business inquiry directly through our consultation page.",url:"business-application.html",label:"Request a consultation"},
privacy:{text:"Please keep private account information out of this chat. For sensitive documents or account-specific questions, contact our team to arrange an appropriate way to share information.",url:"information-security.html",label:"Information security"}
};
const rules=[
["payment",/\b(pay|payment|paid|credit card|ach|bank|balance i owe|owe you)\b/i],
["dispute",/\b(dispute|not my debt|incorrect account|wrong balance|validation)\b/i],
["privacy",/\b(private|privacy|secure|security|upload|documents|confidential)\b/i],
["contact",/\b(human|real person|live agent|representative|call|phone|email|speak to|talk to|callback|contact)\b/i],
["locations",/\b(nationwide|united states|all states|state|states|new york|new jersey|where|location|area|country)\b/i],
["fees",/\b(cost|fee|fees|commission|rate|pricing|price|percentage|charge|how much|free)\b/i],
["reporting",/\b(report|reports|statement|portal|login|update on my account|track accounts|reconciliation)\b/i],
["takeover",/\b(take over|takeover|entire|whole|everything|all collections|outsource|full service|full-service)\b/i],
["invoices",/\b(invoice|invoices|overdue|unpaid|past due|one account|few accounts|individual)\b/i],
["process",/\b(how does it work|process|steps|what happens|how do you work)\b/i],
["start",/\b(get started|sign up|apply|application|hire|consultation|begin|interested)\b/i],
["services",/\b(collection|collect|receivable|services|business|help|do you do|what do you do)\b/i]
];
function add(text,who,url,label){const el=document.createElement("div");el.className="rf-msg "+who;const show=()=>{el.classList.remove("rf-typing");el.textContent=text;if(url){const a=document.createElement("a");a.href="./"+url;a.textContent=label;el.append(document.createElement("br"),a)}log.scrollTop=log.scrollHeight};if(who==="rf-bot"&&turns>0){el.classList.add("rf-typing");el.setAttribute("aria-label","Preparing a reply");el.innerHTML='<span aria-hidden="true">●</span><span aria-hidden="true">●</span><span aria-hidden="true">●</span>';log.append(el);log.scrollTop=log.scrollHeight;setTimeout(()=>{el.removeAttribute("aria-label");show()},650)}else{log.append(el);show()}}
const extra={
timeline:{text:"The timing depends on the account, how complete the records are and how the customer responds. We can review your situation and explain the proposed follow-up process, but we don't promise a recovery date.",url:"collection-process.html",label:"Our process"},
documents:{text:"For a business collections review, it helps to have invoices, statements, customer contact details, due dates, and any payment or dispute history. Please don't paste private account records into this chat. Our team can explain how to provide them securely.",url:"account-preparation.html",label:"Preparing an account"},
settlements:{text:"Settlement requests, discounts and payment arrangements should follow the authority agreed with the business client. We can explain how those decisions fit into a collections workflow; we can't approve a particular settlement in this chat.",url:"settlement-inquiries.html",label:"Settlement inquiries"},
industries:{text:"We work with many types of businesses, including wholesalers, retailers, food suppliers, contractors, professional services and other companies managing unpaid receivables. Tell me your industry and whether you need complete takeover or selected account follow-up.",url:"industries.html",label:"Industries we serve"},
eligibility:{text:"We can discuss both small and large account portfolios, including a single overdue invoice. Whether an account is suitable depends on its history, supporting records and applicable requirements.",url:"business-application.html",label:"Discuss your accounts"},
communication:{text:"Professional follow-up can involve calls, written communication, account notes and documented next steps, depending on the arrangement. We aim for clear, respectful communication and a record of what happened.",url:"collection-process.html",label:"How we work"},
client:{text:"If you're an existing business client, our team can help with your account updates, records and next steps. This public chat doesn't access private client records.",url:"client-support.html",label:"Client support"},
hours:{text:"You can reach Remitford at 929-627-3221 or leo@remitford.com. We don't publish fixed office hours or promise an instant personal response.",url:"contact.html",label:"Contact information"},
legal:{text:"Collection rules and required authorizations can vary by state and by account type. Our team reviews the proposed work against applicable requirements before accepting it. For legal advice, please consult a qualified professional.",url:"compliance.html",label:"Compliance information"},
language:{text:"You can browse Remitford's website in the available language options. If you prefer to speak with our team in a particular language, mention that in your inquiry.",url:"language.html",label:"Language options"}
};
const extended=[
["hours",/\b(hour|hours|open|closed|available|weekend|sunday|friday|saturday|appointment|office time)\b/i],
["timeline",/\b(how long|how soon|how fast|time frame|timeline|when will|how many days|duration|quickly|speed)\b/i],
["documents",/\b(document|documents|paperwork|proof|records|receipt|contract|purchase order|need to provide|what do i need|prepare|upload|send you)\b/i],
["settlements",/\b(settle|settlement|discount|negotiate|negotiation|installment|payment plan|arrangement|partial payment)\b/i],
["industries",/\b(industry|industries|restaurant|grocery|wholesale|retail|supplier|contractor|construction|school|caterer|manufacturer|vendor|trucking|medical|dentist)\b/i],
["eligibility",/\b(minimum|maximum|small amount|large amount|how many accounts|one invoice|old debt|aged debt|collectable|eligible|qualify|age of debt)\b/i],
["communication",/\b(call customers|call debtors|follow up|follow-up|reminder|letter|email customers|communication|reach out|contact customers)\b/i],
["client",/\b(existing client|my company|my cases|my portfolio|client portal|client account|client login|my report)\b/i],
["legal",/\b(legal|law|lawyer|attorney|license|licensed|compliance|regulation|state law|court|sue|lawsuit)\b/i],
["language",/\b(spanish|yiddish|hebrew|language|translate|translation)\b/i]
];
function reply(q,selected){
add(q,"rf-user");turns++;
if(/\b(?:ssn|social security|password|routing number|account number|card number)\b|\b\d{9,}\b/i.test(q)){add("For your privacy, please don't share account or payment details here. Contact our team directly for help with a specific account.","rf-bot","contact.html","Contact Remitford");return}
const clean=q.toLowerCase().trim();
if(/^(hi|hello|hey|good morning|good afternoon|good evening)[! .]*$/.test(clean)){add("Hello! Welcome to Remitford. What would you like to know about our services?","rf-bot");return}
if(/^(thanks|thank you|thank you so much|thx|appreciate it)[! .]*$/.test(clean)){add("You're welcome. Is there anything else I can help with?","rf-bot");return}
if(/\b(are you (a |an )?(ai|bot|human|person)|is this ai|real person)\b/i.test(q)){add("I'm Remitford's automated website assistant. I can answer many general questions, but I'm not a live employee or a full AI language model. If you'd like a person, I can show you how to reach our team.","rf-bot","contact.html","Talk to Remitford");return}
const allRules=[...extended,...rules];
let key=selected;
if(!key){
 const matches=allRules.filter(([,rx])=>rx.test(q)).map(([k])=>k);
 key=matches[0];
 if(/\b(yes|yeah|sure|okay|ok|please|tell me more|what about that|and that|explain more)\b/i.test(clean)&&clean.split(/\s+/).length<=4&&previous)key=previous==="services"?"process":previous;
 if(!key&&/\b(collection|business|account|invoice|debt|customer|money|receivable)\b/i.test(q))key="services";
}
if(key){previous=key;const a=extra[key]||replies[key];if(a){add(a.text,"rf-bot",a.url,a.label);return}}
if(/\b(who|what|where|why|when|how|can|could|do|does|is|are|will|would|should)\b/i.test(q)){
add("That's a fair question. I don't have a reliable answer to that specific detail, and I don't want to guess. Remitford's team can give you an accurate answer for your situation. You can call 929-627-3221 or send an inquiry online.","rf-bot","contact.html","Ask our team");return}
add("I can help with general information about Remitford, but I don't have enough information to answer that accurately. You can contact our team directly for a specific answer.","rf-bot","contact.html","Contact our team");
}
function toggle(open){panel.hidden=!open;launch.setAttribute("aria-expanded",String(open));if(open){input.focus();log.scrollTop=log.scrollHeight}else launch.focus()}
launch.addEventListener("click",()=>toggle(panel.hidden));$("#rf-close").addEventListener("click",()=>toggle(false));host.addEventListener("keydown",e=>{if(e.key==="Escape"&&!panel.hidden){e.preventDefault();toggle(false)}});
add("Hi! Welcome to Remitford. I can help you understand our collections services, explain how we work, or show you how to contact our team. What brings you here today?","rf-bot");
for(const [label,key] of [["Full collections takeover","takeover"],["Overdue invoices","invoices"],["Fees & commissions","fees"],["Talk to our team","contact"]]){const b=document.createElement("button");b.type="button";b.textContent=label;b.addEventListener("click",()=>reply(label,key));topics.append(b)}
$("#rf-ask").addEventListener("submit",e=>{e.preventDefault();const q=input.value.trim();if(!q)return;input.value="";reply(q)});
document.querySelectorAll(".quick-contact").forEach(x=>x.remove());
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();

/* Cloudflare Workers AI chat: falls back to existing answers if AI is unavailable. */
(()=>{"use strict";
function init(){
 const host=document.getElementById("rf-chat");if(!host)return;
 const form=host.querySelector("#rf-ask"),input=host.querySelector("#rf-question"),log=host.querySelector("#rf-log"),topics=host.querySelector("#rf-topics");
 if(!form||!input||!log)return;
 const endpoint="https://remitford-ai-chat.leiby716.workers.dev/";
 let history=[],busy=false;
 const append=(message,kind)=>{const el=document.createElement("div");el.className="rf-msg "+kind;el.textContent=message;log.append(el);log.scrollTop=log.scrollHeight;return el};
 async function send(question){
  if(busy||!question)return;
  busy=true;const button=form.querySelector('button[type="submit"]');if(button)button.disabled=true;
  append(question,"rf-user");
  const pending=append("● ● ●","rf-bot rf-typing");
  const next=[...history,{role:"user",content:question}].slice(-10);
  try{
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),18000);
   let response;try{response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:next}),signal:controller.signal})}finally{clearTimeout(timer)}
   if(!response.ok)throw new Error("AI unavailable");
   const data=await response.json();
   if(typeof data.reply!=="string"||!data.reply.trim())throw new Error("Empty reply");
   pending.classList.remove("rf-typing");pending.textContent=data.reply;
   history=[...next,{role:"assistant",content:data.reply}].slice(-10);
  }catch(e){
   pending.classList.remove("rf-typing");
   pending.textContent="The AI assistant is temporarily unavailable. You can still reach Remitford at 929-627-3221 or leo@remitford.com.";
  }finally{busy=false;if(button)button.disabled=false;log.scrollTop=log.scrollHeight}
 }
 form.addEventListener("submit",e=>{e.preventDefault();e.stopImmediatePropagation();const q=input.value.trim();if(!q)return;input.value="";send(q)},true);
 if(topics)topics.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;e.preventDefault();e.stopImmediatePropagation();send(b.textContent.trim())},true);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();

(()=>{const codes='en es fr de it pt ar zh-CN zh-TW ru hi bn ur he yi uk pl nl ro tr fa ko ja vi th id ms tl sw am af sq hy az eu be bs bg ca ceb ny co hr cs da eo et fi fy gl ka el gu ht ha haw hu is ig ga jw kn kk km ku ky lo la lv lt lb mk mg ml mt mi mr mn my ne no ps pa sm gd sr st sn sd si sk sl so su sv tg ta te tk ug uz cy xh yo zu as bho dv doi ee gn ilo kri ckb ln lg mai mni-Mtei lus om qu sa nso ti ts ak'.split(' ');function init(){if(document.getElementById('rf-language-dialog'))return;document.querySelectorAll('a[href]').forEach(a=>{if(['./yiddish.html','yiddish.html'].includes(a.getAttribute('href'))){a.href='./language.html';a.textContent='Change language';a.removeAttribute('lang')}});const nav=document.querySelector('.enterprise-links')||document.querySelector('nav.nav')||document.querySelector('header')||document.body;let b=nav.querySelector('a[href="./language.html"]');if(!b){b=document.createElement('a');b.href='./language.html';nav.append(b)}b.textContent='🌐 Change language';const n=document.createElement('div');n.className='rf-english-only';n.innerHTML='<strong>Remitford communicates in English only.</strong> · Website translation available';const head=document.querySelector('header');if(head)head.insertAdjacentElement('afterend',n);else document.body.prepend(n);const d=document.createElement('dialog');d.id='rf-language-dialog';d.setAttribute('aria-labelledby','rf-language-title');d.innerHTML='<div class="rf-language-head"><h2 id="rf-language-title">Change language</h2><button type="button" class="rf-language-close" aria-label="Close language menu">×</button></div><p>Read public website information in your preferred language.</p><p><strong>Remitford communicates in English only.</strong> All calls, emails, inquiries and staff assistance are in English.</p><label for="rf-language-select">Choose language</label><select id="rf-language-select"></select><div class="rf-language-actions"><button type="button" class="btn" id="rf-translate">Translate public page</button><a href="https://translate.google.com/?op=websites" class="btn outline">More languages</a></div><p class="rf-language-note">Translation opens Google’s public translation service in this tab, where available. Do not submit forms or confidential information in translated copies. For in-place translation, use your browser’s Translate option.</p><a href="./language.html">Language instructions</a>';document.body.append(d);const select=d.querySelector('select');let names;try{names=new Intl.DisplayNames(['en'],{type:'language'})}catch(e){}const list=[...new Set(codes)].map(code=>{let label=code;try{label=names?names.of(code):code}catch(e){}return{code,label}}).sort((a,b)=>a.label.localeCompare(b.label));for(const item of list){const o=document.createElement('option');o.value=item.code;o.textContent=item.label;select.append(o)}select.value='en';function show(e){if(e)e.preventDefault();if(!d.open)d.showModal()}b.addEventListener('click',show);document.querySelectorAll('.rf-language-open').forEach(x=>x.addEventListener('click',show));d.querySelector('.rf-language-close').addEventListener('click',()=>d.close());d.querySelector('#rf-translate').addEventListener('click',()=>{const lang=select.value;if(lang==='en'){d.close();return}const pathname=['/language.html','/yiddish.html'].includes(location.pathname)?'/':location.pathname;const u=new URL('https://translate.google.com/translate');u.searchParams.set('sl','en');u.searchParams.set('tl',lang);u.searchParams.set('u','https://remitford.com'+pathname);location.assign(u.href)});document.querySelectorAll('form.inquiry').forEach(f=>{const p=document.createElement('p');p.className='rf-form-language';p.textContent='Please submit this inquiry in English. Remitford communicates in English only.';f.prepend(p)});const chat=document.querySelector('.rf-chat-sub');if(chat)chat.textContent='Automated assistant · English only · General information';}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init()})();


(()=>{function simplify(){const nav=document.querySelector('nav.nav');if(nav&&!nav.classList.contains('simple-nav')){const current=location.pathname.split('/').pop()||'index.html';nav.outerHTML="<nav class=\"nav simple-nav\" aria-label=\"Main navigation\"><a href=\"./index.html\">Home</a><a href=\"./services.html\">Services</a><a href=\"./industries.html\">Industries</a><a href=\"./customer-help.html\">Customer help</a><details class=\"simple-more\"><summary>More</summary><div class=\"simple-menu\"><a href=\"./about.html\">About us</a><a href=\"./client-access.html\">Existing clients</a><a href=\"./resources.html\">Resources &amp; FAQs</a><a href=\"./document-center.html\">Documents</a><a href=\"./commission-calculator.html\">Commission calculator</a><a href=\"./recovery-calculator.html\">Recovery calculator</a><a href=\"./consultation.html\">Request a consultation</a><a href=\"./careers.html\">Careers</a><a href=\"./website-search.html\">Search website</a><a href=\"./site-directory.html\">All website pages</a></div></details><a href=\"./contact.html\">Contact</a><a href=\"./language.html\" class=\"simple-language\">Change language</a></nav>";const n=document.querySelector('nav.simple-nav');n.querySelectorAll('a').forEach(a=>{if(a.getAttribute('href')==='./'+current)a.setAttribute('aria-current','page')});const link=n.querySelector('.simple-language');link.addEventListener('click',e=>{const d=document.getElementById('rf-language-dialog');if(d&&typeof d.showModal==='function'){e.preventDefault();if(!d.open)d.showModal()}})}document.querySelectorAll('.enterprise-bar').forEach(x=>x.remove());const actions=document.querySelector('.head-actions');if(actions){actions.innerHTML='<a class="btn outline" href="./payment-assistance.html">Payment assistance</a><a class="btn" href="./business-application.html">Request a Consultation</a>'}const footer=document.querySelector('.footgrid');if(footer&&!footer.querySelector('a[href="./site-directory.html"]')){const col=footer.lastElementChild;if(col){const a=document.createElement('a');a.href='./site-directory.html';a.textContent='All website pages';col.append(a);const b=document.createElement('a');b.href='./website-search.html';b.textContent='Search website';col.append(b)}}document.querySelectorAll('meta[name="theme-color"]').forEach(x=>x.content='#ffffff')}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',simplify);else simplify()})();
(()=>{function refresh(){const link=document.querySelector('link[rel="stylesheet"][href*="remitford.css"]');if(link&&!link.href.includes('blue-language-20261203'))link.href='./remitford.css?v=blue-language-20261203';}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',refresh);else refresh()})();
(()=>{function init(){document.querySelectorAll('img[data-fallback]').forEach(img=>{const fallback=()=>{if(!img.dataset.fallback)return;const url=img.dataset.fallback;delete img.dataset.fallback;img.src=url;img.alt='Corporate illustration'};img.addEventListener('error',fallback,{once:true});if(img.complete&&!img.naturalWidth)fallback()})}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init()})();
(()=>{function integrate(){const path=location.pathname.split('/').pop()||'index.html';if(path!=='index.html'&&!['privacy.html','terms.html','disclosures.html','language.html','website-search.html','site-directory.html','commission-calculator.html','recovery-calculator.html'].includes(path)){const hero=document.querySelector('main .hero .wrap');if(hero&&!hero.querySelector('img')){hero.classList.add('rf-photo-hero');const content=document.createElement('div');while(hero.firstChild)content.append(hero.firstChild);hero.append(content);const im=document.createElement('img');im.className='rf-page-photo';im.alt='Professional business setting — illustrative stock photography';im.referrerPolicy='no-referrer';im.width=900;im.height=600;im.src=/contact|help|payment|customer|dispute|callback|support/.test(path)?"https://images.pexels.com/photos/36766662/pexels-photo-36766662.jpeg?auto=compress&cs=tinysrgb&w=900":/industry|retail|construction|wholesale|manufacturing/.test(path)?"https://images.pexels.com/photos/5520301/pexels-photo-5520301.jpeg?auto=compress&cs=tinysrgb&w=900":"https://images.pexels.com/photos/7651800/pexels-photo-7651800.jpeg?auto=compress&cs=tinysrgb&w=1500";im.addEventListener('error',()=>{im.remove();hero.classList.remove('rf-photo-hero')},{once:true});hero.append(im)}}}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',integrate);else integrate()})();

/* Unified public service navigation and inquiry fallback. */
(()=>{function connect(){
const nav=document.querySelector('nav.nav');if(nav&&!nav.querySelector('[data-rf-center]')){const details=document.createElement('details');details.className='simple-more';details.dataset.rfCenter='1';const summary=document.createElement('summary');summary.textContent='Service center';details.append(summary);const menu=document.createElement('div');menu.className='simple-menu';const links=[['New business application','business-application'],['Request a consultation','consultation'],['Request a callback','request-callback'],['Existing client support','client-support'],['Client reporting','client-reporting'],['Remittance inquiries','remittance'],['Payment assistance','payment-assistance'],['Account disputes','disputes'],['Document center','document-center'],['Secure document transfer instructions','secure-document-transfer'],['Commission calculator','commission-calculator'],['Recovery calculator','recovery-calculator'],['Search website','website-search'],['All pages','site-directory']];for(const [label,path] of links){const a=document.createElement('a');a.href='./'+path+'.html';a.textContent=label;menu.append(a)}details.append(menu);nav.append(details);}
const main=document.querySelector('main');if(main&&!main.querySelector('[data-rf-next]')){const section=document.createElement('section');section.className='section alt';section.dataset.rfNext='1';section.innerHTML='<div class="wrap"><div class="eyebrow">Accounts Receivable Management</div><h2>Remitford service center</h2><div class="directory-links"><a href="./business-application.html">Request AR services</a><a href="./client-access.html">Existing client assistance</a><a href="./payment-assistance.html">Payment assistance</a><a href="./disputes.html">Account questions and disputes</a><a href="./document-center.html">Documents</a><a href="./website-search.html">Search website</a><a href="./site-directory.html">All departments</a><a href="./contact.html">Contact us</a></div></div>';main.append(section);}
document.querySelectorAll('form.inquiry').forEach(form=>{if(form.querySelector('[data-rf-fallback]'))return;const p=document.createElement('p');p.dataset.rfFallback='1';p.textContent='If the online inquiry service is unavailable, ';const a=document.createElement('a');a.href='mailto:leo@remitford.com?subject=Remitford%20general%20inquiry';a.textContent='open your email app';p.append(a, ' or ');const call=document.createElement('a');call.href='tel:+19296273221';call.textContent='call 929-627-3221';p.append(call,'. Do not send confidential account or payment details.');form.append(p);});
}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',connect);else connect()})();

(()=>{function enhance(){const current=location.pathname.split('/').pop()||'index.html';const nav=document.querySelector('nav.nav');if(nav){nav.querySelectorAll('a').forEach(a=>{if(a.getAttribute('href')==='./'+current)a.setAttribute('aria-current','page')});nav.querySelectorAll('details').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)nav.querySelectorAll('details').forEach(other=>{if(other!==d)other.open=false})}));document.addEventListener('keydown',e=>{if(e.key==='Escape')nav.querySelectorAll('details[open]').forEach(d=>d.open=false)});}

const main=document.querySelector('main');if(main&&!document.querySelector('[data-rf-skip]')){main.id=main.id||'rf-main';const a=document.createElement('a');a.dataset.rfSkip='1';a.href='#'+main.id;a.textContent='Skip to main content';a.style.cssText='position:absolute;left:8px;top:8px;z-index:10000;padding:12px;background:#fff;color:#111;transform:translateY(-200%)';a.addEventListener('focus',()=>a.style.transform='none');a.addEventListener('blur',()=>a.style.transform='translateY(-200%)');document.body.prepend(a);}
}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',enhance);else enhance()})();

(()=>{function handoff(){const panel=document.querySelector('#rf-panel');if(!panel||panel.querySelector('[data-personal-reply]'))return;const area=document.createElement('div');area.dataset.personalReply='1';area.style.cssText='padding:10px;border-top:1px solid #ddd';const button=document.createElement('button');button.type='button';button.className='btn outline';button.textContent='Request a personal reply';const box=document.createElement('div');box.hidden=true;box.innerHTML='<p>Send a general question to the Remitford team. Replies are by email, not live chat. Do not include private account or payment information.</p><form><label>Your email<input type="email" required maxlength="180" autocomplete="email" style="width:100%"></label><label>Your question<textarea required maxlength="800" rows="3" style="width:100%"></textarea></label><button type="submit" class="btn">Open email to Remitford</button></form><p><a href="./contact.html">Use our online inquiry form instead</a></p>';button.addEventListener('click',()=>{box.hidden=!box.hidden;if(!box.hidden)box.querySelector('input').focus()});box.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const email=box.querySelector('input').value.trim(),question=box.querySelector('textarea').value.trim();if(!email||!question)return;location.href='mailto:leo@remitford.com?subject='+encodeURIComponent('Website chat: personal reply requested')+'&body='+encodeURIComponent('Reply email: '+email+'\n\nGeneral question:\n'+question);});area.append(button,box);panel.append(area);const log=document.querySelector('#rf-log');if(log){const p=document.createElement('div');p.className='rf-msg rf-bot';p.textContent='For a personal response, use Request a personal reply below.';log.append(p)}}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',handoff);else handoff()})();

/* Use local architectural illustrations on secondary pages rather than unverified stock photography. */
(()=>{function premium(){document.querySelectorAll('.rf-page-photo').forEach(img=>{img.src='./corporate-office.svg';img.alt='Illustrative corporate architecture';});const nav=document.querySelector('nav.nav');if(nav){nav.querySelectorAll('a').forEach(a=>{if(a.getAttribute('href')==='./'+(location.pathname.split('/').pop()||'index.html'))a.setAttribute('aria-current','page')})}}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',premium);else premium()})();

/* Approved brand asset on every public page. */
(()=>{function brand(){document.querySelectorAll('img[src*="remitford-logo%20(1).jpg"]').forEach(img=>{img.src='./remitford-logo%20(1).jpg';img.alt='Remitford — Accounts Receivable Management'});}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',brand);else brand()})();

/* Unified corporate presentation: retain legal disclosures and form controls. */
(()=>{function polish(){const legal=/\/(disclosures|privacy|terms|compliance)\.html$/.test(location.pathname);document.querySelectorAll('img.logo, #cookie-dialog img, .rf-chat-head img').forEach(img=>{img.src='./remitford-logo%20(1).jpg';img.alt='Remitford — Accounts Receivable Management'});document.querySelectorAll('link[rel="stylesheet"]').forEach(l=>{if(l.getAttribute('href')?.includes('remitford.css')&&!l.href.includes('blue-language-20261203'))l.href='./remitford.css?v=blue-language-20261203'});}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',polish);else polish()})();

(()=>{function finalBrand(){const top=document.querySelector('.top .wrap>span');if(top)top.textContent='Accounts Receivable Management';const hero=document.querySelector('.hero.home .hero-visual');if(hero){const img=hero.querySelector('img');if(img){img.removeAttribute('data-fallback');img.removeAttribute('srcset');img.src='./remitford-logo%20(1).jpg';img.alt='Remitford — Accounts Receivable Management'}hero.classList.add('rf-brand-hero');hero.querySelector('.visual-caption')?.remove();}document.querySelectorAll('.service-area-banner,[data-rf-area]').forEach(x=>x.remove());}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',finalBrand);else finalBrand()})();

/* Optional approved local photo bundle; loaded after all legacy branding handlers. */
(()=>{function loadPhotos(){const page=(location.pathname.split('/').pop()||'index.html').replace(/\.html$/,'');const need=new Set(['index','about','services','commercial','consumer','receivables','industries','client-support','client-access','collection-process','consultation','contact','careers']);if(!need.has(page))return;if(document.querySelector('script[src*="remitford-photos.js"]'))return;const s=document.createElement('script');s.src='./remitford-photos.js?v=ar-20261218';s.async=true;document.head.append(s)}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',loadPhotos,{once:true});else loadPhotos()})();

/* Shared website enhancements */
(()=>{if(document.querySelector('script[src*="website-enhancements.js?v=ar-20261218"]'))return;const s=document.createElement("script");s.src="./website-enhancements.js?v=ar-20261218";s.defer=true;document.head.append(s)})();


/* Remitford catalog access: shared internal navigation, footer and relevant content. */
(()=>{
 "use strict";
 function enhanceCatalog(){
  const page=location.pathname.split("/").pop()||"index.html";
  const url="./catalog.html";
  const current=page==="catalog.html";
  const navs=[...document.querySelectorAll("nav")].filter(n=>n.querySelector('a[href*="services.html"],a[href*="industries.html"]'));
  navs.forEach(nav=>{
   if(nav.querySelector('a[href$="catalog.html"]'))return;
   const anchor=nav.querySelector('a[href$="industries.html"]')||nav.querySelector('a[href$="services.html"]');
   if(!anchor)return;
   const a=document.createElement("a");a.href=url;a.textContent="Catalog";a.dataset.rfCatalog="navigation";
   if(current)a.setAttribute("aria-current","page");
   anchor.insertAdjacentElement("afterend",a);
  });
  const footer=document.querySelector("footer");
  if(footer&&!footer.querySelector('a[href$="catalog.html"]')){
   const host=footer.querySelector(".footgrid")||footer.querySelector(".cat-wrap")||footer.querySelector(".wrap")||footer;
   const link=document.createElement("a");link.href=url;link.textContent="Services & Industries Catalog";link.dataset.rfCatalog="footer";
   if(host.classList.contains("footgrid")){
    const last=host.lastElementChild||host;last.append(link);
   }else{const p=document.createElement("p");p.append(link);host.append(p)}
  }
  const main=document.querySelector("main");
  const targetPages=new Set(["services.html","industries.html","about.html","resources.html","commercial.html","consumer.html","wholesale.html","retail.html","construction.html","events.html","professional.html","education.html","collection-process.html","company-overview.html","site-directory.html"]);
  if(main&&targetPages.has(page)&&!main.querySelector("[data-rf-catalog-feature]")){
   const section=document.createElement("section");section.dataset.rfCatalogFeature="1";section.className="section alt";
   section.innerHTML='<div class="wrap"><div class="eyebrow">Explore Remitford</div><h2>Accounts receivable support for your industry</h2><p>Explore our organized guide to industries, account preparation and receivables services.</p><div class="actions"><a class="btn" href="./catalog.html">Browse Services & Industries Catalog</a><a class="btn outline" href="./business-application.html">Request receivables services</a></div></div>';
   main.append(section);
  }
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",enhanceCatalog,{once:true});else enhanceCatalog();
})();


/* Company-wide core offering: outsourced collection operations for business clients. */
(()=>{
 "use strict";
 function showTakeover(){
  const page=location.pathname.split("/").pop()||"index.html";
  const excluded=/^(privacy|terms|disclosures|compliance|accessibility|customer-help|customer-faq|payment-assistance|payment-plans|payment-methods|payment-history|balance-questions|disputes|communication-preferences|consumer|catalog|outsourced-collections|collection-story|business-application|contact|language|yiddish|website-search)\.html$/i;
  const businessTopics=/^(about|services|industries|commercial|receivables|business-tools|company-overview|onboarding|collection-process|retail|wholesale|construction|events|education|professional|small-business|hospitality|food-distributors|restaurants|manufacturing|transportation|property-services|vendor-collections|commercial-disputes|invoice-recovery|overdue-accounts|cash-flow-guide|trade-credit|recordkeeping|referral-readiness|portfolio-review|recurring-invoices|service-invoices|aged-receivables|credit-control|account-preparation|account-reconciliation|business-faq|client-faq|client-support|client-access|resources|faq|consultation|business-inquiries|accounting-services|enterprise-accounts|credit-control|equipment-rental|building-supplies|wedding-venues|party-planners|cleaning-companies|printing|automotive-services|electrical-contractors|plumbing-hvac|security-services|childcare|dental-offices|healthcare-offices|law-firms|technology|information-security|site-directory|business-standards|our-values|how-it-works)\.html$/i;
  if(page==="index.html"||page===""||excluded.test(page))return;
  const main=document.querySelector("main");if(!main||main.querySelector("[data-rf-takeover]"))return;
  if(!businessTopics.test(page))return;
  const section=document.createElement("section");
  section.className="section rf-outsourced-intro";
  section.dataset.rfTakeover="1";
  section.innerHTML='<div class="wrap"><div class="eyebrow">Accounts receivable management</div><h2>Full-service support or help with a single invoice</h2><p>We manage day-to-day accounts receivable on your behalf. Choose invoice tracking, payment reconciliation, reminders and reporting together, or ask for collections only on selected overdue invoices.</p><div class="actions"><a class="btn" href="./outsourced-collections.html">Explore full-service AR</a><a class="btn outline" href="./business-application.html">Request Any Collection Service</a></div><p class="notice">Services and authority depend on eligibility, applicable law and your written agreement. Outsourcing collection work does not transfer ownership of the receivables.</p></div>';
  const hero=main.querySelector("section.hero");
  if(hero)hero.insertAdjacentElement("afterend",section);else main.prepend(section);
 }
 function globalLinks(){
  const nav=document.querySelector("nav.nav");
  if(nav&&!nav.querySelector('a[href$="outsourced-collections.html"]')){
   const a=document.createElement("a");a.href="./outsourced-collections.html";a.textContent="Full-Service AR";
   const anchor=nav.querySelector('a[href$="services.html"]');
   if(anchor)anchor.insertAdjacentElement("afterend",a);else nav.append(a);
  }
  const footer=document.querySelector("footer");
  if(footer&&!footer.querySelector('a[href$="outsourced-collections.html"]')){
   const a=document.createElement("a");a.href="./outsourced-collections.html";a.textContent="Full-Service Accounts Receivable";
   const host=footer.querySelector(".footgrid>div:last-child")||footer.querySelector(".wrap")||footer;
   const p=document.createElement("p");p.append(a);host.append(p);
  }
 }
 function init(){showTakeover();globalLinks();}
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();

(()=>{function init(){const top=document.querySelector('.top .wrap>span');if(top)top.textContent='Accounts receivable management · B2B & B2C';const foot=document.querySelector('footer');if(foot){const col=foot.querySelector('.footgrid>div');if(col&&!col.querySelector('.rf-office'))col.insertAdjacentHTML('beforeend',"<address class=\"rf-office\"><strong>Remitford LLC</strong><br>83 Kosciuszko Street<br>Brooklyn, NY 11205</address>");const fine=foot.querySelector('.fine');if(fine&&!foot.querySelector('.rf-trust'))fine.insertAdjacentHTML('beforebegin',"<section class=\"rf-trust\" aria-label=\"Professional standards\"><div class=\"rf-trust-item\"><strong>Clear written terms</strong><span>Agreed collection scope and commission.</span></div><div class=\"rf-trust-item\"><strong>Responsible information handling</strong><span>No card payments or confidential account uploads on this public site.</span></div><div class=\"rf-trust-item\"><strong>Professional account review</strong><span>Accurate balances, documentation and authorized follow-up.</span></div><a href=\"./compliance.html\">Compliance &amp; security →</a></section>")}const more=document.querySelector('.simple-more');if(more){const menu=more.querySelector('.simple-menu');if(menu){more.addEventListener('toggle',()=>{if(more.open&&innerWidth<=850)menu.scrollIntoView({block:'nearest',inline:'nearest'})});menu.querySelectorAll('a').forEach(a=>{a.removeAttribute('target');a.addEventListener('click',()=>{more.open=false})})}}}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init()})();
(()=>{function tidy(){document.querySelectorAll('.visual-caption,.rf-hero-tag,figcaption').forEach(el=>{if(/illustrative image|illustrative photography|illustrative stock/i.test(el.textContent))el.remove()});const footer=document.querySelector('footer .fine');if(footer&&!footer.querySelector('.rf-image-note')){const note=document.createElement('span');note.className='rf-image-note';note.textContent=' Industry photos, not company premises.';footer.append(note)}}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',tidy);else tidy()})();
/* Consent-aware conversion measurement; never send customer details or form values. */
(()=>{const send=(name,kind)=>{try{if(localStorage.getItem("remitford_cookie_choice_v5")==="yes"&&typeof window.gtag==="function")window.gtag("event",name,{contact_method:kind,page_path:location.pathname})}catch(_){}};document.addEventListener("click",e=>{const a=e.target.closest?.("a[href]");if(!a)return;const h=a.getAttribute("href")||"";if(h.startsWith("tel:"))send("contact_click","phone");else if(h.startsWith("mailto:"))send("contact_click","email");else if(/business-application\\.html(?:[?#]|$)/.test(h))send("application_open","website")});document.addEventListener("submit",e=>{if(e.target.matches?.("form.inquiry")&&e.target.checkValidity()&&!e.target.elements.website?.value)send("inquiry_attempt","form")},true)})();
