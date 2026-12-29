
function rfVoicePhone(value){return esc(String(value||''));}
(function(){function show(message){var a=document.getElementById('app');if(!a)return;var box=document.getElementById('startupDiagnostic');if(!box){box=document.createElement('div');box.id='startupDiagnostic';box.style.cssText='padding:18px;background:#fff4e5;border:1px solid #d6ad77;border-radius:8px;margin:16px';a.before(box);}box.textContent='Remitford startup diagnostic: '+message+' — Your saved records have not been reset.';}window.addEventListener('error',function(e){if(e.message)show(e.message+' (line '+e.lineno+')');});window.addEventListener('unhandledrejection',function(e){show(String(e.reason));});window.addEventListener('load',function(){setTimeout(function(){if(!document.getElementById('nav').children.length||!document.getElementById('app').children.length)show('Dashboard did not initialize. JavaScript may be blocked or a startup error occurred.');},500);});})();;

'use strict';
const KEY='remitford-mini-v1';const EMPTY={stores:[],payments:[],checks:[],documents:[]};let db=load();let page='dashboard',activeStore='',search='',filter='all';const today=()=>new Date().toLocaleDateString('en-CA');
function load(){let x=rfRequest('GET');window.rfRevision=x.revision;return sanitize(x.data)}
function rfRequest(method,data){return window.rfCloudRecords(method,data)}
function sanitize(x){for(let k of Object.keys(EMPTY))if(!Array.isArray(x[k]))x[k]=[];return x}
function save(){if(window.rfReadOnly){alert('Read-only access: changes are not permitted.');return false}try{let r=rfRequest('PUT',{revision:window.rfRevision,data:db});window.rfRevision=r.revision;return true}catch(e){alert('NOT SAVED: '+e.message);return false}}
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));const money=n=>(Number(n)||0).toLocaleString('en-US',{style:'currency',currency:'USD'});const num=x=>Number(x)||0;const uid=()=>String(Date.now())+'-'+Math.random().toString(36).slice(2,8);const store=id=>db.stores.find(s=>s.id===String(id));const stName=id=>store(id)?.name||('Store '+id);const cleared=x=>String(x||'').toLowerCase()==='cleared';
const statusPill=x=>`<span class="pill ${cleared(x)?'good':/return|fail|void/i.test(x)?'bad':'warn'}">${esc(x||'Pending')}</span>`;
const menu=[['dashboard','◫ Home'],['stores','▤ Stores & Customers'],['payments','＄ Payments'],['checks','✓ Checks & Payouts'],['calls','☎ My Work Today'],['settings','⚙ Backup & Import'],['connections','⇄ Client Connections']];
function switchPage(p,s){if(window.rfReadOnly&&['settings','updates','manageusers'].includes(p))return;page=p;if(s)activeStore=s;search='';filter='all';render()}
function totals(){let t={collected:0,commission:0,client:0,checksClient:0,checksCommission:0,pending:0};for(let p of db.payments){if(cleared(p.status)){t.collected+=num(p.paid);let pct=num(store(p.storeId)?.commission)/100;t.commission+=num(p.paid)*pct;t.client+=num(p.paid)*(1-pct)}else if(/pending|issued/i.test(p.status))t.pending+=num(p.paid)}for(let c of db.checks)if(cleared(c.status)){if(c.type==='Client Payout')t.checksClient+=num(c.amount);if(c.type==='Remitford Commission')t.checksCommission+=num(c.amount)}return t}
function owedForStore(sid){return [...accountGroups(db.payments.filter(p=>p.storeId===sid)).values()].reduce((n,r)=>n+accountBalance(r),0)}
function balances(sid){let p=db.payments.filter(x=>x.storeId===sid&&cleared(x.status));let sum=p.reduce((a,x)=>a+num(x.paid),0),rate=num(store(sid)?.commission)/100;let a=db.checks.filter(x=>x.storeId===sid&&cleared(x.status));let payouts=a.filter(x=>x.type==='Client Payout').reduce((a,x)=>a+num(x.amount),0);let taken=a.filter(x=>x.type==='Remitford Commission').reduce((a,x)=>a+num(x.amount),0);return {collected:sum,commission:sum*rate,share:sum*(1-rate),payouts,taken,clientDue:sum*(1-rate)-payouts,commissionDue:sum*rate-taken,owed:owedForStore(sid)}}
function calls(){let a=db.payments.filter(p=>p.customer&&p.nextCall);let map=new Map();for(let p of a){let key=p.storeId+'|'+(p.invoice||p.customer);if(!map.has(key)||map.get(key).nextCall>p.nextCall)map.set(key,p)}return [...map.values()].sort((a,b)=>a.nextCall.localeCompare(b.nextCall))}
function setHeader(title,sub,actions=''){document.getElementById('pageTitle').textContent=title;document.getElementById('subtitle').textContent=sub;document.getElementById('topactions').innerHTML=actions;let brand=document.getElementById('storeBrandLogo'),st=store(activeStore);if(brand){brand.src='';brand.style.display='none';brand.alt='Store logo'}}
function navRender(){
 const nav=document.getElementById('nav');
 if(window.rfReadOnly){nav.innerHTML='';return}
const main=[['dashboard','⌂ Home'],['stores','▤ Accounts'],['calls','◷ Follow-ups'],['payments','＄ Payments'],['connections','⇄ Client Connections']];
const more=[['checks','✓ Checks & Payouts']];
 const item=([p,l])=>'<button class="'+(page===p||(p==='connections'&&page==='email')?'active':'')+'" onclick="switchPage(\''+p+'\')">'+l+'</button>';
 nav.innerHTML='<div class="rf-nav-label">WORKSPACE</div>'+main.map(item).join('')+(window.rfMailOwner?'<button onclick="rfReadFeed()">External accounts</button>':'')+'<div class="rf-nav-label">MORE TOOLS</div><details class="rf-nav-more" '+(more.some(x=>x[0]===page)||page==='manageusers'?'open':'')+'><summary>More tools</summary>'+more.map(item).join('')+'<button onclick="switchPage(\'manageusers\')">Manage Users</button></details>';
}
function render(){if(window.rfReadOnly){rfRenderWorkerWorkspace();return}navRender();let html='';if(page==='dashboard')html=rfSimpleHome();if(page==='stores')html=viewStores();if(page==='payments')html=viewPayments();if(page==='checks')html=viewChecks();if(page==='calls')html=viewCalls();if(page==='documents')html=viewDocs();if(page==='settings')html=viewSettings();if(page==='updates')html=viewUpdates();if(page==='connections')html=rfViewConnections();document.getElementById('app').innerHTML=html;document.querySelectorAll('[data-rf-today]').forEach(btn=>btn.onclick=()=>{const p=db.payments.find(x=>x.id===btn.dataset.rfToday);if(p){switchPage('stores',p.storeId);openCustomer(p.id)}});if(window.rfReadOnly)rfApplyViewerMode()}
function metric(label,value,foot=''){return `<div class="metric"><small>${label}</small><strong>${value}</strong><em>${foot}</em></div>`}
function viewDashboard(){setHeader('Home','Collections, calls, and client settlements.',`<button class="light" onclick="switchPage('stores')">Open accounts</button>`);let t=totals(),due=calls().filter(p=>p.nextCall<=today()),outstanding=db.stores.reduce((sum,s)=>sum+owedForStore(s.id),0);let cards=db.stores.map(s=>{let b=balances(s.id);return `<tr><td><a href="#" onclick="switchPage('stores','${esc(s.id)}');return false"><b>${esc(s.name)}</b></a><div class="small muted">#${esc(s.id)}</div></td><td class="r"><b>${money(b.owed)}</b></td><td class="r">${money(b.collected)}</td><td class="r">${money(b.commission)}</td><td class="r">${money(b.share)}</td><td class="r">${money(b.clientDue)}</td><td class="r">${money(b.commissionDue)}</td></tr>`}).join('');return `<div class="metrics dashboard-metrics">${metric('Outstanding Customer Balances',money(outstanding),'Still to collect across all stores')}${metric('Cleared Collections',money(t.collected),'Across all stores')}${metric('Remitford Commission',money(t.commission),'Earned on cleared payments')}${metric('Client Payouts Due',money(t.client-t.checksClient),'After cleared payout checks')}${metric('Calls Due',String(due.length),'Today + overdue')}</div><div class="grid2"><div class="card"><h2>Stores · Money Summary</h2><div class="tablewrap"><table><thead><tr><th>Store</th><th class="r">Still to Collect</th><th class="r">Collected</th><th class="r">Commission</th><th class="r">Client Share</th><th class="r">Client Payout Due</th><th class="r">To Take</th></tr></thead><tbody>${cards}</tbody></table></div></div><div class="card"><h2>Today's Work</h2>${due.length?`<div class="tablewrap"><table><thead><tr><th>Customer</th><th>Store</th><th>Call Date</th><th></th></tr></thead><tbody>${due.slice(0,12).map(p=>`<tr><td><b>${esc(p.customer)}</b><div class="small muted">${rfVoicePhone(p.phone)}</div></td><td>${esc(stName(p.storeId))}</td><td>${p.nextCall<today()?'<span class="pill bad">Overdue</span>':'<span class="pill warn">Today</span>'}</td><td><button class="light mini" onclick="editCall('${esc(p.id)}')">Update</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No calls scheduled for today.</div>'}<button class="light" onclick="switchPage('calls')">View All Calls</button></div></div><div class="metrics dashboard-secondary">${metric('Commission Still to Take',money(t.commission-t.checksCommission))}${metric('Cleared Client Payouts',money(t.checksClient))}${metric('Checks Recorded',String(db.checks.length))}${metric('Payment Entries',String(db.payments.length))}</div><div class="footer">Figures use payments and checks marked Cleared. The app records transactions; it does not move money.</div>`}
function viewStores(){if(activeStore&&!store(activeStore))activeStore='';if(!activeStore){setHeader('Stores & Customers','Open a store to see its customers, payments, and calls.',`<button class="gold" onclick="editStore()">+ Add Store</button>`);return `<div class="storegrid">${db.stores.map(s=>{let b=balances(s.id);return `<div class="storecard" onclick="switchPage('stores','${esc(s.id)}')"><div class="duo"><h3>${esc(s.name)}</h3><span class="pill">#${esc(s.id)}</span></div><p>${esc(s.contact||s.phone||'Store profile')}</p><div class="duo"><span>Collected: <b>${money(b.collected)}</b></span><span>Client due: <b>${money(b.clientDue)}</b></span></div><div class="progress"><div style="width:${b.collected+b.owed?Math.min(100,100*b.collected/(b.collected+b.owed)):0}%"></div></div></div>`}).join('')}</div>`}
let s=store(activeStore),b=balances(s.id),rows=db.payments.filter(p=>p.storeId===s.id);setHeader(s.name,`Store #${s.id} · ${s.contact||s.phone||'Customer payments and calls'}`,`<button class="light" onclick="activeStore='';render()">All Stores</button><button class="light" onclick="editStore('${esc(s.id)}')">Edit Store</button><button class="light" onclick="rfUploadClientLogo('${esc(s.id)}')">Upload Company Logo</button><button class="red" onclick="deleteStore('${esc(s.id)}')">Delete Store</button><button class="gold" onclick="editPayment('', '${esc(s.id)}')">+ Customer / Bill</button>`);
let daily=calls().filter(p=>p.storeId===s.id);return `<div class="metrics">${metric('Cleared Payments',money(b.collected))}${metric('Open Customer Balances',money(b.owed))}${metric('Client Still Owed',money(b.clientDue))}${metric('Commission To Take',money(b.commissionDue))}</div><div class="grid2"><div class="card"><h2>Store Contact Information</h2><div class="small"><b>Business:</b> ${esc(s.legal||s.name)}<br><b>Phone:</b> ${esc(s.phone)} ${s.phone2?' / '+esc(s.phone2):''}<br><b>Email:</b> ${esc(s.email)}<br><b>Address:</b> ${esc([s.address,s.city,s.state,s.zip].filter(Boolean).join(', '))}<br><b>Contact:</b> ${esc(s.contact)} · ${esc(s.contactPhone)} · ${esc(s.contactEmail)}</div></div><div id="rfStoreScheduledSlot"></div></div><details class="card document-fold"><summary><b>Store Documents</b><span class="muted small"> — Open to manage documents for this Store</span></summary><div class="document-fold-body"><button class="primary" onclick="uploadStoreDocs('${esc(s.id)}')">+ Upload Store Documents</button><div tabindex="0" role="region" aria-label="Paste or drop store documents" style="border:2px dashed #8295aa;border-radius:8px;padding:18px;margin:12px 0;background:#fff" ondragover="event.preventDefault()" ondrop="dropStoreDocs(event,'${esc(s.id)}')" onpaste="pasteStoreDocs(event,'${esc(s.id)}')" onclick="this.focus()"><b>Drag store documents here</b><p>Or click here and press Ctrl + V to paste a document or image.</p><button class="light" onclick="event.stopPropagation();readStoreClipboard('${esc(s.id)}')">Paste from Clipboard</button><div id="storePasteDocStatus" role="status"></div></div><div id="storeFiles">Loading documents...</div></div></details>${rfCollectorStore(activeStore)}<div class="card"><div class="duo"><h2>Customers & Payments</h2><input placeholder="Search this Store" aria-label="Search store customers" oninput="search=this.value;renderStoreRows()" id="storeSearch" value="${esc(search)}"></div><div class="tablewrap"><table><thead><tr><th>Customer</th><th>Phone / Email</th><th>Invoices</th><th class="r">Open Balance</th><th colspan="5"></th><th></th></tr></thead><tbody id="storeRows">${storeTableRows(rows)}</tbody></table></div></div>`}
let openAccount='';

function accountRows(id){let p=db.payments.find(x=>x.id===id);return p?[...accountGroups(db.payments.filter(x=>x.storeId===p.storeId)).values()].find(rr=>rr.some(x=>x.id===id))||[]:[]}
function editAccount(id){let rr=accountRows(id),p=rr.find(x=>x.id===id);if(!p)return;if(rfAccountConnected(rr))return alert('Connected account details are managed in the source system. Log a contact or follow-up here instead.');let fields=[['customer','Customer / Business Name'],['account','Account Number'],['contact','Contact Person'],['owner1','Primary Owner 1'],['owner1Phone','Owner 1 Phone'],['owner1OtherPhone','Owner 1 Other Phone'],['owner1Email','Owner 1 Email'],['owner1WhatsApp','Owner 1 WhatsApp'],['owner1Address','Owner 1 Address'],['owner2','Primary Owner 2'],['owner2Phone','Owner 2 Phone'],['owner2OtherPhone','Owner 2 Other Phone'],['owner2Email','Owner 2 Email'],['owner2WhatsApp','Owner 2 WhatsApp'],['owner2Address','Owner 2 Address'],['phone','Phone'],['phone2','Other Phone'],['whatsapp','WhatsApp'],['email','Email'],['address','Full Address'],['accountNotes','Account Notes'],['possibleInformation','Possible Information (Unverified)']];modal('Edit Account Information',fields.map(([k,l])=>field(k,l,p[k]||rr.find(x=>x[k])?.[k]||'',['accountNotes','address','owner1Address','owner2Address','possibleInformation'].includes(k)?'textarea':'text',{required:k==='customer',wide:['accountNotes','address','owner1Address','owner2Address','possibleInformation'].includes(k)})),o=>{let norm=v=>String(v||'').trim().toLowerCase();if(db.payments.some(x=>x.storeId===p.storeId&&!rr.includes(x)&&(o.account?norm(x.account)===norm(o.account):norm(x.customer)===norm(o.customer)))){alert('Another account already uses this account number or name.');return false}for(let x of rr)Object.assign(x,o);save();render()})}
function addAccountInvoice(id){
 const p=db.payments.find(x=>x.id===id);if(!p)return;if(rfAccountConnected(accountRows(id)))return alert('Connected invoices come from the source system.');
 const fields=[field('invoice','Invoice Number','','text',{required:true}),field('invoiceDate','Invoice Date',today(),'date',{required:true}),field('dueDate','Due Date','','date')];
 for(let i=1;i<=8;i++){fields.push(field('item'+i,'Item '+i+' — Description',''));fields.push(field('qty'+i,'Item '+i+' — Quantity',i===1?1:0,'number'));fields.push(field('price'+i,'Item '+i+' — Unit Price $',0,'number'))}
 fields.push(field('notes','Invoice Notes','','textarea',{wide:true}));
 modal('Create Itemized Invoice · '+p.customer,fields,o=>{
  const items=[];for(let i=1;i<=8;i++){const description=String(o['item'+i]||'').trim(),quantity=Number(o['qty'+i]),price=Number(o['price'+i]);if(!description&&!quantity&&!price)continue;if(!description||!Number.isFinite(quantity)||quantity<=0||!Number.isFinite(price)||price<0){alert('Every item needs a description, positive quantity and valid unit price.');return false}items.push({description:description.slice(0,300),quantity,unitPrice:price,total:Math.round(quantity*price*100)/100})}
  if(!items.length){alert('Add at least one invoice item.');return false}
  const amount=Math.round(items.reduce((n,x)=>n+Math.round(x.total*100),0))/100;if(amount<=0){alert('Invoice total must be greater than zero.');return false}
  if(db.payments.some(x=>x.storeId===p.storeId&&x.invoice===o.invoice)){alert('Invoice number already exists in this store.');return false}
  const profile={};for(const k of ['customer','account','contact','owner1','owner2','owner1Phone','owner1OtherPhone','owner1Email','owner1WhatsApp','owner1Address','owner2Phone','owner2OtherPhone','owner2Email','owner2WhatsApp','owner2Address','possibleInformation','phone','phone2','whatsapp','email','address','accountNotes','storeId','mergeKey'])profile[k]=p[k]||'';
  const before=db.payments.slice();db.payments.push({...profile,invoice:o.invoice,invoiceDate:o.invoiceDate,dueDate:o.dueDate,notes:o.notes||'',lineItems:items,owed:amount,transactionType:'INVOICE',id:uid(),paid:0,date:'',method:'',reference:'',status:'Bill',nextCall:''});
  if(!save()){db.payments=before;return false}render();
 });
}

function nameNorm(v){return String(v||'').normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]/gu,'')}
function accountNorm(v){return String(v||'').trim().toLowerCase()}
function accountGroups(rows){let groups=new Map(), aliases=new Map();for(let p of rows){let n=nameNorm(p.customer),a=accountNorm(p.account);if(n&&a){let k=p.storeId+'|'+a;if(!aliases.has(k))aliases.set(k,n)}}for(let p of rows){let n=nameNorm(p.customer),a=accountNorm(p.account),canonical=a?aliases.get(p.storeId+'|'+a)||n:n;let key=p.storeId+'|'+(p.mergeKey?'m:'+p.mergeKey:canonical?'n:'+canonical:a?'a:'+a:'id:'+p.id);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p)}return groups}
function matchImport(sid,d){let rows=db.payments.filter(p=>p.storeId===sid),a=accountNorm(d.account),n=nameNorm(d.customer);let matched=[...accountGroups(rows).values()].filter(rr=>rr.some(p=>(a&&accountNorm(p.account)===a)||(n&&nameNorm(p.customer)===n))).flat();return {matched,profile:matched[0]}}
function accountBalance(rows){return Math.max(0,accountInvoices(rows).reduce((a,v)=>a+(v.original<0?Math.round(v.original*100):Math.round(v.balance*100)),0))/100}
function mergeAccounts(id){let keep=accountRows(id),p=keep[0];if(!p)return;if(rfAccountConnected(keep))return alert('Connected accounts must be merged in the source system.');let choices=[...accountGroups(db.payments.filter(x=>x.storeId===p.storeId)).values()].filter(r=>!r.some(x=>keep.includes(x)));if(!choices.length){alert('No other accounts in this store.');return}let labels=choices.map((r,i)=>(i+1)+'. '+r[0].customer+' | '+[...new Set(r.map(x=>x.account).filter(Boolean))].join(', ')+' | '+money(accountBalance(r)));modal('Merge into '+p.customer,[field('target','Choose the other account',labels[0],'select',{options:labels,wide:true})],o=>{let other=choices[labels.indexOf(o.target)];if(!other)return false;let inv=new Set(keep.map(x=>x.invoice).filter(Boolean));if(other.some(x=>x.invoice&&inv.has(x.invoice))){alert('Both accounts contain the same invoice number. Resolve the duplicate invoice before merging.');return false}if(!confirm('Combine '+other[0].customer+' into '+p.customer+'? All transaction rows and documents will be retained.'))return false;let snapshot=JSON.stringify(db),key=p.mergeKey||uid();for(let x of [...keep,...other])x.mergeKey=key;if(!save()){db=JSON.parse(snapshot);return false}openAccount=p.id;render();alert('Accounts combined successfully.');});}
function openCustomer(id){openAccount=id;renderStoreRows()}
function extraContacts(rr){let m=new Map();for(let r of rr)for(let c of (r.extraContacts||[]))if(c.id)m.set(c.id,c);return [...m.values()]}
function contactPanel(id,rr){if(!extraContacts(rr).length)return '';return `<div class="card"><h2>Additional Owners & Contacts</h2>${extraContacts(rr).map(c=>`<div class="tools"><div><b>${esc(c.name)}</b> · ${esc(c.role)}<br>${rfVoicePhone(c.phone)} · ${rfVoicePhone(c.phone2)} · ${esc(c.email)}<br>WhatsApp: ${esc(c.whatsapp)}<br>${esc(c.notes)}</div><button class="light mini" onclick="editExtraContact('${esc(id)}','${esc(c.id)}')">Edit</button><button class="light mini" onclick="removeExtraContact('${esc(id)}','${esc(c.id)}')">Remove</button></div>`).join('')}</div>`}
function editExtraContact(id,cid=''){let rr=accountRows(id);if(!rr.length)return;let list=extraContacts(rr),c=list.find(x=>x.id===cid)||{};modal(cid?'Edit Owner / Contact':'Add Owner / Contact',[field('name','Full Name',c.name||'','text',{required:true}),field('role','Role / Position',c.role||'Owner'),field('phone','Phone',c.phone||''),field('phone2','Other Phone',c.phone2||''),field('email','Email',c.email||''),field('whatsapp','WhatsApp',c.whatsapp||''),field('notes','Notes',c.notes||'','textarea',{wide:true})],o=>{let next=list.filter(x=>x.id!==cid);next.push({...o,id:cid||uid()});return saveExtraContacts(rr,next)})}
function saveExtraContacts(rr,next){let old=rr.map(x=>x.extraContacts);rr.forEach(x=>x.extraContacts=next);if(!save()){rr.forEach((x,i)=>x.extraContacts=old[i]);return false}render();return true}
function removeExtraContact(id,cid){if(!confirm('Remove this additional contact?'))return;let rr=accountRows(id);saveExtraContacts(rr,extraContacts(rr).filter(x=>x.id!==cid))}
function rfImportedRef(v){return /^EMAIL-/i.test(String(v.invoice||''))}
function rfInvoiceDescription(v){
 const rows=Array.isArray(v?.rows)?v.rows:[v||{}];const clean=value=>typeof value==='string'?value.trim().replace(/\s+/g,' ').slice(0,100):'';
 const items=[...new Set(rows.flatMap(r=>(Array.isArray(r.lineItems)?r.lineItems:[]).map(x=>clean(x.description))).filter(x=>x&&!/^(?:invoice|invoice amount|imported invoice|item details unavailable|total|balance due)$/i.test(x)))];
 if(items.length)return items.slice(0,2).join(' · ')+(items.length>2?' + '+(items.length-2)+' more':'');
 return rows.map(r=>clean(r.description||r.billDescription||r.reason||r.invoiceDescription)).find(x=>x&&!/^EMAIL-/i.test(x))||'';
}
function rfInvoiceLabel(v){const title=rfInvoiceDescription(v);if(rfImportedRef(v))return title||'Imported invoice';return title?title+(v.invoice?' · #'+String(v.invoice):''):String(v.invoice||'Invoice')}
function rfInvoiceDocumentRef(v){const title=rfInvoiceLabel(v);return rfImportedRef(v)?title:'Invoice — '+title}
function rfEmailOneBill(id){const rr=accountRows(id),p=rr[0];if(!p||!accountInvoices(rr).some(v=>v.rows.some(r=>r.id===id)))return alert('Invoice not found.');return rfComposeCompany(p.storeId,accountContactEmail(rr),'','',id,'invoice',id)}
function billRows(rr){return accountInvoices(rr).map(v=>{let q=v.rows.find(x=>!num(x.paid))||v.rows[0];let status=v.original<0?'Credit':v.balance<=0?'Paid':v.paid>0?'Partially Paid':'Unpaid Bill';return `<tr><td><button type="button" class="light mini" onclick="rfViewOneBill('${esc(q.id)}')">${esc(rfInvoiceLabel(v))}</button></td><td>${esc(v.invoiceDate||'—')}${v.dueDate?`<br><small>Due: ${esc(v.dueDate)}</small>`:''}</td><td>${money(v.original)}</td><td>${money(v.paid)}${v.settlementReduction?`<br><small>Settlement credit: ${money(v.settlementReduction)}</small>`:""}</td><td><b>${money(v.original<0?v.original:v.balance)}</b></td><td><span class="pill ${v.balance<=0?'good':'warn'}">${status}</span></td></tr>`}).join('')}
function rfViewOneBill(id){
 const rr=accountRows(id);if(!rr.length)return;const p=rr[0];
 const v=accountInvoices(rr).find(x=>x.rows.some(r=>r.id===id));if(!v)return;
 const source=v.rows.find(r=>Array.isArray(r.lineItems)&&r.lineItems.length)||v.rows[0];
 const items=Array.isArray(source.lineItems)?source.lineItems:[];
 const d=document.createElement('div');d.className='modalbg show';d.style.zIndex='999999';
 const panel=document.createElement('div');panel.className='modal';panel.style.cssText='max-width:900px;max-height:90vh;overflow:auto;background:#fff';
 const h=document.createElement('h2');h.textContent=rfInvoiceLabel(v);panel.append(h);
 const summary=document.createElement('p');summary.textContent='Store: '+stName(p.storeId)+' | Customer: '+p.customer+' | Date: '+(v.invoiceDate||'—');panel.append(summary);
 const table=document.createElement('table');table.style.width='100%';
 const header=document.createElement('thead');header.innerHTML='<tr><th>Purchased item</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr>';table.append(header);
 const tbody=document.createElement('tbody');if(items.length){items.forEach(x=>{const tr=document.createElement('tr');[x.description||'',x.quantity??'',money(x.unitPrice||0),money(x.total||0)].forEach(value=>{const td=document.createElement('td');td.textContent=String(value);tr.append(td)});tbody.append(tr)})}else{const tr=document.createElement('tr');const td=document.createElement('td');td.colSpan=4;td.textContent='No item details were provided by the source email. The importer cannot reconstruct missing items.';tr.append(td);tbody.append(tr)}table.append(tbody);panel.append(table);
 const total=document.createElement('p');total.style.cssText='font-weight:bold;font-size:17px;margin-top:20px';total.textContent='Original: '+money(v.original)+' | Paid: '+money(v.paid)+' | Balance: '+money(v.balance);panel.append(total);
 const print=document.createElement('button');print.textContent='Print this invoice';print.className='primary';print.onclick=()=>{d.remove();rfPrintOneBill(id)};
 const close=document.createElement('button');close.textContent='Close';close.className='light';close.onclick=()=>d.remove();panel.append(print);if(window.rfMailOwner&&!window.rfReadOnly){const email=document.createElement('button');email.textContent='Email this invoice';email.className='primary';email.onclick=()=>{d.remove();rfEmailOneBill(id)};panel.append(email)}if(!window.rfReadOnly&&!rfAccountConnected(rr)){const invoiceRow=v.rows.find(r=>!num(r.paid));if(invoiceRow){const edit=document.createElement('button');edit.className='light';edit.textContent='Edit bill';edit.onclick=()=>{d.remove();editPayment(invoiceRow.id)};panel.append(edit);if(v.rows.length===1&&v.paid===0){const remove=document.createElement('button');remove.className='light';remove.textContent='Delete unpaid bill';remove.onclick=()=>{d.remove();deletePayment(invoiceRow.id)};panel.append(remove)}}}for(const payment of v.rows.filter(r=>num(r.paid)>0)){const receipt=document.createElement('button');receipt.className='light';receipt.textContent='Receipt · '+money(payment.paid);receipt.onclick=()=>printReceipt(payment.id);panel.append(receipt)}panel.append(close);d.append(panel);document.body.append(d);
}
function rfPrintOneBill(id){const rr=accountRows(id);if(!rr.length)return;const p=rr[0];const v=accountInvoices(rr).find(x=>x.rows.some(r=>r.id===id));if(!v)return;const source=v.rows.find(r=>Array.isArray(r.lineItems)&&r.lineItems.length)||v.rows[0];const items=Array.isArray(source.lineItems)?source.lineItems:[];const lines=items.map(x=>'<tr><td>'+esc(x.description||'')+'</td><td>'+esc(x.quantity||'')+'</td><td>'+money(x.unitPrice||0)+'</td><td>'+money(x.total||0)+'</td></tr>').join('')||'<tr><td colspan="4">Item details unavailable.</td></tr>';const rows='<p>Customer: '+esc(p.customer)+'</p><p>Invoice date: '+esc(v.invoiceDate||'')+'</p><table><thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Total</th></tr></thead><tbody>'+lines+'</tbody></table><div class="total">Original: '+money(v.original)+' · Paid: '+money(v.paid)+' · Balance: '+money(v.balance)+'</div>';printAccountDocument(rfInvoiceDocumentRef(v),'Customer: '+p.customer+' · Store: '+stName(p.storeId),rows,'Individual invoice',p.storeId)}
function rfPrintSelectedBills(id){const rr=accountRows(id);if(!rr.length)return;const selected=[...document.querySelectorAll('.rf-account-dialog .rf-bill-select:checked')].map(x=>x.dataset.bill);if(!selected.length){alert('Select invoices first.');return}for(const v of accountInvoices(rr).filter(x=>selected.includes(String(x.invoice))))rfPrintOneBill(v.rows[0].id)}
function payBill(id){return payCustomerBills(id)}
function rfCommissionDay(value){
 let s=String(value||'').trim();if(/T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(s)){const at=Date.parse(s);if(Number.isFinite(at)){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(at));const part=k=>parts.find(x=>x.type===k)?.value;s=part('year')+'-'+part('month')+'-'+part('day');}}let m=s.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T|\s)/),y,mo,d;
 if(m){y=+m[1];mo=+m[2];d=+m[3]}else{m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:$|\s)/);if(!m)return null;y=+m[3];mo=+m[1];d=+m[2]}
 const t=Date.UTC(y,mo-1,d),check=new Date(t);return check.getUTCFullYear()===y&&check.getUTCMonth()===mo-1&&check.getUTCDate()===d?t/86400000:null;
}
function rfKnownAccountEmails(rr){
 return new Set((rr||[]).flatMap(r=>[r.email,r.owner1Email,r.owner2Email,...(r.extraContacts||[]).map(c=>c.email)]).map(x=>String(x||'').trim().toLowerCase()).filter(Boolean));
}
function rfMailRecipientCheck(selected,groups,to){
 const address=String(to||'').trim().toLowerCase(),selectedIds=new Set((selected||[]).map(r=>r.id));const matches=(groups||[]).filter(g=>rfKnownAccountEmails(g).has(address));
 if(selected?.length){
  if(rfKnownAccountEmails(selected).has(address))return {status:'matched',anchor:selected[0]};
  if(matches.some(g=>!g.some(r=>selectedIds.has(r.id))))return {status:'other-account',anchor:null};
  return {status:'alternate',anchor:selected[0]};
 }
 return matches.length===1?{status:'matched',anchor:matches[0][0]}:matches.length>1?{status:'ambiguous',anchor:null}:{status:'unmatched',anchor:null};
}
function rfCallCommissionOutcome(result){
 const r=String(result||'').trim().toLowerCase();
 if(/did not call|not sent|failed|cancelled|canceled|wrong number|not customer/.test(r))return 'exclude';
 if(['called customer','reached customer','reached','answered','completed','asked to call back','promise to pay','partial payment promised','payment plan requested','customer says already paid','waiting for check','needs invoice or statement','needs to speak to partner','unable to pay right now','refused to pay','disputed / hold'].includes(r))return 'confirmed';
 return 'review';
}
function rfCommissionContactTiming(e,manual){
 const occurred=e.occurredAt||e.contactOccurredAt||'',saved=e.loggedAt||e.date||'',opened=e.openedAt||'';
 if(occurred&&rfCommissionDay(occurred)!==null)return {date:occurred,uncertain:false};
 if(manual&&opened&&rfCommissionDay(opened)!==null&&rfCommissionDay(saved)!==null)return {date:opened,latest:saved,uncertain:true};
 return {date:saved,uncertain:manual&&!occurred};
}
function rfCommissionContacts(rr){
 const out=[],seen=new Map(),badEmailIds=new Set(),knownEmails=rfKnownAccountEmails(rr);for(const row of rr)for(const e of row.rfEvents||[]){const type=String(e.type||'').toLowerCase(),status=String(e.status||'').toLowerCase();if(/email/.test(type)&&(/bounce|reject|fail|block|undeliver|cancel|spam|invalid/.test(status)||e.commissionExcluded)){const id=e.contactId||e.id;if(id)badEmailIds.add(id)}}const add=(kind,e,status,pending=false,manual=false)=>{
  const timing=rfCommissionContactTiming(e,manual),day=rfCommissionDay(timing.date);if(day===null)return;
  const at=String(timing.date).includes('T')?Date.parse(timing.date):null,latestDay=timing.latest?rfCommissionDay(timing.latest):day,latestAt=timing.latest&&String(timing.latest).includes('T')?Date.parse(timing.latest):at;
  const key=e.contactId||e.id||kind+'|'+String(e.date)+'|'+status;
  if(seen.has(key)){const prior=seen.get(key);if(prior.kind==='email'&&prior.pending&&!pending&&kind==='email'){prior.pending=false;prior.status=status;if(day<prior.day){prior.day=day;prior.at=Number.isFinite(at)?at:null;prior.date=e.date;}}return;}const contact={kind,day,at:Number.isFinite(at)?at:null,date:timing.date,status,pending,timingUncertain:timing.uncertain,timingBounded:!!timing.latest,latestDay:latestDay===null?day:latestDay,latestAt:Number.isFinite(latestAt)?latestAt:null};seen.set(key,contact);out.push(contact);
 };
 for(const row of rr){
  for(const e of row.workflow?.history||[]){
   const result=String(e.result||'').toLowerCase(),kind=String(e.kind||'').toLowerCase();
   if(/did not call|not sent|failed|cancelled|canceled|wrong number|not customer/.test(result))continue;
   if((kind==='call'&&result)||/^(called customer|no answer|left voicemail)$/.test(result)){const outcome=rfCallCommissionOutcome(result);if(outcome!=='exclude')add('call',e,result,outcome!=='confirmed',true);}
   else if((kind==='text'&&/sent|delivered/.test(result))||result==='text sent')add('text',e,result,false,!!e.openedAt||e.contactSource==='Manual');
   else if(kind==='email'&&!e.commissionExcluded&&!badEmailIds.has(e.contactId||e.id)&&/^(sent|email sent|delivered|accepted)$/.test(result))add('email',e,result,result==='accepted');
  }
  for(const e of row.rfEvents||[]){
   const type=String(e.type||'').toLowerCase(),status=String(e.status||'').toLowerCase();
   if(/received|incoming|window opened|draft|pending/.test(type))continue;
   if(/call/.test(type)&&/^(completed|no-answer|busy|answered)$/.test(status))add('call',e,status,rfCallCommissionOutcome(status)!=='confirmed');
   else if(/text|sms/.test(type)&&/^(sent|delivered)$/.test(status))add('text',e,status);
   else if(/email/.test(type)&&/^(accepted|sent|delivered)$/.test(status)&&!e.commissionExcluded&&!badEmailIds.has(e.contactId||e.id)&&(!e.to||knownEmails.has(String(e.to).trim().toLowerCase())))add('email',e,status,status==='accepted');
  }
 }
 return out;
}
function rfCommissionPayment(r){
 const id=String(r.externalPaymentId||r.sourcePaymentId||r.processorTransactionId||'').trim();
 if(!id)return null;
 const isDonor=!!r.externalPaymentId&&r.transactionType==='EXTERNAL_PAYMENT';
 const status=String(r.sourcePaymentStatus||r.status||'').toLowerCase(),kind=String(r.externalSourceFields?.Kind||r.externalSourceFields?.kind||'').toLowerCase();
 const amount=Number(isDonor?r.externalAmount:r.paid),date=String(isDonor?(r.invoiceDate||r.date||''):(r.paymentTimestamp||r.date||''));
 const day=rfCommissionDay(date);
 const at=date.includes('T')?Date.parse(date):null;
 const ok=(isDonor?status==='external payment':/^(cleared|settled|approved|paid|succeeded)$/.test(status))&&!/refund|void|revers|chargeback|failed|returned|pending/.test(kind+' '+status)&&Number.isFinite(amount)&&amount>0&&day!==null;
 return {id,amount,date,day,at:Number.isFinite(at)?at:null,ok};
}
function rfCommissionEstimate(st,rows){
 const terms=st?.rfCommissionTerms,items=[],byId=new Map(),groups=[...accountGroups(rows.filter(r=>String(r.storeId)===String(st?.id))).values()];
 const valid=!!terms&&Number.isFinite(+terms.rate)&&+terms.rate>=0&&+terms.rate<=100&&['call','text','email'].every(k=>Number.isInteger(terms[k+'Days'])&&terms[k+'Days']>=0&&terms[k+'Days']<=3650);
 for(const group of groups){
  const contacts=rfCommissionContacts(group),name=group[0]?.customer||'Unknown customer',groupId=String(group[0]?.id||name);
  for(const row of group){const p=rfCommissionPayment(row);if(!p)continue;
   const previous=byId.get(p.id);if(previous){if(previous.groupId!==groupId||previous.name!==name||previous.payment.amount!==p.amount||previous.payment.date!==p.date||previous.payment.ok!==p.ok){previous.conflict=true;}continue;}
   byId.set(p.id,{name,groupId,payment:p,contacts,conflict:false});
  }
 }
 for(const x of byId.values()){
  const p=x.payment;let state='Not eligible',reason='No qualifying contact inside the window',contact=null,commission=0;
  if(!valid){state='Review';reason='Configure commission terms for this company';}
  else if(x.conflict||!p.ok){state='Review';reason=x.conflict?'Conflicting source payment ID':'Unconfirmed, nonpositive, reversed or undated payment';}
  else {
   const candidates=x.contacts.filter(c=>c.day<=p.day&&p.day-(c.latestDay??c.day)<=terms[c.kind+'Days']&&(c.at===null||p.at===null||c.at<=p.at)).sort((a,b)=>b.day-a.day||(b.at||0)-(a.at||0));const ambiguous=c=>c.pending||(c.timingUncertain&&(!c.timingBounded||p.day-c.day>terms[c.kind+'Days']||c.latestDay>p.day||(c.latestDay===p.day&&(c.latestAt===null||p.at===null||c.latestAt>p.at))))||(c.day===p.day&&(c.at===null||p.at===null));contact=candidates.find(c=>!ambiguous(c))||null;if(!contact&&candidates.some(ambiguous)){state='Review';reason=candidates.some(c=>c.kind==='email'&&c.status==='accepted')?'Email accepted; confirm qualifying delivery before commission':'Confirm contact time, payment ordering or qualifying outcome';}
   if(contact){state='Eligible';reason=contact.kind+' · '+String(contact.date).slice(0,10);commission=Math.round(p.amount*+terms.rate)/100;}
  }
  items.push({id:p.id,customer:x.name,amount:Number.isFinite(p.amount)?p.amount:0,date:p.date,state,reason,commission});
 }
 return {configured:valid,items,eligible:items.filter(x=>x.state==='Eligible').length,review:items.filter(x=>x.state==='Review').length,total:items.reduce((n,x)=>n+Math.round(x.commission*100),0)/100};
}
function rfCommissionSettings(sid){
 const st=store(sid);if(!st||!window.rfMailOwner||window.rfReadOnly)return;
 const t=st.rfCommissionTerms||{};modal('Commission & sync rules · '+st.name,[
  field('rate','Connected-store commission percentage',t.rate??st.commission??0,'number'),
  field('callDays','Days after a logged call',t.callDays??30,'number'),
  field('textDays','Days after a sent text',t.textDays??30,'number'),
  field('emailDays','Days after a sent email',t.emailDays??30,'number')
 ],o=>{
  if(!Number.isFinite(o.rate)||o.rate<0||o.rate>100||['callDays','textDays','emailDays'].some(k=>!Number.isInteger(o[k])||o[k]<0||o[k]>3650)){alert('Enter 0–100 percent and whole days from 0 to 3650.');return false;}
  const old=st.rfCommissionTerms,oldSync=st.rfConnectedSync;st.rfCommissionTerms={rate:o.rate,callDays:o.callDays,textDays:o.textDays,emailDays:o.emailDays};st.rfConnectedSync={...(oldSync||{}),intervalHours:12};if(!save()){st.rfCommissionTerms=old;st.rfConnectedSync=oldSync;return false;}render();return true;
 });
 const note=document.createElement('p');note.textContent='A payment earns one commission at most. Windows are calendar days after an actual logged contact; both timestamps are checked when available. Email accepted by the delivery service is held for review until confirmed; bounced email does not qualify. Connected billing should sync twice daily when the provider API is authorized. No feed is installed by these settings.';
 document.getElementById('modalBody').prepend(note);
}
function rfCommissionReport(sid,id=''){
 const st=store(sid);if(!st||!window.rfMailOwner||window.rfReadOnly)return;const rows=id?accountRows(id):db.payments.filter(r=>String(r.storeId)===String(sid)),report=rfCommissionEstimate(st,rows);
 const d=document.createElement('div');d.className='modalbg show';const p=document.createElement('div');p.className='modal';p.style.maxWidth='900px';
 const h=document.createElement('h2');h.textContent='Connected commission · '+st.name;const info=document.createElement('p');info.textContent=report.configured?'Estimated commission '+money(report.total)+' · '+report.eligible+' eligible · '+report.review+' in review. Based on saved provider payment IDs and logged contacts; not a payout or a posted charge.':'Set commission terms first. No amount is automatically earned until the rules are set.';
 const sync=document.createElement('p');sync.textContent='Requested sync: twice per day. A verified read-only provider feed must be connected before automatic updates can start.';p.append(h,info,sync);
 const table=document.createElement('table');table.innerHTML='<thead><tr><th>Customer</th><th>Payment date</th><th>Amount</th><th>Eligibility</th><th>Commission</th></tr></thead>';const body=document.createElement('tbody');
 for(const item of report.items){const row=document.createElement('tr');for(const text of [item.customer,item.date,money(item.amount),item.state+' — '+item.reason,money(item.commission)]){const td=document.createElement('td');td.textContent=text;row.append(td)}body.append(row)}table.append(body);const wrap=document.createElement('div');wrap.className='tablewrap';wrap.append(table);p.append(wrap);
 if(!report.items.length){const none=document.createElement('p');none.textContent='No identifiable source payment records to evaluate yet.';p.append(none)}
 const settings=document.createElement('button');settings.className='primary';settings.textContent='Edit commission rules';settings.onclick=()=>{d.remove();rfCommissionSettings(sid)};const close=document.createElement('button');close.className='light';close.textContent='Close';close.onclick=()=>d.remove();p.append(settings,close);d.append(p);document.body.append(d);
}

function rfAccountConnected(rr){const st=store(rr[0]?.storeId);return !!(st&&(st.rfClientMode==='CONNECTED'||(!st.rfClientMode&&rr.some(r=>r.kvm||r.transactionType==='EXTERNAL_PAYMENT'||r.externalDonorId))))}
function rfAccountPaymentLabel(rr){return rfAccountConnected(rr)?'Payment status':'Make payment'}
function payCustomerBills(id){return rfAccountPaymentRoute(id)}
function rfPaymentDraftForm(id,scheduled=false){return rfCompanyPaymentPortal(id,scheduled)}
function rfArchivedPaymentDraftForm(id,scheduled=false){
 const rr=accountRows(id),p=rr[0],st=store(p?.storeId);
 if(!p||!st||window.rfReadOnly||rfAccountConnected(rr))return alert('This account is managed by its source system or is read-only.');
 const bills=accountInvoices(rr).filter(v=>v.balance>0),cap=Math.max(0,Math.round(accountBalance(rr)*100));
 const bg=document.createElement('div');bg.className='modalbg show';bg.style.cssText='z-index:10020;display:flex;align-items:center;justify-content:center';
 const box=document.createElement('div');box.className='modal rf-payment-draft';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',scheduled?'Add New Payment Schedule':'Add New Payment');
 const title=scheduled?'Add New Payment Schedule':'Add New Payment';
 box.innerHTML=`<style>
 .rf-payment-draft{width:min(1100px,96vw)!important;max-width:none!important;max-height:94vh;overflow:auto;background:white;color:#253449;padding:0!important;border-radius:12px}
 .rf-payment-draft .rfPDHeader{padding:22px 24px;border-bottom:1px solid #dce4ec;font-size:19px;font-weight:700}
 .rf-payment-draft .rfPDTabs{display:flex;gap:20px;padding:0 24px;border-bottom:1px solid #dce4ec;flex-wrap:wrap}
 .rf-payment-draft .rfPDTabs button{border:0;background:transparent;color:#40566c;padding:14px 4px;border-radius:0;font-weight:600}
 .rf-payment-draft .rfPDTabs button[aria-selected=true]{border-bottom:3px solid #245a90;color:#173e67}
 .rf-payment-draft .rfPDContent{padding:22px 24px}.rf-payment-draft .rfPDGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin-bottom:24px}
 .rf-payment-draft .rfPDGrid label{display:flex;flex-direction:column;gap:8px;font-size:13px;font-weight:600;color:#263749}.rf-payment-draft .rfPDGrid .wide{grid-column:1/-1}
 .rf-payment-draft input,.rf-payment-draft select,.rf-payment-draft textarea{box-sizing:border-box;width:100%;padding:13px 11px;border:1px solid #ccd6df;border-radius:8px;background:#fff;color:#24384d;min-width:0}
 .rf-payment-draft input[readonly]{background:#f5f7f9}.rf-payment-draft .rfPDTable{overflow:auto;border:1px solid #d5dfe8;border-radius:9px;max-height:36vh}
 .rf-payment-draft table{width:100%;border-collapse:collapse;font-size:13px;min-width:675px}.rf-payment-draft th{position:sticky;top:0;text-align:left;background:#f3f6f9;color:#4c6276;z-index:1}.rf-payment-draft td,.rf-payment-draft th{padding:12px;border-bottom:1px solid #e3e9ef}.rf-payment-draft td input{min-width:112px}.rf-payment-draft .rfPDSummary{margin:16px 0 0 auto;width:min(380px,100%);border:1px solid #dce4ec;background:#f6f9fb;border-radius:12px;padding:13px 18px}.rf-payment-draft .rfPDSummary div{display:flex;justify-content:space-between;padding:8px 0;gap:12px}.rf-payment-draft .rfPDFooter{display:flex;align-items:center;justify-content:flex-end;gap:10px;padding:14px 24px;position:sticky;bottom:0;background:#fff;border-top:1px solid #dce4ec;flex-wrap:wrap}.rf-payment-draft .rfPDNotice{padding:13px;background:#eef4fa;border-radius:8px;font-size:13px;color:#324c65}.rf-payment-draft .rfPDErr{color:#a32424;font-size:13px;min-height:18px}.rf-payment-draft [hidden]{display:none!important}@media(max-width:650px){.rf-payment-draft .rfPDGrid{grid-template-columns:1fr;gap:14px}.rf-payment-draft .rfPDContent{padding:16px}.rf-payment-draft .rfPDHeader{padding:18px 16px}}
 </style><div class="rfPDHeader">${title}</div><div class="rfPDTabs" role="tablist"><button type="button" data-tab="info" aria-selected="true">Payment Info</button><button type="button" data-tab="method" aria-selected="false">Payment Method</button><button type="button" data-tab="other" aria-selected="false">Other</button></div>
 <div class="rfPDContent" data-pane="info"><div class="rfPDGrid"><label class="wide">Customer<input readonly data-f="customer" value="${esc(p.customer+' · '+st.name)}"></label><label>${scheduled?'Start Date':'Date'}<input type="date" data-f="date" value="${esc(today())}"></label><label>${scheduled?'Total Amount':'Amount'}<input type="number" min="0.01" step="0.01" inputmode="decimal" data-f="amount" placeholder="0.00"></label>${scheduled?'<label>Frequency<select data-f="frequency"><option>Monthly</option><option>Weekly</option><option>Every two weeks</option></select></label><label>Run Until<select disabled><option>Number of installments</option></select></label><label>Installments<input type="number" min="1" max="120" step="1" data-f="count" value="12"></label><label>Per Payment<input readonly data-f="per" value="$0.00"></label>':'<label>Name on Receipt (Optional)<input maxlength="120" data-f="receipt"></label>'}<label>Collector (Optional)<input data-f="collector" maxlength="120" placeholder="Collector name"></label></div>
 <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px"><strong>Apply to Bills</strong><button type="button" class="light mini" data-action="auto">Auto Apply</button></div>
 <div class="rfPDTable"><table><thead><tr><th>Apply</th><th>Bill / Description</th><th>Date</th><th>Total Amount</th><th>Open Amount</th><th>Apply Amount</th></tr></thead><tbody>${bills.map((v,i)=>`<tr><td><button type="button" class="light mini" data-apply="${i}">Apply</button></td><td>${esc(rfInvoiceLabel(v))}</td><td>${esc(v.invoiceDate||'—')}</td><td>${money(v.original)}</td><td>${money(v.balance)}</td><td><input type="number" min="0" max="${Math.round(v.balance*100)/100}" step=".01" inputmode="decimal" data-bill="${i}" aria-label="Apply amount for bill ${i+1}"></td></tr>`).join('')||'<tr><td colspan="6">No open bills.</td></tr>'}</tbody></table></div>
 <div class="rfPDSummary"><div><span>Open account balance</span><strong>${money(cap/100)}</strong></div><div><span>Total Applied</span><strong data-out="applied">$0.00</strong></div><div><span>Unapplied Amount</span><strong data-out="remaining">$0.00</strong></div>${scheduled?'<div><span>Last Installment</span><strong data-out="last">$0.00</strong></div>':''}</div><div class="rfPDErr" role="status" data-out="error"></div></div>
 <div class="rfPDContent" data-pane="method" hidden><p class="rfPDNotice">Sola will securely handle cards, ACH and saved payment methods once connected. Do not enter card numbers or bank account numbers into Remitford.</p><div class="rfPDGrid"><label>Payment Method<select data-f="method"><option value="card">Credit / debit card</option><option value="ach">ACH / bank account</option></select></label><label>Saved Method<input readonly value="Sola connection required"></label></div>${window.rfMailOwner?'<button class="light" type="button" data-action="settings">Sola / payment settings</button>':''}</div>
 <div class="rfPDContent" data-pane="other" hidden><div class="rfPDGrid"><label class="wide">Notes (Optional)<textarea maxlength="500" data-f="note" rows="3" placeholder="Payment reference or instructions"></textarea></label></div><p class="rfPDNotice">This is a payment preview. No payment or automatic schedule can be activated before Sola is connected and verified.</p></div>
 <div class="rfPDFooter"><button class="light" type="button" data-action="switch">${scheduled?'Make a Payment':'Schedule a Payment'}</button><button class="light" type="button" data-action="cancel">Cancel</button><button class="primary" type="button" data-action="review">${scheduled?'Review Payment Schedule':'Review Payment'}</button></div>`;
 bg.append(box);document.body.append(bg);
 const q=s=>box.querySelector(s),all=s=>Array.from(box.querySelectorAll(s)),f=k=>q('[data-f="'+k+'"]'),out=k=>q('[data-out="'+k+'"]'),inputs=all('[data-bill]'),cents=v=>{const n=Number(v);return Number.isFinite(n)&&n>=0&&n<=1e9?Math.round(n*100):0},amount=()=>cents(f('amount').value),limit=i=>cents(bills[i].balance),applied=()=>inputs.reduce((n,x)=>n+cents(x.value),0),set=(x,n)=>{x.value=n?(n/100).toFixed(2):''};
 const showTab=name=>{for(const el of all('[data-tab]'))el.setAttribute('aria-selected',String(el.dataset.tab===name));for(const el of all('[data-pane]'))el.hidden=el.dataset.pane!==name};
 for(const b of all('[data-tab]'))b.onclick=()=>showTab(b.dataset.tab);
 const update=()=>{const a=amount(),sum=applied();out('applied').textContent=money(sum/100);out('remaining').textContent=money(Math.max(0,a-sum)/100);let err=a>cap?'Amount exceeds the open account balance.':inputs.some((x,i)=>cents(x.value)>limit(i))?'An applied amount exceeds its open bill.':sum>a?'Applied amount exceeds payment amount.':'';if(scheduled){const n=Number(f('count').value),valid=Number.isInteger(n)&&n>=1&&n<=120&&(!a||n<=a);if(!valid)err=err||'Enter a valid number of installments (at least one cent each).';const part=valid?Math.floor(a/n):0;f('per').value=money(part/100);out('last').textContent=money(valid?(a-part*(n-1))/100:0)}out('error').textContent=err;return err};
 const auto=()=>{let rem=Math.min(amount(),cap);inputs.forEach((x,i)=>{const n=Math.min(limit(i),rem);set(x,n);rem-=n});update()};
 q('[data-action="auto"]').onclick=()=>{if(!amount())set(f('amount'),cap);auto()};
 for(const b of all('[data-apply]'))b.onclick=()=>{const i=Number(b.dataset.apply),others=applied()-cents(inputs[i].value);if(!amount())set(f('amount'),Math.min(cap,others+limit(i)));set(inputs[i],Math.max(0,Math.min(limit(i),amount()-others,cap-others)));update()};
 for(const x of [f('amount'),...inputs,...(scheduled?[f('count')]:[])])x.addEventListener('input',update);
 q('[data-action="cancel"]').onclick=()=>bg.remove();q('[data-action="switch"]').onclick=()=>{bg.remove();rfPaymentDraftForm(id,!scheduled)};
 const settings=q('[data-action="settings"]');if(settings)settings.onclick=()=>{bg.remove();rfClientPayment(st.id)};
 q('[data-action="review"]').onclick=()=>{const err=update();if(err||amount()<=0||applied()!==amount()||!f('date').value||!f('date').checkValidity()){showTab('info');out('error').textContent=err||'Enter a date and apply the full payment amount to bills.';return}const d=document.createElement('div');d.className='modalbg show';d.style.zIndex='10021';const panel=document.createElement('div');panel.className='modal';const heading=document.createElement('h2');heading.textContent=scheduled?'Payment schedule preview':'Payment preview';const note=document.createElement('p');note.textContent=p.customer+' · '+money(amount()/100)+' · '+f('date').value+' · '+(f('method').value==='ach'?'ACH':'Card')+(scheduled?' · '+f('count').value+' installments · '+f('frequency').value:'');const warning=document.createElement('p');warning.textContent='Preview only. Sola is not connected; no payment was charged, scheduled, or marked paid.';const back=document.createElement('button');back.className='primary';back.textContent='Back to form';back.onclick=()=>d.remove();panel.append(heading,note,warning,back);d.append(panel);document.body.append(d)};
 update();
}
function rfSolaPortal(id,scheduled=false){
 const rr=accountRows(id),p=rr[0],st=store(p?.storeId);
 if(!p||!st||window.rfReadOnly||rfAccountConnected(rr))return alert('This account is read-only or managed by its source system.');
 window.open('https://portal.solapayments.com/','_blank','noopener,noreferrer');
}
function rfSolaActivity(id){
 const rr=accountRows(id),p=rr[0];if(!p)return;
 const bg=document.createElement('div');bg.className='modalbg show';bg.style.zIndex='10020';const panel=document.createElement('div');panel.className='modal';panel.style.cssText='width:min(900px,96vw);max-height:90vh;overflow:auto';
 const h=document.createElement('h2');h.textContent='Sola payment activity';
 const customer=document.createElement('p');customer.textContent=p.customer+' · Open balance '+money(accountBalance(rr));
 const info=document.createElement('p');info.textContent='Automatic Sola synchronization is not connected. Payments and schedules must be confirmed in Sola before being reflected here. Merely opening the portal does not record or charge anything.';
 const history=document.createElement('h3');history.textContent='Saved account payment records';
 const table=document.createElement('table');table.innerHTML='<thead><tr><th>Date</th><th>Amount</th><th>Method</th><th>Status</th><th>Reference</th></tr></thead>';const body=document.createElement('tbody');
 for(const row of rr.filter(r=>num(r.paid)!==0)){const tr=document.createElement('tr');for(const value of [row.paymentTimestamp||row.date||'—',money(row.paid),row.method||'—',row.sourcePaymentStatus||row.status||'—',row.processorTransactionId||row.reference||'—']){const td=document.createElement('td');td.textContent=String(value);tr.append(td)}body.append(tr)}
 if(!body.children.length){const tr=document.createElement('tr');const td=document.createElement('td');td.colSpan=5;td.textContent='No saved payment records for this account.';tr.append(td);body.append(tr)}table.append(body);const wrap=document.createElement('div');wrap.className='tablewrap';wrap.append(table);
 const schedule=document.createElement('h3');schedule.textContent='Scheduled payments';const pending=document.createElement('p');pending.textContent='Not available until the Sola recurring API is connected. View active, completed and failed schedules in Sola for now.';
 const open=document.createElement('button');open.className='primary';open.textContent='Open Sola';open.onclick=()=>rfSolaPortal(id);const close=document.createElement('button');close.className='light';close.textContent='Close';close.onclick=()=>bg.remove();panel.append(h,customer,info,history,wrap,schedule,pending,open,close);bg.append(panel);document.body.append(bg);
}
function rfCompanyPayTarget(st,scheduled){
 const method=String(st?.rfPaymentName||'').trim(),sola=/^sola\b/i.test(method);
 const raw=String((scheduled?(st?.rfSchedulePaymentUrl||st?.rfPaymentUrl):st?.rfPaymentUrl)||'').trim();
 const clean=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
 if(raw){const url=clean(raw);if(!url)return {url:'',method,reason:'Invalid payment website. Ask the owner to check payment settings.'};if(sola&&new URL(url).hostname!=='portal.solapayments.com')return {url:'',method,reason:'Sola payment links must point to its official merchant portal.'};return {url,method,reason:''}}
 if(sola)return {url:'https://portal.solapayments.com/',method,reason:''};
 if(scheduled)return {url:'',method,reason:'No scheduling website has been configured for this company.'};
 return {url:'',method,reason:method?'No payment website has been configured for this company.':'Select a payment provider for this company first.'};
}
const rfPaymentProviderWindows=new Map();
function rfOpenPaymentProviderOnce(url){
 const address=new URL(url);const key=address.origin.replace(/[^a-z0-9]/gi,'_');
 const tab=window.open(url,'RemitfordPayment_'+key);
 if(!tab){alert('Your browser blocked the payment website. Allow pop-ups for Remitford and try again.');return false}
 try{tab.opener=null;tab.focus()}catch{}return true;
}
function rfOldPaymentProviderOnce(url){
 const parsed=new URL(url),key=parsed.origin;
 let entry=rfPaymentProviderWindows.get(key);
 if(entry&&!entry.tab.closed){
  try{if(entry.url!==url){entry.tab.location.href=url;entry.url=url}entry.tab.focus();return true}catch(e){rfPaymentProviderWindows.delete(key)}
 }
 const tab=window.open('about:blank','_blank');if(!tab){alert('Allow pop-ups for Remitford, then try again.');return false}
 try{tab.opener=null;tab.location.href=url;rfPaymentProviderWindows.set(key,{tab,url});tab.focus();return true}catch(e){try{tab.close()}catch(err){}alert('Could not open the payment website.');return false}
}
function rfCompanyPaymentPortal(id,scheduled=false){
 const rr=accountRows(id),p=rr[0],st=store(p?.storeId);
 if(!p||!st||window.rfReadOnly)return alert('Open an authorized customer account first.');
 const target=rfCompanyPayTarget(st,scheduled);
 if(target.url){return rfOpenPaymentProviderOnce(target.url)}
 const bg=document.createElement('div');bg.className='modalbg show';bg.style.zIndex='10020';const panel=document.createElement('div');panel.className='modal';
 const h=document.createElement('h2');h.textContent=(scheduled?'Schedule payment':'Make payment')+' · '+st.name;
 const note=document.createElement('p');note.textContent=target.reason;
 const instructions=document.createElement('p');instructions.textContent=st.rfPaymentInstructions||'';instructions.style.whiteSpace='pre-wrap';
 panel.append(h,note,instructions);
 if(window.rfMailOwner){const setup=document.createElement('button');setup.className='primary';setup.textContent='Company payment settings';setup.onclick=()=>{bg.remove();rfClientPayment(st.id)};panel.append(setup)}
 const close=document.createElement('button');close.className='light';close.textContent='Close';close.onclick=()=>bg.remove();panel.append(close);bg.append(panel);document.body.append(bg);
}
function rfSolaPortal(id,scheduled=false){return rfCompanyPaymentPortal(id,scheduled)}
function rfAccountPaymentRoute(id){
 const rr=accountRows(id),p=rr[0],st=store(p?.storeId);if(!p||!st)return alert('Open a customer account first.');
 if(!rfAccountConnected(rr))return rfCompanyPaymentPortal(id,false);
 if(!rfAccountConnected(rr))return rfSolaPortal(id,false);
 const connected=rfAccountConnected(rr),d=document.createElement('div');d.className='modalbg show';const panel=document.createElement('div');panel.className='modal';
 const h=document.createElement('h2');h.textContent=connected?'Payment status':'Sola payment';
 const summary=document.createElement('p');summary.textContent=st.name+' · '+p.customer+' · Open balance '+money(accountBalance(rr));
 const info=document.createElement('p');info.textContent=connected?'Read-only: your source system determines payment status. Requested sync: twice a day. No payment can be marked paid from this screen. The displayed balance is the latest saved data; live source sync must be connected separately.':'This account uses Remitford-managed billing. Sola will process card or ACH payments and store payment methods as secure tokens, not raw account numbers. No invoice is marked paid until a verified processor confirmation is matched to the correct bill. The Sola connection is not yet verified.';
 panel.append(h,summary,info);
 const bills=accountInvoices(rr).filter(v=>v.balance>0),head=document.createElement('h3');head.textContent='Open bills';panel.append(head);
 const list=document.createElement('div');list.className='tablewrap';const table=document.createElement('table');table.innerHTML='<thead><tr><th>Invoice</th><th>Due</th><th>Balance</th></tr></thead>';const tbody=document.createElement('tbody');
 for(const bill of bills){const row=document.createElement('tr');for(const value of [rfInvoiceLabel(bill),bill.dueDate||bill.invoiceDate||'—',money(bill.balance)]){const cell=document.createElement('td');cell.textContent=value;row.append(cell)}tbody.append(row)}table.append(tbody);list.append(table);panel.append(list);
 if(!bills.length){const none=document.createElement('p');none.textContent='No open bills.';panel.append(none)}
 if(connected){const rules=document.createElement('button');rules.className='light';rules.textContent='Commission report';rules.onclick=()=>{d.remove();rfCommissionReport(st.id)};panel.append(rules);const button=document.createElement('button');button.className='light';button.textContent='Refresh saved records';button.onclick=()=>{d.remove();rfOneClickUpdate()};panel.append(button);
  for(const [index,c] of (st.rfConnections||[]).entries()){const b=document.createElement('button');b.className='light';b.textContent='Open '+(c.label||c.provider||'source system');b.onclick=()=>rfOpenConnection(st.id,index);panel.append(b)}
 }else if(window.rfMailOwner&&!window.rfReadOnly){const setup=document.createElement('button');setup.className='primary';setup.textContent='Sola / payment settings';setup.onclick=()=>{d.remove();rfClientPayment(st.id)};panel.append(setup)}
 const close=document.createElement('button');close.className='light';close.textContent='Close';close.onclick=()=>d.remove();panel.append(close);d.append(panel);document.body.append(d);
}

function storeTableRows(rows){let groups=accountGroups(rows);let out='';for(let [key,rr] of groups){let collector=rr.find(p=>p.kvm&&p.transactionType==='BILL')?.kvm;if(!rfKvmMatch(collector))continue;if(!rr.some(p=>[p.customer,p.account,p.phone,p.email,p.invoice,p.reference].some(x=>String(x||'').toLowerCase().includes(search.toLowerCase()))))continue;let p=rr.find(x=>x.account)||rr[0], count=new Set(rr.map(x=>x.invoice||x.id)).size;let opened=rr.some(x=>x.id===openAccount);out+=`<tr><td><b>${esc(p.customer)}</b>${rfKvmInfo(collector)}<div class="small muted">Account ${esc([...new Set(rr.map(x=>x.account).filter(Boolean))].join(', ')||'—')}</div></td><td>${rfVoicePhone(p.phone)}<br>${esc(p.email)}</td><td>${count} invoice(s)</td><td class="r">${money(accountBalance(rr))}</td><td colspan="5"></td><td><button class="primary mini" onclick="openCustomer('${esc(opened?'':p.id)}')">${opened?'Close':'Open Account'}</button></td></tr>`;if(opened)out+=`<tr class="rf-account-popup-row"><td colspan="10" class="workspace-cell"><div class="rf-account-overlay"><div class="workspace rf-account-dialog rf-account-modern" data-rf-account="${esc(p.id)}" role="dialog" aria-modal="true" aria-label="Customer account"><div class="rf-account-top"><span><span class="rf-account-brand-dot"></span> CUSTOMER ACCOUNT <span class="rf-account-breadcrumb"> / ${esc(stName(p.storeId)||'Company')}</span></span><button type="button" class="light" onclick="openCustomer('')">✕ Close</button></div><div class="rf-collector-identity rf-modern-identity"><div class="rf-modern-person"><div class="rf-account-avatar">${esc(String(p.customer||'Customer').split(/\s+/).slice(0,2).map(s=>s.charAt(0)).join('').toUpperCase())}</div><div><div class="rf-account-kicker">${esc(stName(p.storeId)||'Company')} ${p.account?'· Account '+esc(p.account):''}</div><h2>${esc(p.customer)}</h2><div class="rf-identity-contact">${[p.phone,p.phone2,p.email,p.address].filter(Boolean).map(v=>'<span>'+esc(v)+'</span>').join('')||'<span>No contact information saved</span>'}</div><div class="rf-account-badges"><span>${esc(smartMeta(rr).customerStatus||'Status not set')}</span><span>${esc(rfDebtStatus(rr))}</span>${majorHold(rr)?'<span class="rf-hold-badge">On hold</span>':''}</div></div></div><div class="rf-modern-balance"><small>OPEN BALANCE</small><b>${money(accountBalance(rr))}</b><small>Outstanding across this account</small></div></div><div class="rf-daily-actions"><button class="primary" onclick="rfAccountPaymentRoute('${esc(p.id)}')">${esc(rfAccountPaymentLabel(rr))}</button>${rfAccountConnected(rr)&&store(p.storeId)?.rfPaymentName?`<button class="light" onclick="rfCompanyPaymentPortal('${esc(p.id)}',false)">Make payment</button><button class="light" onclick="rfCompanyPaymentPortal('${esc(p.id)}',true)">Schedule payment</button>`:''}${rfAccountConnected(rr)?'':`<button class="light" onclick="rfSolaPortal('${esc(p.id)}',true)">Schedule payment</button><button class="light" onclick="rfSolaActivity('${esc(p.id)}')">Sola activity</button>`}<button class="light" onclick="rfCollectorCall('${esc(p.id)}')">Call</button><button class="light" onclick="rfQuickCallMade('${esc(p.id)}')" title="After making the call, save a simple called-customer entry">Log call made</button><button class="light" onclick="rfDraftMessage('${esc(p.id)}','text')">Text</button><button class="light" onclick="rfDraftMessage('${esc(p.id)}','email')">Email</button>${rfAccountConnected(rr)?'':`<button class="light" onclick="addAccountInvoice('${esc(p.id)}')">+ Add Bill</button><button class="light" onclick="editAccount('${esc(p.id)}')">Edit Customer</button>`}</div>${rfCollectorStyleAccount(p.id,rr)}<section class="rf-legacy-details rf-details-tab" data-rf-section="details" id="rf-account-tab-details" role="tabpanel" hidden><h3>Account details &amp; documents</h3>${rfStatusHeader(p.id,rr)}${rfCustomerSummary(p.id,rr)}<div class="workspace-actions rf-main-actions"><button class="primary mini" onclick="workAction('${esc(p.id)}')">+ Log Action</button><button class="light mini" onclick="rfAccountPaymentRoute('${esc(p.id)}')">${esc(rfAccountPaymentLabel(rr))}</button></div><details class="rf-account-more"><summary>More account tools</summary><div class="workspace-actions"><button class="light mini" onclick="editAccount('${esc(p.id)}')">Edit Account Information</button><button class="light mini" onclick="mergeAccounts('${esc(p.id)}')">Merge Accounts</button><button class="light mini" onclick="addAccountInvoice('${esc(p.id)}')">Add Bill</button><button class="light mini" onclick="rfSplitBills('${esc(p.id)}')">Split Bill</button><button class="light mini" onclick="createPrintInvoice('${esc(p.id)}')">Create &amp; Print Invoice</button><button class="light mini" onclick="createPrintStatement('${esc(p.id)}')">Create &amp; Print Statement</button><button class="light mini" onclick="rfSendStatement('${esc(p.id)}','email')">Email Statement</button><button class="light mini" onclick="rfSendStatement('${esc(p.id)}','invoice')">Email Invoice</button><button class="light mini" onclick="rfSendStatement('${esc(p.id)}','text')">Text Statement</button></div></details><div class="workspace-basic"><h3>Business contact information</h3><div class="workspace-fields">${[['Phone',p.phone],['Other Phone',p.phone2],['Email',p.email],['WhatsApp',p.whatsapp],['Contact Person',p.contact],['Address',p.address]].map(([label,value])=>`<div><span>${label}</span><b>${['Phone','Other Phone'].includes(label)?rfVoicePhone(value||'—'):esc(value||'—')}</b></div>`).join('')}</div></div><section class="account-tab-area"><h3 class="workspace-section-title">Account tools</h3>${smartPanel(p.id,rr)}<div class="workspace-extras">${extraContacts(rr).length?`<details class="card document-fold account-compact"><summary><b>Additional Owners & Contacts</b></summary><div class="document-fold-body">${contactPanel(p.id,rr)}</div></details>`:''}<details class="card document-fold account-compact"><summary><b>Account Documents</b><span class="muted small"> — Open to upload, drag, paste, or view saved documents</span></summary><div class="document-fold-body"><button class="primary" onclick="uploadAccountDocs('${esc(p.id)}')">+ Upload Documents</button><div tabindex="0" role="region" aria-label="Paste or drop customer documents" style="border:2px dashed #8295aa;border-radius:8px;padding:18px;margin:12px 0;background:#fff" ondragover="event.preventDefault()" ondrop="dropAccountDocs(event,'${esc(p.id)}')" onpaste="pasteAccountDocs(event,'${esc(p.id)}')" onclick="this.focus()"><b>Drag customer documents here</b><p>Or click here and press Ctrl + V to paste a document or image.</p><button class="light" onclick="event.stopPropagation();readAccountClipboard('${esc(p.id)}')">Paste from Clipboard</button><div id="pasteDocStatus" role="status"></div></div><div id="accountFiles">Loading documents...</div></div></details><details class="card document-fold account-compact"><summary><b>Primary Owner 1</b><span class="muted small">${esc(p.owner1||'')}</span></summary><div class="document-fold-body"><b>Name:</b> ${esc(p.owner1||'—')}<br><b>Phone:</b> ${rfVoicePhone(rr.find(x=>x.owner1Phone)?.owner1Phone||'—')}<br><b>Other Phone:</b> ${rfVoicePhone(rr.find(x=>x.owner1OtherPhone)?.owner1OtherPhone||'—')}<br><b>Email:</b> ${esc(rr.find(x=>x.owner1Email)?.owner1Email||'—')}<br><b>WhatsApp:</b> ${esc(rr.find(x=>x.owner1WhatsApp)?.owner1WhatsApp||'—')}<br><b>Address:</b> ${esc(rr.find(x=>x.owner1Address)?.owner1Address||'—')}<br><button class="light mini" onclick="editAccount('${esc(p.id)}')">Edit Account Information</button></div></details><details class="card document-fold account-compact"><summary><b>Primary Owner 2</b><span class="muted small">${esc(p.owner2||'')}</span></summary><div class="document-fold-body"><b>Name:</b> ${esc(p.owner2||'—')}<br><b>Phone:</b> ${rfVoicePhone(rr.find(x=>x.owner2Phone)?.owner2Phone||'—')}<br><b>Other Phone:</b> ${rfVoicePhone(rr.find(x=>x.owner2OtherPhone)?.owner2OtherPhone||'—')}<br><b>Email:</b> ${esc(rr.find(x=>x.owner2Email)?.owner2Email||'—')}<br><b>WhatsApp:</b> ${esc(rr.find(x=>x.owner2WhatsApp)?.owner2WhatsApp||'—')}<br><b>Address:</b> ${esc(rr.find(x=>x.owner2Address)?.owner2Address||'—')}<br><button class="light mini" onclick="editAccount('${esc(p.id)}')">Edit Account Information</button></div></details><details class="card document-fold account-compact"><summary><b>Account Notes</b></summary><div class="document-fold-body"><p style="white-space:pre-wrap">${esc(p.accountNotes||'')}</p></div></details><details class="card document-fold account-compact"><summary><b>Possible Information (Unverified)</b></summary><div class="document-fold-body" style="white-space:pre-wrap">${esc(p.possibleInformation||'—')}</div></details></div></section></section></div></div></td></tr>`}return out||'<tr><td colspan="10" class="empty">No customers yet.</td></tr>'}
function renderStoreRows(){document.getElementById('storeRows').innerHTML=storeTableRows(db.payments.filter(p=>p.storeId===activeStore));if(openAccount)showAccountDocs(openAccount);if(activeStore&&document.getElementById('storeFiles'))showStoreDocs(activeStore)}
function viewPayments(){setHeader('Payments','All customer payments, with methods and transaction references.',`<button class="light" onclick="switchPage('stores')">Open accounts</button>`);let rows=db.payments.filter(p=>[p.customer,p.invoice,p.reference,stName(p.storeId)].some(x=>String(x||'').toLowerCase().includes(search.toLowerCase())));return `<div class="card"><div class="tools"><input placeholder="Search customer, invoice, reference..." value="${esc(search)}" oninput="search=this.value;refreshPayments()" id="paymentSearch"><span class="muted small">${db.payments.filter(p=>num(p.paid)!==0).length} payment entries</span></div><div class="tablewrap"><table><thead><tr><th>Store</th><th>Customer</th><th>Invoice</th><th>Paid Date</th><th class="r">Paid</th><th>Method</th><th>Reference</th><th>Status</th><th></th></tr></thead><tbody id="paymentRows">${paymentRows(rows)}</tbody></table></div></div>`}
function paymentRows(rows){return rows.filter(p=>num(p.paid)!==0).map(p=>`<tr><td>${esc(stName(p.storeId))}</td><td><b>${esc(p.customer)}</b></td><td>${esc(p.invoice)}</td><td>${esc(p.date)}</td><td class="r">${money(p.paid)}</td><td>${esc(p.method)}</td><td>${esc(p.reference)}</td><td>${statusPill(p.status)}</td><td><div class="rowbuttons"><button class="light mini" onclick="editPayment('${esc(p.id)}')">Edit</button><button class="light mini" onclick="printReceipt('${esc(p.id)}')">Receipt</button><button class="red mini" onclick="deletePayment('${esc(p.id)}')">Delete</button></div></td></tr>`).join('')||'<tr><td colspan="9" class="empty">No payments yet.</td></tr>'}
function refreshPayments(){document.getElementById('paymentRows').innerHTML=paymentRows(db.payments.filter(p=>[p.customer,p.invoice,p.reference,stName(p.storeId)].some(x=>String(x||'').toLowerCase().includes(search.toLowerCase()))))}
function viewChecks(){setHeader('Checks & Payouts','Track client payout checks and Remitford commission withdrawals.',`<button class="gold" onclick="editCheck()">+ Record Check</button>`);return `<div class="card"><div class="notice">Only <b>Cleared</b> checks reduce the balance still owed to the client or the commission still to take. Verify clearance with your bank first.</div><div class="tablewrap"><table><thead><tr><th>Store</th><th>Type</th><th>Check Date</th><th>Check #</th><th class="r">Amount</th><th>Status</th><th>Cleared Date</th><th>Notes</th><th></th></tr></thead><tbody>${db.checks.map(c=>`<tr><td>${esc(stName(c.storeId))}</td><td>${esc(c.type)}</td><td>${esc(c.date)}</td><td>${esc(c.number)}</td><td class="r">${money(c.amount)}</td><td>${statusPill(c.status)}</td><td>${esc(c.clearedDate)}</td><td>${esc(c.notes)}</td><td><button class="light mini" onclick="editCheck('${esc(c.id)}')">Edit / Clear</button> <button class="red mini" onclick="deleteCheck('${esc(c.id)}')">Delete</button></td></tr>`).join('')||'<tr><td colspan="9" class="empty">No checks recorded.</td></tr>'}</tbody></table></div></div>`}
function viewCalls(){let rows=calls();setHeader('Scheduled Calls','All next-call dates across every Store, including upcoming, today, and overdue calls.',`<button class="gold" onclick="switchPage('stores')">Open Stores</button>`);return `<div class="metrics">${metric('Scheduled Calls',String(rows.length))}${metric('Overdue',String(rows.filter(p=>p.nextCall<today()).length))}${metric('Today',String(rows.filter(p=>p.nextCall===today()).length))}${metric('Upcoming',String(rows.filter(p=>p.nextCall>today()).length))}</div><div class="card"><div class="tablewrap"><table><thead><tr><th>Next Call Date</th><th>Customer</th><th>Store</th><th>Phone</th><th>Notes</th><th></th></tr></thead><tbody>${rows.map(p=>`<tr><td>${p.nextCall<today()?'<span class="pill bad">'+esc(p.nextCall)+' · Overdue</span>':p.nextCall===today()?'<span class="pill warn">Today</span>':'<span class="pill">'+esc(p.nextCall)+' · Upcoming</span>'}</td><td><b>${esc(p.customer)}</b></td><td>${esc(stName(p.storeId))}</td><td>${rfVoicePhone(p.phone)}</td><td>${esc(p.notes)}</td><td><button class="light mini" onclick="editCall('${esc(p.id)}')">Update Call</button></td></tr>`).join('')||'<tr><td colspan="6" class="empty">No calls scheduled. Open a customer and set a Next Call Date.</td></tr>'}</tbody></table></div></div>`}
function viewDocs(){setHeader('Documents','Store document links for your account records.',`<button class="gold" onclick="editDoc()">+ Add Document Link</button>`);return `<div class="card"><div class="tablewrap"><table><thead><tr><th>Store</th><th>Customer</th><th>Invoice</th><th>Type</th><th>File Link</th><th>Notes</th><th></th></tr></thead><tbody>${db.documents.map(d=>`<tr><td>${esc(stName(d.storeId))}</td><td>${esc(d.customer)}</td><td>${esc(d.invoice)}</td><td>${esc(d.type)}</td><td>${/^https?:\/\//i.test(d.url)?`<a href="${esc(rfCloudSafeLink(d.url))}" target="_blank" rel="noopener noreferrer">Open document</a>`:esc(d.url)}</td><td>${esc(d.notes)}</td><td><button class="light mini" onclick="editDoc('${esc(d.id)}')">Edit</button> <button class="red mini" onclick="deleteDoc('${esc(d.id)}')">Delete</button></td></tr>`).join('')||'<tr><td colspan="7" class="empty">No document links yet.</td></tr>'}</tbody></table></div></div>`}
function viewSettings(){setHeader('Backup & Import','Protect your data and bring in customer lists.',`<button class="gold" onclick="exportBackup()">Download Backup</button>`);return `<div class="grid2"><div class="card"><h2>Save & Restore</h2><p>Your data is stored locally in this browser on this computer. This app does not connect to ChatGPT or send customer records to ChatGPT.</p><div class="tools"><button class="primary" onclick="exportBackup()">Download JSON Backup</button><button class="light" onclick="restoreBackup()">Restore Backup</button></div><p class="muted small">Save backups outside the computer too. Private browsing or clearing browser data can delete local data. Restoring replaces the app's current records.</p></div><div class="card"><h2>Import Customers</h2><p>Import a CSV from Excel or Google Sheets into a selected Store. The app matches common headers and skips rows with a duplicate invoice number within that Store.</p><div class="tools"><select id="importStore">${db.stores.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select><button class="primary" onclick="importCSV()">Choose CSV File</button><button class="gold" onclick="importStatements()">Upload PDF Statements</button></div><p class="muted small">Columns recognized: Customer Name, Phone, Other Phone, Email, Invoice / Account #, Amount Owed. Save an Excel list as CSV first.</p></div></div><div class="card"><h2>About this app</h2><p><b>Offline Remitford Mini Collection Desk</b> — single-user personal browser app. No ChatGPT connection, remote access, bank connection, real payment processing, email sending, user logins, or cloud synchronization. All records remain in this browser on this computer.</p><button class="light" onclick="downloadCSVTemplate()">Download Customer CSV Template</button></div>`}
function deletePayment(id){let p=db.payments.find(x=>x.id===id);if(!p)return;if(rfAccountConnected(accountRows(id))||num(p.paid)>0)return alert('Connected records and confirmed payments must be corrected through their source, not deleted here.');if(!confirm('Delete this invoice/payment record? This cannot be undone. Export a backup first if unsure.'))return;db.payments=db.payments.filter(x=>x.id!==id);if(openAccount===id)openAccount='';save();render()}
function deleteCheck(id){let c=db.checks.find(x=>x.id===id);if(!c||!confirm('Delete this check record?'))return;db.checks=db.checks.filter(x=>x.id!==id);save();render()}
function deleteDoc(id){let d=db.documents.find(x=>x.id===id);if(!d||!confirm('Delete this document link?'))return;db.documents=db.documents.filter(x=>x.id!==id);save();render()}
async function deleteStore(id){let s=store(id);if(!s||!confirm('Delete '+s.name+' and all its customer, payment, check, and document-link records? Export a backup first.'))return;let paymentIds=new Set(db.payments.filter(x=>x.storeId===id).map(x=>x.id));let docKeys=new Set(db.payments.filter(x=>x.storeId===id).map(x=>x.docKey).filter(Boolean));db.stores=db.stores.filter(x=>x.id!==id);for(let k of ['payments','checks','documents'])db[k]=db[k].filter(x=>x.storeId!==id);if(docKeys.size){try{let files=await docOp('readonly',o=>o.getAll());for(let f of files)if(docKeys.has(f.key))await docOp('readwrite',o=>o.delete(f.id))}catch(e){alert('Store records deleted, but some attached files may remain in local browser storage: '+e.message)}}if(activeStore===id)activeStore='';if(paymentIds.has(openAccount))openAccount='';save();render()}
function modal(title,fields,onSave){document.getElementById('modalSave').textContent='Save';document.getElementById('modalTitle').textContent=title;document.getElementById('modalBody').innerHTML=`<div class="formgrid">${fields.map(f=>`<div class="field ${f.wide?'wide':''}"><label for="f_${f.k}">${esc(f.label)}</label>${f.type==='select'?`<select id="f_${f.k}">${f.options.map(o=>`<option value="${esc(o)}" ${String(f.value)===String(o)?'selected':''}>${esc(o)}</option>`).join('')}</select>`:f.type==='textarea'?`<textarea rows="3" id="f_${f.k}">${esc(f.value)}</textarea>`:`<input id="f_${f.k}" type="${f.type||'text'}" value="${esc(f.value)}" ${f.required?'required':''} ${f.step?'step="any"':''}>`}</div>`).join('')}</div>`;if(title==='Edit Account Information'){let grid=document.querySelector('#modalBody .formgrid');for(let i of [1,2]){let d=document.createElement('details');d.className='card document-fold field wide';let h=document.createElement('summary');h.textContent='Primary Owner '+i;d.append(h);let inner=document.createElement('div');inner.className='formgrid document-fold-body';for(let suffix of ['', 'Phone','OtherPhone','Email','WhatsApp','Address']){let el=document.getElementById('f_owner'+i+suffix);if(el)inner.append(el.closest('.field'))}d.append(inner);grid.append(d)}}document.getElementById('modalbg').classList.add('show');document.getElementById('modalSave').onclick=()=>{let out={};for(let f of fields){let v=document.getElementById('f_'+f.k).value.trim();if(f.required&&!v){alert('Please fill in '+f.label);return}out[f.k]=f.type==='number'?num(v):v}if(onSave(out)!==false)closeModal()}}
function closeModal(){document.getElementById('modalbg').classList.remove('show')}
const field=(k,label,value='',type='text',opts={})=>({k,label,value,type,...opts});const storesSelect=()=>db.stores.map(s=>s.id);const defaultStore=()=>activeStore||db.stores[0]?.id||'';
function editStore(id=''){let s=store(id)||{};modal(s.id?'Edit Store':'Add Store',[field('id','Store Number',s.id||String(1001+db.stores.length),'text',{required:true}),field('name','Store / Business Name',s.name||'','text',{required:true}),field('commission','Remitford Commission %',s.commission??10,'number'),field('legal','Legal Business Name',s.legal),field('logo','Company Logo URL (HTTPS)',s.logo||''),field('phone','Phone',s.phone),field('phone2','Other Phone',s.phone2),field('email','Business Email',s.email,'email'),field('contact','Contact Name',s.contact),field('contactPhone','Contact Phone',s.contactPhone),field('contactEmail','Contact Email',s.contactEmail,'email'),field('address','Street Address',s.address),field('city','City',s.city),field('state','State',s.state),field('zip','ZIP',s.zip),field('notes','Notes',s.notes,'textarea',{wide:true})],o=>{if(!id&&store(o.id)){alert('Store number already exists.');return false}if(id&&id!==o.id&&store(o.id)){alert('Store number already exists.');return false}if(id&&o.id!==id){for(let group of ['payments','checks','documents'])for(let item of db[group])if(item.storeId===id)item.storeId=o.id;activeStore=o.id}let i=db.stores.findIndex(x=>x.id===id);if(i<0)db.stores.push(o);else db.stores[i]={...db.stores[i],...o};save();render()})}
function rfDateInput(v){let t=String(v||'').trim(),m=t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(m)t=m[3]+'-'+m[1].padStart(2,'0')+'-'+m[2].padStart(2,'0');if(!/^\d{4}-\d{2}-\d{2}$/.test(t))return '';let d=new Date(t+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===t?t:''}
function rfBillDate(rows,key){let ordered=[...rows.filter(r=>!num(r.paid)),...rows];for(let r of ordered){let d=rfDateInput(r[key]);if(d)return d}if(key==='invoiceDate')for(let r of ordered){let m=String(r.notes||'').match(/\bInvoice date\s*:?\s*(\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2})/i);if(m&&rfDateInput(m[1]))return rfDateInput(m[1])}return ''}
function editPayment(id='',sid=''){let p=db.payments.find(x=>x.id===id)||{storeId:sid||defaultStore(),customer:'',phone:'',phone2:'',email:'',invoice:'',owed:0,date:today(),paid:0,method:'',reference:'',status:'Bill',nextCall:'',notes:''};if(id&&(rfAccountConnected(accountRows(id))||num(p.paid)>0))return rfAccountPaymentRoute(id);modal(id?'Edit Customer / Bill':'Add Customer / Bill',[field('storeId','Store Number',p.storeId,'select',{options:storesSelect()}),field('customer','Customer Name',p.customer,'text',{required:true}),field('phone','Phone',p.phone),field('phone2','Other Phone',p.phone2),field('email','Email',p.email,'email'),field('invoice','Invoice #',p.invoice),field('invoiceDate','Invoice Date',rfBillDate([p],'invoiceDate'),'date'),field('dueDate','Due Date',rfBillDate([p],'dueDate'),'date'),field('owed','Original Amount Owed $',p.owed,'number'),field('nextCall','Next Call Date',rfDateInput(p.nextCall),'date'),field('notes','Last Update / Notes',p.notes,'textarea',{wide:true})],o=>{if(store(o.storeId)?.rfClientMode==='CONNECTED')return alert('Connected bills must come from the source system.'),false;o.paid=0;o.status='Bill';o.date='';o.method='';o.reference='';if(!o.paid){o.status='Bill';o.date='';o.method='';o.reference=''}else if(o.status==='Bill'){alert('Choose the actual payment status.');return false}if(o.paid<0||(o.owed<0&&o.paid>0)){alert('A credit cannot contain a cash payment.');return false}if(!o.paid)o.transactionType=o.owed<0?'CREDIT ADJUSTMENT':(p.transactionType==='CREDIT ADJUSTMENT'?'INVOICE':p.transactionType||'INVOICE');if(o.reference&&db.payments.some(x=>x.id!==id&&x.reference===o.reference)){if(!confirm('This payment reference already exists. Save anyway?'))return false}if(!store(o.storeId)){alert('Select a valid company.');return false}let before=db.payments.slice(),savedId=id||uid();if(id){let idx=db.payments.findIndex(x=>x.id===id);for(let k of ['invoiceDate','dueDate','nextCall'])if(!o[k]&&p[k])o[k]=p[k];db.payments[idx]={...db.payments[idx],...o,id}}else db.payments.push({...o,id:savedId});if(!save()){db.payments=before;return false}if(!id){page='stores';activeStore=o.storeId;search='';filter='all';openAccount=savedId}render();})}
function editCall(id){let p=db.payments.find(x=>x.id===id);if(!p)return;modal('Update Call · '+p.customer,[field('nextCall','Next Call Date',p.nextCall,'date'),field('notes','Update / What Happened',p.notes,'textarea',{wide:true})],o=>{Object.assign(p,o);save();render()})}
function editCheck(id=''){let c=db.checks.find(x=>x.id===id)||{storeId:defaultStore(),type:'Client Payout',date:today(),number:'',amount:0,status:'Issued',clearedDate:'',notes:''};modal(id?'Edit / Clear Check':'Record Check',[field('storeId','Store',c.storeId,'select',{options:storesSelect()}),field('type','Check Type',c.type,'select',{options:['Client Payout','Remitford Commission']}),field('date','Check Date',c.date,'date'),field('number','Check Number',c.number),field('amount','Amount $',c.amount,'number'),field('status','Check Status',c.status,'select',{options:['Issued','Cleared','Voided']}),field('clearedDate','Bank Cleared Date',c.clearedDate,'date'),field('notes','Notes',c.notes,'textarea',{wide:true})],o=>{if(o.amount<0){alert('Amount must not be negative.');return false}if(o.status==='Cleared'&&(!o.clearedDate||!o.number)){if(!confirm('This check is missing a number or bank cleared date. Mark Cleared anyway?'))return false}if(id)db.checks[db.checks.findIndex(x=>x.id===id)]={...o,id};else db.checks.push({...o,id:uid()});save();render()})}
function editDoc(id=''){let d=db.documents.find(x=>x.id===id)||{storeId:defaultStore(),customer:'',invoice:'',type:'Invoice',url:'',notes:''};modal(id?'Edit Document Link':'Add Document Link',[field('storeId','Store',d.storeId,'select',{options:storesSelect()}),field('customer','Customer',d.customer),field('invoice','Invoice #',d.invoice),field('type','Document Type',d.type,'select',{options:['Invoice','Receipt','Check','Agreement','Statement','Other']}),field('url','Document Link (https://...)',d.url,'text',{wide:true}),field('notes','Notes',d.notes,'textarea',{wide:true})],o=>{if(id)db.documents[db.documents.findIndex(x=>x.id===id)]={...o,id};else db.documents.push({...o,id:uid()});save();render()})}
function dl(name,content,type='application/json'){let blob=new Blob([content],{type});let url=URL.createObjectURL(blob);let a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function exportBackup(){dl('Remitford_Backup_'+today()+'.json',JSON.stringify(db,null,2))}
function restoreBackup(){let el=document.getElementById('fileInput');el.accept='.json';el.value='';el.onchange=()=>{let f=el.files[0];if(!f)return;let reader=new FileReader();reader.onload=()=>{try{let o=JSON.parse(reader.result);if(!o.stores||!o.payments||!o.checks)throw new Error('Not a Remitford backup');if(confirm('Replace all current app records with this backup?')){db=sanitize(o);save();activeStore='';render()}}catch(e){alert('Could not read backup: '+e.message)}};reader.readAsText(f)};el.click()}
function csvParse(text){let rows=[],row=[],v='',quoted=false;for(let i=0;i<text.length;i++){let c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){v+='"';i++}else quoted=!quoted}else if(c===','&&!quoted){row.push(v);v=''}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(v);if(row.some(x=>x.trim()))rows.push(row);row=[];v=''}else v+=c}row.push(v);if(row.some(x=>x.trim()))rows.push(row);return rows}
function importCSV(){let sid=document.getElementById('importStore').value;let el=document.getElementById('fileInput');el.accept='.csv,.txt';el.value='';el.onchange=()=>{let f=el.files[0];if(!f)return;let reader=new FileReader();reader.onload=()=>{try{let rows=csvParse(reader.result);if(rows.length<2)throw Error('CSV contains no customer rows');let headers=rows.shift().map(x=>x.trim().toLowerCase().replace(/[^a-z0-9]/g,''));let get=(row,aliases)=>{for(let a of aliases){let i=headers.indexOf(a);if(i>=0)return (row[i]||'').trim()}return ''};let added=0,skipped=0;for(let r of rows){let invoice=get(r,['invoiceaccount','invoiceaccountnumber','invoicenumber','invoice','accountnumber','account','invoiceaccount']);let customer=get(r,['customername','customer','name','debtorname']);if(!customer&&!invoice){skipped++;continue}if(invoice&&db.payments.some(p=>p.storeId===sid&&p.invoice.toLowerCase()===invoice.toLowerCase())){skipped++;continue}db.payments.push({id:uid(),storeId:sid,customer,phone:get(r,['phone','phonenumber','primaryphone']),phone2:get(r,['secondphone','phone2']),email:get(r,['email','emailaddress']),invoice,owed:num(get(r,['amountowed','originalbalance','amount','balance','owed'])),date:'',paid:0,method:'',reference:'',status:'Pending',nextCall:'',notes:''});added++}save();alert(`Imported ${added} records into ${stName(sid)}. Skipped ${skipped} blanks/duplicates.`);switchPage('stores',sid)}catch(e){alert('Import failed: '+e.message)}};reader.readAsText(f)};el.click()}
function downloadCSVTemplate(){dl('Remitford_Customer_Import_Template.csv','Customer Name,Phone,Other Phone,Email,Invoice / Account #,Amount Owed\n', 'text/csv')}
function printReceipt(id){let p=db.payments.find(x=>x.id===id);if(!p)return;let w=window.open('','_blank');if(!w){alert('Please allow popups to print receipts.');return}let h=`<!doctype html><html><head><title>Receipt</title><style>body{font:16px Arial;margin:55px;color:#243548}h1{color:#142c44}table{border-collapse:collapse;width:100%;max-width:600px}td{padding:10px;border-bottom:1px solid #ddd}.small{color:#777;font-size:12px}</style></head><body><h1>REMITFORD</h1><h2>Payment Record Receipt</h2><table>${[['Business',stName(p.storeId)],['Customer',p.customer],['Invoice',p.invoice],['Date',p.date],['Amount',money(p.paid)],['Method',p.method],['Reference',p.reference],['Status',p.status]].map(x=>`<tr><td><b>${esc(x[0])}</b></td><td>${esc(x[1])}</td></tr>`).join('')}</table><p class="small">This is a record of an entry in Remitford Mini Collection Desk. It is not independent proof of bank settlement.</p><scr${'ipt'}>window.print()<\/script><style>.rf-overview{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0}.rf-overview .rf-status-bar{margin:0;padding:9px}.rf-overview .rf-important,.rf-offer{background:#142c44;color:white;border-radius:8px;padding:10px}.rf-important small{color:#dce7f3}.rf-owner-grid{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.rf-owner-card{border:1px solid #9aafc4;border-top:4px solid #142c44;border-radius:8px;padding:12px;background:#f5f8fc}.rf-owner-card h2,.rf-owner-card h3{margin:3px 0}.rf-offer{margin:8px 0}@media(max-width:700px){.rf-overview,.rf-owner-grid{grid-template-columns:1fr}}</style></body></html>`;w.document.write(h);w.document.close()}

function parseStatement(lines){
let head=lines.findIndex(l=>/Account No\./i.test(l)&&/Phone/i.test(l)); if(head<0)throw Error('Unrecognized statement header');
let info=(lines.slice(head+1).find(l=>l.trim())||'').trim(), account=info.match(/^\d+/)?.[0], phone=info.match(/\d{3}-\d{3}-\d{4}/)?.[0]||'', email=info.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]+/)?.[0]||'';
let addressLines=lines.slice(0,head).filter(l=>l.trim()&&l.search(/\S/)<20).map(l=>l.trim());let customer=addressLines[0], address=addressLines.slice(1).join(', ');if(!customer||!account)throw Error('Missing customer or account');
let rows=[];let rowStart=/^(\d{1,2}\/\d{1,2}\/\d{4})\s+(\d+)\s+(INVOICE|CREDIT ADJUSTMENT|BAD CHECK)\b/i;for(let i=0;i<lines.length;i++){let l=lines[i].trim(),m=l.match(rowStart);if(!m)continue;let amounts=t=>[...t.matchAll(/\(\$[\d,]+\.\d{2}\)|-?\$[\d,]+\.\d{2}/g)].map(x=>Math.round(Number(x[0].replace(/[$,()]/g,''))*100)*(x[0].startsWith('(')?-1:1));let a=amounts(l);if(a.length<4&&i+1<lines.length&&!rowStart.test(lines[i+1].trim()))a=amounts(l+' '+lines[i+1]);if(a.length!==4||a[0]-a[1]!==a[2]||(m[3].toUpperCase()!=='CREDIT ADJUSTMENT'&&a[2]<0))throw Error('Invalid transaction '+m[2]);rows.push({invoice:m[2],invoiceDate:m[1],transactionType:m[3].toUpperCase(),originalAmount:a[0]/100,priorPaid:a[1]/100,owed:a[2]/100});}
let totals=[];for(let i=0;i<lines.length;i++){let l=lines[i];if(!/TOTAL\s+DUE/i.test(l))continue;let tail=l.split(/TOTAL\s+DUE/i).pop();let vals=[...tail.matchAll(/\$([\d,]+\.\d{2})/g)];if(!vals.length){let next=lines.slice(i+1,i+5).find(x=>/\$/.test(x));vals=[...(next||'').matchAll(/\$([\d,]+\.\d{2})/g)];}if(vals.length)totals.push(Math.round(Number(vals.at(-1)[1].replace(/,/g,''))*100));}let sum=rows.reduce((n,r)=>n+Math.round(r.owed*100),0);let total=totals.at(-1)/100;if(!rows.length)throw Error('No invoice rows recognized; no records imported');if(new Set(rows.map(r=>r.invoice)).size!==rows.length)throw Error('Duplicate invoice numbers within statement; no records imported');if(!totals.length||totals.at(-1)!==sum)throw Error('Read '+rows.length+' transactions totaling $'+(sum/100).toFixed(2)+'; printed total '+(totals.length?'$'+total.toFixed(2):'not recognized')+'. No records imported.');return {customer,address,account,phone,phone2:(info.match(/\d{3}-\d{3}-\d{4}/g)||[])[1]||'',email,rows,total};}
async function pdfLines(f){
const bytes=new Uint8Array(await f.arrayBuffer()), raw=new TextDecoder('latin1').decode(bytes), objects=new Map();
for(const m of raw.matchAll(/(?:^|[\r\n])\s*(\d+)\s+0\s+obj\b/g)){let start=m.index+m[0].length, end=raw.indexOf('endobj',start);if(end<0)continue;objects.set(+m[1],{start,body:raw.slice(start,end)});}
async function stream(n){let o=objects.get(n);if(!o)throw Error('Missing PDF object');let m=/stream\r?\n/.exec(o.body);if(!m)return '';let start=o.start+m.index+m[0].length;let len=Number(o.body.match(/\/Length\s+(\d+)\b/)?.[1]);if(!len)throw Error('Unsupported PDF stream');let data=bytes.slice(start,start+len);if(/\/FlateDecode/.test(o.body.slice(0,m.index)))data=new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());return new TextDecoder('latin1').decode(data);}
let fonts=new Map();for(let [n,o] of objects){let name=o.body.match(/\/BaseFont\s*\/([^\s/<>]+)/), ref=o.body.match(/\/ToUnicode\s+(\d+)\s+0\s+R/);if(!name||!ref)continue;let cmap=await stream(+ref[1]), map=new Map();for(let block of cmap.matchAll(/beginbfchar([\s\S]*?)endbfchar/g))for(let m of block[1].matchAll(/<([\da-f]+)>\s*<([\da-f]+)>/gi))map.set(parseInt(m[1],16),String.fromCharCode(parseInt(m[2],16)));for(let block of cmap.matchAll(/beginbfrange([\s\S]*?)endbfrange/g))for(let m of block[1].matchAll(/<([\da-f]+)>\s*<([\da-f]+)>\s*<([\da-f]+)>/gi)){let lo=parseInt(m[1],16),hi=parseInt(m[2],16),v=parseInt(m[3],16);for(let k=lo;k<=hi&&k-lo<65536;k++)map.set(k,String.fromCharCode(v+k-lo));}fonts.set(name[1].replace(/-WinCharSetFFFF$/,''),map);}
let out=[];for(let [n,o] of objects){if(!/\/Type\s*\/Page\b/.test(o.body))continue;let refs=o.body.match(/\/Contents\s*(\[[^\]]+\]|\d+\s+0\s+R)/);if(!refs)continue;let groups=[];for(let r of refs[1].matchAll(/(\d+)\s+0\s+R/g)){let content=await stream(+r[1]);for(let block of content.matchAll(/\bBT\b([\s\S]*?)\bET\b/g)){let t=block[1],font=t.match(/\/([^\s]+)\s+[\d.]+\s+Tf/),pos=t.match(/([-\d.]+)\s+([-\d.]+)\s+Tm/),hex=t.match(/<([\da-f]+)>\s*Tj/i);if(!font||!pos||!hex)continue;let map=fonts.get(font[1]);if(!map)throw Error('Unsupported font');let str='';for(let k=0;k<hex[1].length;k+=4){let code=parseInt(hex[1].slice(k,k+4),16);str+=map.get(code)??'�';}let x=+pos[1],y=+pos[2],g=groups.find(g=>Math.abs(g.y-y)<2);if(!g){g={y,items:[]};groups.push(g)}g.items.push({x,str});}}for(let g of groups.sort((a,b)=>b.y-a.y)){let line='',end=0;for(let t of g.items.sort((a,b)=>a.x-b.x)){line+=' '.repeat(Math.max(1,Math.round((t.x-end)/4)))+t.str;end=t.x+t.str.length*4;}out.push(line);}}
if(!out.length||out.some(l=>l.includes('�')))throw Error('Unsupported PDF layout or font; no records imported');return out;}
async function importStatements(){let sid=document.getElementById('importStore').value;if(!store(sid)){alert('Add a store first.');return}let el=document.createElement('input');el.type='file';el.accept='.pdf,.txt';el.multiple=true;el.onchange=async()=>{let result=[];for(let f of el.files){try{let lines=f.name.toLowerCase().endsWith('.txt')?(await f.text()).split(/\r?\n/):await pdfLines(f);let d=parseStatement(lines);let snapshot=JSON.stringify(db);let added=0;let {matched,profile}=matchImport(sid,d);for(let r of d.rows){let existing=db.payments.filter(p=>p.storeId===sid&&p.invoice===r.invoice);if(existing.length){if(existing.some(p=>(!matched.includes(p)&&nameNorm(p.customer)!==nameNorm(d.customer))||Math.abs(p.owed-r.owed)>.005))throw Error('Existing invoice conflict: '+r.invoice);}}for(let p of matched){if(!p.account)p.account=d.account;}for(let r of d.rows){if(db.payments.some(p=>p.storeId===sid&&p.invoice===r.invoice))continue;db.payments.push({...r,id:uid(),storeId:sid,customer:profile?.customer||d.customer,phone:profile?.phone||d.phone,phone2:profile?.phone2||d.phone2||'',email:profile?.email||d.email,account:profile?.account||d.account,address:profile?.address||d.address,mergeKey:profile?.mergeKey,docKey:profile?.docKey,contact:profile?.contact,owner1:profile?.owner1||'',owner2:profile?.owner2||'',owner1Phone:profile?.owner1Phone,owner1OtherPhone:profile?.owner1OtherPhone,owner1Email:profile?.owner1Email,owner1WhatsApp:profile?.owner1WhatsApp,owner1Address:profile?.owner1Address,owner2Phone:profile?.owner2Phone,owner2OtherPhone:profile?.owner2OtherPhone,owner2Email:profile?.owner2Email,owner2WhatsApp:profile?.owner2WhatsApp,owner2Address:profile?.owner2Address,possibleInformation:profile?.possibleInformation,whatsapp:profile?.whatsapp,accountNotes:profile?.accountNotes,workflow:profile?.workflow,date:'',paid:0,method:'',reference:'',status:'Pending',nextCall:'',notes:'Account '+d.account+' | '+d.address+' | Invoice date '+r.invoiceDate+' | Source '+f.name});added++}if(!save()){db=JSON.parse(snapshot);throw Error('Storage full; no records saved')}let accountRow=db.payments.find(p=>p.storeId===sid&&(p.account===d.account||nameNorm(p.customer)===nameNorm(d.customer)));if(accountRow){try{await archiveFiles(accountRow.id,[f])}catch(e){result.push(f.name+': invoices saved, document archive failed: '+e.message)}}result.push(f.name+': '+added+' imported, '+(d.rows.length-added)+' existing. Statement total '+money(d.total));}catch(e){result.push(f.name+': '+e.message)}}alert(result.join('\n'));switchPage('stores',sid)};el.click()}


const workflowSteps=['Send first collection notice','Make first phone call','Send follow-up email','Make follow-up phone call'];
function workDate(n){let d=new Date();while(n>0){d.setDate(d.getDate()+1);if(d.getDay()!==0&&d.getDay()!==6)n--}return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function workRows(){let out=[];for(let st of db.stores)for(let rr of accountGroups(db.payments.filter(p=>p.storeId===st.id)).values()){if(accountBalance(rr)<=0)continue;let p=rr[0],w=rr.find(x=>x.workflow)?.workflow;if(!w?.due)continue;out.push({p,w,rr})}return out.sort((a,b)=>String(a.w.due||'').localeCompare(String(b.w.due||'')))}
function workOpen(id){let p=db.payments.find(x=>x.id===id);if(!p)return;openAccount=id;switchPage('stores',p.storeId)}
function workAction(id){let rr=accountRows(id),p=rr[0];if(!p)return;let w=rr.find(x=>x.workflow)?.workflow||{step:0,due:workDate(0)};modal('Record collection action',[field('result','Result','Completed','select',{options:['Completed','Promise to pay','Disputed / hold','Resume after review','Reschedule']}),field('due','Next action / promised date',w.due||'','date'),field('time','Next action time',w.time||'','time'),field('note','Action notes','','textarea',{wide:true})],o=>{let next={...w,due:o.due||'',time:o.due?o.time:''};if(o.result==='Completed'){next.step=Math.min(3,w.step+1);next.hold=false;next.promise=false}if(o.result==='Promise to pay')next.promise=true;if(o.result==='Disputed / hold')next.hold=true;if(o.result==='Resume after review')next.hold=false;next.history=[...(w.history||[]),{date:workDate(0),result:o.result,note:o.note}];for(let x of rr)x.workflow=next;save();render()})}
function workLabel(w){return w.hold?'Dispute review — collection hold':w.promise?'Verify promised payment':workflowSteps[w.step]||workflowSteps[0]}
function viewCalls(){let rows=workRows();setHeader('My Work Today','Saved account-level tasks. Review contact permissions before contacting customers.');return `<div class="metrics">${metric('Due today / overdue',rows.filter(x=>x.w.due<=workDate(0)).length)}${metric('Upcoming',rows.filter(x=>x.w.due>workDate(0)).length)}</div><div class="card"><table><thead><tr><th>Due</th><th>Customer / Store</th><th>Action</th><th>Balance</th><th></th></tr></thead><tbody>${rows.map(({p,w,rr})=>`<tr><td style="color:${w.due<=workDate(0)?'#b73e3e':'inherit'}">${esc(w.due)}</td><td>${esc(p.customer)}<br>${esc(stName(p.storeId))}</td><td><b>${esc(workLabel(w))}</b></td><td>${money(accountBalance(rr))}</td><td><button class="primary mini" onclick="workOpen('${esc(p.id)}')">Open Account</button> <button class="light mini" onclick="workAction('${esc(p.id)}')">Record Action</button></td></tr>`).join('')||'<tr><td colspan="5">No open accounts.</td></tr>'}</tbody></table></div>`}
function viewUpdates(){setHeader('Software Updates','One-step update preparation — no browser file-writing permission required.');return `<div class="card"><h2>Choose your new update</h2><p>We will download a complete backup and a replacement software file with your current filename.</p><button class="primary" onclick="document.getElementById('updateSource').click()">Choose Update File</button><input hidden type="file" id="updateSource" accept=".html,text/html" onchange="prepareUpdate(this)"><p id="updateStatus" role="status"></p><p>After downloading, close Remitford. In Windows File Explorer, copy the replacement file into the original software folder, keeping the original filename. Reopen the original shortcut. Keep your backup.</p><button class="light" onclick="exportBackup()">Download Backup</button></div>`}
async function prepareUpdate(el){let msg=document.getElementById('updateStatus');try{let f=el.files[0];if(!f)return;let code=await f.text();if(!code.includes('remitford-mini-v1')||!code.includes('function viewUpdates()'))throw Error('Not a compatible Remitford update');if(!save())throw Error('Could not save current records');if(!await exportBackup())throw Error('Backup failed; no replacement downloaded');let name=decodeURIComponent(location.pathname.split('/').pop());dl(name,code,'text/html');msg.textContent='Backup and replacement requested. Check Downloads. If Chrome blocks multiple downloads, allow them and retry. Replace the original file in File Explorer; do not open the downloaded copy directly.'}catch(e){msg.textContent=e.message}finally{el.value=''}}
function installUpdate(){document.getElementById('updateSource').click()}




// Account document storage, separate from financial records.
async function docOp(mode,fn){return window.rfCloudDocument(mode,fn)}
function accountInvoices(rr){
  const map=new Map();
  for(const p of rr){
    if(p.transactionType==='EXTERNAL_PAYMENT')continue;
    const key=String(p.invoice||p.id);
    if(!map.has(key))map.set(key,{invoice:p.invoice||'—',invoiceDate:p.invoiceDate||'',original:0,paid:0,rows:[]});
    const v=map.get(key);v.rows.push(p);
    if(p.transactionType==='CREDIT ADJUSTMENT'||num(p.owed)<0)v.original=num(p.owed);
    else if(v.original>=0)v.original=Math.max(v.original,num(p.owed));
    if(cleared(p.status))v.paid+=num(p.paid);
  }
  return [...map.values()].map(v=>({...v,invoiceDate:rfBillDate(v.rows,'invoiceDate'),dueDate:rfBillDate(v.rows,'dueDate'),settlementReduction:v.rows.reduce((a,r)=>a+(cleared(r.status)?num(r.settlementReduction):0),0),balance:Math.max(0,v.original-v.paid-v.rows.reduce((a,r)=>a+(cleared(r.status)?num(r.settlementReduction):0),0))}));
}
function accountContactEmail(rr){
  const p=rr.find(x=>x.email)||rr[0]||{};
  return p.email||extraContacts(rr).map(c=>c.email).find(Boolean)||'';
}
function emailCustomer(id){return rfDraftMessage(id,'email');}

function printAccountDocument(title,subtitle,rows,footer,storeId){
  const w=window.open('','_blank');if(!w){alert('Please allow popups to create and print this document.');return;}
  const safe=v=>esc(String(v??''));
  const rem='data:image/webp;base64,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';
  const client=store(storeId)||{};const logo=String(client.logo||'');const storeLogo=(logo.startsWith('https://')||logo.startsWith('data:image/webp;base64,'))?'<img alt="Company logo" src="'+safe(logo)+'">':'';const companyName=safe(client.legal||client.name||'Company');
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>${safe(title)}</title><style>
  body{font:14px Arial,sans-serif;color:#20334c;margin:38px;background:#fff}h2{color:#123a70;font-size:24px;margin:26px 0 12px;letter-spacing:.3px}.muted{color:#687a8d}.meta{margin:18px 0 24px;line-height:1.7}.total{font-size:24px;font-weight:bold;text-align:right;margin-top:22px;color:#fff;background:linear-gradient(120deg,#123c76,#2375b5);padding:20px;border-radius:12px}table{width:100%;border-collapse:collapse;margin-top:10px}th{background:#194a85;text-align:left;color:#fff;font-size:11px;text-transform:uppercase}tbody tr:nth-child(even){background:#edf6fc}td,th{padding:9px;border-bottom:1px solid #e1e6ec}td.r,th.r{text-align:right}.footer{margin-top:30px;color:#687a8d;font-size:11px}.docbrand{display:flex;align-items:center;justify-content:space-between;gap:20px;border-bottom:5px solid #36a5c8;padding:20px 22px;margin-bottom:22px;background:linear-gradient(110deg,#eaf4ff,#f5fcff);border-radius:12px}.docbrand h1{color:#133d70;font-size:27px}.docbrand img{max-width:62%;max-height:105px;object-fit:contain;object-position:left center}.docbrand img.storelogo{max-width:28%;max-height:78px;object-position:right center}@media print{body{margin:18mm}}</style></head><body>
  <div class="docbrand">${storeLogo||("<h1>"+companyName+"</h1>")}</div><h2>${safe(title)}</h2><div class="muted">${safe(subtitle)}</div>
  ${rows}<div class="footer">${safe(footer||'Please contact the company listed above with any questions.')}</div>
  <scr${'ipt'}>window.addEventListener('load',()=>window.print())<\/script><style>.rf-overview{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0}.rf-overview .rf-status-bar{margin:0;padding:9px}.rf-overview .rf-important,.rf-offer{background:#142c44;color:white;border-radius:8px;padding:10px}.rf-important small{color:#dce7f3}.rf-owner-grid{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.rf-owner-card{border:1px solid #9aafc4;border-top:4px solid #142c44;border-radius:8px;padding:12px;background:#f5f8fc}.rf-owner-card h2,.rf-owner-card h3{margin:3px 0}.rf-offer{margin:8px 0}@media(max-width:700px){.rf-overview,.rf-owner-grid{grid-template-columns:1fr}}</style></body></html>`;
  w.document.open();w.document.write(html);w.document.close();
}
function createPrintInvoice(id){
 const rr=accountRows(id);if(!rr.length)return;
 const inv=accountInvoices(rr);if(!inv.length)return alert('No invoices found.');
 const choice=prompt('Enter invoice number to print:\n'+inv.map(v=>v.invoice+' — '+money(v.original)).join('\n'),inv.length===1?inv[0].invoice:'');
 if(choice===null)return;const selected=inv.find(v=>String(v.invoice).trim()===choice.trim());
 if(!selected)return alert('Invoice number not found.');
 rfPrintOneBill(selected.rows[0].id);
}
function createPrintStatement(id){
  const rr=accountRows(id);if(!rr.length)return;
  const p=rr[0],invoices=accountInvoices(rr),client=store(p.storeId)||{};
  const total=invoices.reduce((a,x)=>a+x.balance,0);
  const invRows=invoices.map(x=>`<tr><td>${esc(rfInvoiceLabel(x))}</td><td>${esc(x.invoiceDate)}</td><td class="r">${money(x.original)}</td><td class="r">${money(x.paid)}</td><td class="r">${money(x.balance)}</td></tr>`).join('');
  const payments=rr.filter(x=>num(x.paid)!==0).sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
  const paymentRows=payments.map(x=>`<tr><td>${esc(x.date||'—')}</td><td>${esc(x.invoice||'—')}</td><td>${esc(x.method||'—')}</td><td>${esc(x.reference||'—')}</td><td>${esc(x.status||'—')}</td><td class="r">${money(x.paid)}</td></tr>`).join('')||'<tr><td colspan="6">No payment transactions recorded.</td></tr>';
  const rows=`<div class="meta"><b>Customer:</b> ${esc(p.customer)}<br><b>Store / Creditor:</b> ${esc(stName(p.storeId))}<br><b>Account Number:</b> ${esc(p.account||'—')}<br><b>Address:</b> ${esc(p.address||'')}<br><b>Statement Date:</b> ${esc(today())}</div>
  <h2>Invoice Summary</h2><table><thead><tr><th>Original Invoice #</th><th>Invoice Date</th><th class="r">Original Amount</th><th class="r">Payments Applied</th><th class="r">Remaining Balance</th></tr></thead><tbody>${invRows}</tbody></table>
  <h2>Payment History</h2><table><thead><tr><th>Payment Date</th><th>Invoice #</th><th>Method</th><th>Reference</th><th>Status</th><th class="r">Amount</th></tr></thead><tbody>${paymentRows}</tbody></table>
  <div class="total">TOTAL REMAINING BALANCE: ${money(total)}</div>${client.rfPaymentName?`<div class="meta"><h2>How to Pay</h2><b>${esc(client.rfPaymentName)}</b><p>${esc(client.rfPaymentInstructions||'Contact the company for payment details.')}</p>${client.rfPaymentUrl?`<p><a href="${esc(client.rfPaymentUrl)}">Open secure payment page</a></p>`:''}</div>`:''}`;
  printAccountDocument('Complete Account Statement',`Customer: ${p.customer} · Store: ${stName(p.storeId)}`,rows,'Statement shows original invoice amounts, recorded payments and remaining balances. Only payments marked Cleared are applied to the remaining balance.',p.storeId);
}

function accountDocKey(id){let rr=accountRows(id);if(!rr.length)throw Error('Account not found');let key=rr.find(x=>x.docKey)?.docKey||uid();for(let p of rr)if(!p.docKey)p.docKey=key;if(!save())throw Error('Cannot save account');return key}
async function archiveFiles(id,files){let key=accountDocKey(id);for(let f of files){let all=await docOp('readonly',o=>o.getAll());if(all.some(x=>x.key===key&&x.name===f.name&&x.size===f.size&&x.modified===f.lastModified))continue;await docOp('readwrite',o=>o.put({id:uid(),key,name:f.name,size:f.size,modified:f.lastModified,date:new Date().toISOString(),blob:f,notes:''}))}}
function uploadAccountDocs(id){let e=document.createElement('input');e.type='file';e.multiple=true;e.onchange=async()=>{try{await archiveFiles(id,[...e.files]);renderStoreRows()}catch(e){alert(e.message)}};e.click()}
async function showAccountDocs(id){let target=document.getElementById('accountFiles');if(!target)return;try{let keys=new Set(accountRows(id).map(x=>x.docKey).filter(Boolean));let rows=keys.size?(await docOp('readonly',o=>o.getAll())).filter(x=>keys.has(x.key)):[];if(!target.isConnected)return;target.innerHTML=rows.map(x=>`<div class="tools"><b>${esc(x.name)}</b> <span class="muted">${esc(x.date.slice(0,10))} · ${Math.ceil(x.size/1024)} KB · ${esc(x.notes||'')}</span><button class="light mini" onclick="downloadAccountDoc('${esc(x.id)}')">Open / Download</button><button class="light mini" onclick="renameAccountDoc('${esc(x.id)}','${esc(id)}')">Edit</button><button class="light mini" onclick="deleteAccountDoc('${esc(x.id)}','${esc(id)}')">Delete</button></div>`).join('')||'No documents uploaded.'}catch(e){target.textContent='Document storage unavailable: '+e.message}}
async function downloadAccountDoc(id){try{let x=await docOp('readonly',o=>o.get(id));if(!x)throw Error('File missing');let url=URL.createObjectURL(x.blob),a=document.createElement('a');a.href=url;a.download=x.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}catch(e){alert(e.message)}}
async function renameAccountDoc(id,account){try{let x=await docOp('readonly',o=>o.get(id));let n=prompt('File name',x.name);if(!n)return;let notes=prompt('Description',x.notes||'');if(notes===null)return;x.name=n;x.notes=notes;await docOp('readwrite',o=>o.put(x));showAccountDocs(account)}catch(e){alert(e.message)}}
async function deleteAccountDoc(id,account){if(!confirm('Permanently delete this document?'))return;try{await docOp('readwrite',o=>o.delete(id));showAccountDocs(account)}catch(e){alert(e.message)}}
async function exportBackup(){try{let files=await docOp('readonly',o=>o.getAll());let attachments=await Promise.all(files.map(async x=>{let data=await new Promise((res,rej)=>{let r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsDataURL(x.blob)});let {blob,...meta}=x;return {...meta,data}}));dl('Remitford_Backup_'+today()+'.json',JSON.stringify({...db,attachments}));return true}catch(e){alert('Complete backup failed: '+e.message);return false}}
function restoreBackup(){let el=document.createElement('input');el.type='file';el.accept='.json';el.onchange=async()=>{try{let o=JSON.parse(await el.files[0].text());if(!Array.isArray(o.stores)||!Array.isArray(o.payments)||!Array.isArray(o.checks))throw Error('Invalid backup');if(!confirm('Replace current records with backup? Existing document files will be retained.'))return;let attachments=o.attachments||[];delete o.attachments;for(let x of attachments){let {data,...meta}=x;let blob=await (await fetch(data)).blob();await docOp('readwrite',t=>t.put({...meta,blob}))}let old=db;db=sanitize(o);if(!save()){db=old;throw Error('Records not restored')}activeStore='';render()}catch(e){alert('Restore failed: '+e.message)}};el.click()}


function clipboardFiles(data){let files=Array.from(data?.files||[]);if(!files.length)files=Array.from(data?.items||[]).filter(i=>i.kind==='file').map(i=>i.getAsFile()).filter(Boolean);return files.map((f,i)=>f.name==='image.png'||!f.name?new File([f], 'Pasted-'+Date.now()+'-'+i+'.'+(f.type.split('/')[1]||'bin').replace(/[^a-z0-9]/gi,''),{type:f.type}):f);}
async function savePastedDocs(id,files){let status=document.getElementById('pasteDocStatus');if(!files.length){if(status)status.textContent='No file received. For copied Windows files, drag them here or use Upload Documents.';return;}try{await archiveFiles(id,files);if(status)status.textContent=files.length+' file(s) saved.';if(accountRows(openAccount).some(x=>x.id===id))await showAccountDocs(openAccount);}catch(e){if(status)status.textContent='Save failed: '+e.message;else alert(e.message);}}
function pasteAccountDocs(e,id){e.preventDefault();savePastedDocs(id,clipboardFiles(e.clipboardData));}
function dropAccountDocs(e,id){e.preventDefault();savePastedDocs(id,Array.from(e.dataTransfer.files));}
async function readAccountClipboard(id){let status=document.getElementById('pasteDocStatus');try{if(!navigator.clipboard?.read)throw Error('Clipboard access unavailable');let items=await navigator.clipboard.read(),files=[];for(let i of items){let type=i.types.find(t=>t.startsWith('image/')||t==='application/pdf');if(!type)continue;let b=await i.getType(type);files.push(new File([b],'Clipboard-'+uid()+'.'+type.split('/')[1],{type}));}await savePastedDocs(id,files);}catch(e){if(status)status.textContent='Click this box and press Ctrl + V, or drag your file here.';}}

const originalRender=render;render=function(){originalRender();if(openAccount)showAccountDocs(openAccount);if(activeStore&&document.getElementById('storeFiles'))showStoreDocs(activeStore)};

function storeDocKey(id){let s=store(id);if(!s)throw Error('Store not found');if(!s.docKey)s.docKey='store-'+uid();if(!save())throw Error('Cannot save Store');return s.docKey}
async function archiveStoreFiles(id,files){let key=storeDocKey(id);for(let f of files){let all=await docOp('readonly',o=>o.getAll());if(all.some(x=>x.key===key&&x.name===f.name&&x.size===f.size&&x.modified===f.lastModified))continue;await docOp('readwrite',o=>o.put({id:uid(),key,name:f.name,size:f.size,modified:f.lastModified,date:new Date().toISOString(),blob:f,notes:''}))}}
function uploadStoreDocs(id){let e=document.createElement('input');e.type='file';e.multiple=true;e.onchange=async()=>{try{await archiveStoreFiles(id,[...e.files]);showStoreDocs(id)}catch(e){alert(e.message)}};e.click()}
async function showStoreDocs(id){let target=document.getElementById('storeFiles');if(!target)return;try{let key=store(id)?.docKey;let rows=key?(await docOp('readonly',o=>o.getAll())).filter(x=>x.key===key):[];if(!target.isConnected)return;target.innerHTML=rows.map(x=>`<div class="tools"><b>${esc(x.name)}</b> <span class="muted">${esc(x.date.slice(0,10))} · ${Math.ceil(x.size/1024)} KB · ${esc(x.notes||'')}</span><button class="light mini" onclick="downloadAccountDoc('${esc(x.id)}')">Open / Download</button><button class="light mini" onclick="renameStoreDoc('${esc(x.id)}','${esc(id)}')">Edit</button><button class="red mini" onclick="deleteStoreDoc('${esc(x.id)}','${esc(id)}')">Delete</button></div>`).join('')||'No store documents uploaded yet.'}catch(e){target.textContent='Document storage unavailable: '+e.message}}
async function renameStoreDoc(id,storeId){try{let x=await docOp('readonly',o=>o.get(id));let n=prompt('File name',x.name);if(!n)return;let notes=prompt('Description',x.notes||'');if(notes===null)return;x.name=n;x.notes=notes;await docOp('readwrite',o=>o.put(x));showStoreDocs(storeId)}catch(e){alert(e.message)}}
async function deleteStoreDoc(id,storeId){if(!confirm('Permanently delete this Store document?'))return;try{await docOp('readwrite',o=>o.delete(id));showStoreDocs(storeId)}catch(e){alert(e.message)}}
async function savePastedStoreDocs(id,files){let status=document.getElementById('storePasteDocStatus');if(!files.length){if(status)status.textContent='No file received. Drag files here or use Upload Store Documents.';return}try{await archiveStoreFiles(id,files);if(status)status.textContent=files.length+' file(s) saved.';showStoreDocs(id)}catch(e){if(status)status.textContent='Save failed: '+e.message;else alert(e.message)}}
function pasteStoreDocs(e,id){e.preventDefault();savePastedStoreDocs(id,clipboardFiles(e.clipboardData))}
function dropStoreDocs(e,id){e.preventDefault();savePastedStoreDocs(id,Array.from(e.dataTransfer.files))}
async function readStoreClipboard(id){let status=document.getElementById('storePasteDocStatus');try{if(!navigator.clipboard?.read)throw Error('Clipboard access unavailable');let items=await navigator.clipboard.read(),files=[];for(let i of items){let type=i.types.find(t=>t.startsWith('image/')||t==='application/pdf');if(!type)continue;let b=await i.getType(type);files.push(new File([b],'Clipboard-'+uid()+'.'+type.split('/')[1],{type}))}await savePastedStoreDocs(id,files)}catch(e){if(status)status.textContent='Click this box and press Ctrl + V, or drag your file here.'}}


function smartMeta(rr){return rr.find(x=>x.smart)?.smart||{notes:[],flag:'Normal',plans:[]}}
function smartChange(id,fn){let rr=accountRows(id);if(!rr.length)return false;let m=JSON.parse(JSON.stringify(smartMeta(rr))),old=rr.map(x=>x.smart);fn(m);rr.forEach(x=>x.smart=m);if(!save()){rr.forEach((x,i)=>x.smart=old[i]);return false}render();return true}
function smartNote(id){modal('Quick dated note',[field('note','Note','','textarea',{wide:true,required:true})],o=>smartChange(id,m=>(m.notes??=[]).push({date:new Date().toISOString(),note:o.note})))}
function rfDebtStatus(rr){let m=smartMeta(rr),w=rr.find(x=>x.workflow)?.workflow||{};if(accountBalance(rr)<=0)return 'Paid in Full';if(m.flag==='Disputed'||['Open','Investigating'].includes(trialMeta(rr).dispute?.status))return 'Disputed';if(m.debtStatus==='Uncollectible')return 'Uncollectible';if((m.plans||[]).some(x=>!x.done))return 'Payment Plan';if(w.promise)return 'Payment Promised';return rr.some(x=>x.dueDate&&x.dueDate<today())?'Overdue':'Open Balance';}
function rfStatusHeader(id,rr){let m=smartMeta(rr);return `<div class="rf-status-bar"><div><small>Customer status</small><b>${esc(m.customerStatus||'Unknown')}</b></div><div><small>Debt status</small><b>${esc(rfDebtStatus(rr))}</b></div><div><small>Account flag</small><b>${esc(m.flag||'Normal')}</b></div><button class="light mini" onclick="smartFlag('${esc(id)}')">Edit Status &amp; Flag</button></div>`;}
function smartFlag(id){let m=smartMeta(accountRows(id));modal('Customer status & account flag',[field('customerStatus','Customer relationship with client',m.customerStatus||'Unknown','select',{options:['Unknown','Active Customer','Inactive Customer','Closed Business']}),field('debtStatus','Debt classification',m.debtStatus||'Automatic','select',{options:['Automatic','Uncollectible']}),field('flag','Account flag',m.flag||'Normal','select',{options:['Normal','Urgent','Disputed','Unresponsive','Investigation','Do Not Contact']})],o=>smartChange(id,m=>{m.customerStatus=o.customerStatus;m.debtStatus=o.debtStatus;m.flag=o.flag}))}
function smartPlan(id){
 const rr=accountRows(id);if(!rr.length)return;const balance=Math.max(0,accountBalance(rr));
 modal('Add New Payment Schedule',[
 field('start','Start Date',workDate(0),'date',{required:true}),
 field('frequency','Frequency','Monthly','select',{options:['Weekly','Every 2 Weeks','Monthly']}),
 field('count','Installments','12','number',{required:true}),
 field('amount','Per Payment',String(Math.ceil(balance/12*100)/100),'number',{required:true}),
 field('total','Total Amount',String(balance),'number',{required:true}),
 field('skip','Skip Saturdays and Holidays','No','select',{options:['No','Skip Saturdays','Skip Saturdays and Sundays']}),
 field('method','Payment Method','Manual / Not connected','select',{options:['Manual / Not connected','ACH (not connected)','Card (not connected)']}),
 field('notes','Arrangement Notes','','textarea',{wide:true})
 ],o=>{
 const count=Math.floor(Number(o.count)),amount=Number(o.amount),total=Number(o.total);
 if(!o.start||!/^\\d{4}-\\d{2}-\\d{2}$/.test(o.start)||!Number.isFinite(count)||count<1||count>120||!Number.isFinite(amount)||amount<=0||!Number.isFinite(total)||total<=0){alert('Enter a valid start date, installment count, payment amount and total.');return false}
 if(total>balance+0.01&&!confirm('The schedule total exceeds the current account balance. Continue?'))return false;
 const advance=(date,index)=>{let d=new Date(date+'T12:00:00');if(o.frequency==='Weekly')d.setDate(d.getDate()+7*index);else if(o.frequency==='Every 2 Weeks')d.setDate(d.getDate()+14*index);else d.setMonth(d.getMonth()+index);if(o.skip!=='No'){while(d.getDay()===6||(o.skip==='Skip Saturdays and Sundays'&&d.getDay()===0))d.setDate(d.getDate()+1)}return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
 const cents=Math.round(total*100),per=Math.round(amount*100);if(per*(count-1)>=cents){alert('The installment amount and count exceed the total.');return false}
 const scheduleId=uid(),created=new Date().toISOString(),entries=Array.from({length:count},(_,i)=>({id:uid(),scheduleId,due:advance(o.start,i),amount:((i===count-1?cents-per*(count-1):per)/100).toFixed(2),done:false,method:o.method,frequency:o.frequency,notes:o.notes,created}));
 return smartChange(id,m=>{m.plans??=[];m.plans.push(...entries);m.notes??=[];m.notes.push({date:created,note:'Payment schedule created: '+count+' '+o.frequency.toLowerCase()+' installments totaling '+money(total)+'. Manual tracking only; no automatic charges. '+(o.notes||'')})})
 });
}

function smartPlanDone(id,pid){smartChange(id,m=>{let p=m.plans.find(x=>x.id===pid);if(p)p.done=!p.done})}
// Keep each attempt on its originating row. A single save moves it to the account history.
function rfPendingContacts(rows,kind){
 return rows.flatMap(p=>(p.rfPendingContacts||[]).filter(a=>!kind||a.kind===kind).map(a=>({p,a})))
  .sort((x,y)=>y.a.date.localeCompare(x.a.date));
}
function rfStartContact(id,kind,phone,message=''){
 if(window.rfReadOnly)return;
 const p=db.payments.find(x=>x.id===id);
 if(!id||!p){alert('No unique customer match. Open the customer directly to track this contact.');return}
 const a={key:crypto.randomUUID(),kind,phone,message,date:new Date().toISOString(),senderVoice:rfVoiceExpected(p.storeId)};
 const prev=p.rfPendingContacts;
 p.rfPendingContacts=[...(prev||[]),a];
 if(!save()){p.rfPendingContacts=prev;alert('Voice opened but the attempt could not be saved. Log it manually after refreshing.');return}
 render();return a.key;
}
function rfFinishContact(id,key,result,note='',changes={},contactKind='',occurredAt=''){
 if(window.rfReadOnly)return false;
 const rr=accountRows(id),hit=key&&rfPendingContacts(rr).find(x=>x.a.key===key);
 if(!rr.length||key&&!hit){alert('This attempt is no longer pending. Check the customer history.');return false}
 const w=rr.find(p=>p.workflow)?.workflow||{},now=new Date().toISOString();
 const occurred=occurredAt?new Date(occurredAt):null;if(occurred&&(!Number.isFinite(occurred.getTime())||occurred.getTime()>Date.now()+60000)){alert('Enter a valid contact time that is not in the future.');return false;}const entry={date:now,loggedAt:now,...(occurred?{occurredAt:occurred.toISOString()}:{}),result,note,kind:contactKind||(/^(Called customer|No answer|Left voicemail|Did not call)$/i.test(result)?'Call':/^Text (sent|not sent)$/i.test(result)?'Text':'Action'),contactSource:'Manual'};
 const old=rr.map(p=>p.workflow),pending=hit?.p?.rfPendingContacts;
 if(hit){
  const {p,a}=hit;
  p.rfPendingContacts=pending.filter(x=>x.key!==key);
  Object.assign(entry,{contactId:key,kind:a.kind,phone:a.phone,openedAt:a.date,senderVoice:a.senderVoice||''});
  entry.note=[a.phone,note].filter(Boolean).join(' · ');
 }
 const next={step:0,...w,...changes,history:[...(w.history||[]),entry]};
 rr.forEach(p=>p.workflow=next);
 if(!save()){
  rr.forEach((p,i)=>p.workflow=old[i]);
  if(hit)hit.p.rfPendingContacts=pending;
  return false;
 }
 render();return true;
}
function rfPendingPanel(rows,home=false){
 if(window.rfReadOnly)return '';
 const list=rfPendingContacts(rows);if(!list.length)return '';
 const items=list.map(({p,a})=>`<div class="tools" style="padding:9px 0;border-top:1px solid #d8e3ee">
 <span style="flex:1"><b>${esc(a.kind)} · ${esc(p.customer)}</b> · ${esc(stName(p.storeId))}<br>
 <small>${esc(a.phone)} · ${esc(new Date(a.date).toLocaleString())}</small></span>
 <button class="light mini" data-contact="${esc(a.key)}" data-account="${esc(p.id)}" onclick="rfReviewContact(this.dataset.account,this.dataset.contact)">Review ${a.kind==='Call'?'call':'text'}</button></div>`).join('');
 return `<details class="card rf-call-processed" style="border-left:4px solid #c17a18" ${home?'':'open'}><summary><b>Calls and texts to log (${list.length})</b></summary><div style="max-height:320px;overflow:auto">${items}</div></details>`;
}
function rfCallOutcomes(){return ['Called customer','Reached customer','No answer','Left voicemail','Busy / try again','Call disconnected','Wrong number / not customer','Number out of service','Asked to call back','Promise to pay','Partial payment promised','Payment plan requested','Customer says already paid','Waiting for check','Needs invoice or statement','Needs to speak to partner','Unable to pay right now','Refused to pay','Disputed / hold','Contact details updated','Reschedule','Did not call','Custom…']}
function rfCallOutcomeValue(value,custom){return value==='Custom…'?String(custom||'').trim().slice(0,160):value}
function rfCallOutcomeChanges(result,due){
 const changes={};if(due)changes.due=due;
 if(['Promise to pay','Partial payment promised','Waiting for check'].includes(result))changes.promise=true;
 if(result==='Disputed / hold')changes.hold=true;
 return changes;
}

function rfReviewContact(id,key,done){
 if(window.rfReadOnly)return;
 const hit=rfPendingContacts(accountRows(id)).find(x=>x.a.key===key);
 if(!hit)return alert('This attempt is no longer pending.');
 const {p,a}=hit,text=a.kind==='Text',d=document.createElement('dialog');
 d.className='rf-mail-dialog rf-call-processed';
 d.innerHTML='<style>#rf-custom-review-label[hidden],#rf-review-follow[hidden]{display:none!important}</style><h2></h2><p></p><label>Outcome<select></select></label><label>Actual contact date and time (optional)<input type="datetime-local" id="rf-review-occurred"></label><button type="button" class="light mini" id="rf-review-suggest">Use window opened time, if accurate</button><label id="rf-custom-review-label" hidden>Custom outcome<input id="rf-custom-review" maxlength="160" placeholder="Type your own result"></label><label><span></span><textarea rows="4"></textarea></label><label id="rf-review-follow">Next follow-up (optional)<input id="rf-review-date" type="date"></label><div class="tools"><button class="primary">Save log</button><button class="light">Later</button></div>';
 d.querySelector('h2').textContent=a.kind+' · '+p.customer;
 d.querySelector('p').textContent=stName(p.storeId)+' · '+a.phone+' · '+new Date(a.date).toLocaleString();
 const select=d.querySelector('select'),note=d.querySelector('textarea');const time=d.querySelector('#rf-review-occurred');const suggested=new Date(a.date);d.querySelector('#rf-review-suggest').onclick=()=>{if(Number.isFinite(suggested.getTime()))time.value=new Date(suggested.getTime()-suggested.getTimezoneOffset()*60000).toISOString().slice(0,16)};
 select.add(new Option('Choose what happened',''));
 for(const v of text?['Text sent','Not sent']:rfCallOutcomes())select.add(new Option(v,v));d.querySelector('#rf-review-follow').hidden=text;
 d.querySelector('span').textContent=text?'Message sent (edit if changed)':'Notes';
 note.value=a.message;select.onchange=()=>{note.disabled=select.value==='Not sent';const show=select.value==='Custom…';d.querySelector('#rf-custom-review-label').hidden=!show;if(show)d.querySelector('#rf-custom-review').focus()};
 const [ok,later]=d.querySelectorAll('.tools button');
 ok.onclick=()=>{
  const result=rfCallOutcomeValue(select.value,d.querySelector('#rf-custom-review').value);if(!result)return alert('Choose or enter an outcome first.');
  if(rfFinishContact(id,key,result,note.disabled?'':note.value,rfCallOutcomeChanges(result,text?'':d.querySelector('#rf-review-date').value),text?'Text':'Call',time.value&& !/did not call|not sent/i.test(result)?time.value:'')){d.close();if(done)done()}
 };
 later.onclick=()=>d.close();d.onclose=()=>d.remove();document.body.append(d);d.showModal();
}
function rfCallChoice(rr){
 const calls=rfPendingContacts(rr,'Call');
 if(!calls.length)return '';
 const sole=calls.length===1&&Date.now()-Date.parse(calls[0].a.date)<3600000;
 return '<label>Call to log<select id="rf-call-link">'+(sole?'':'<option value="">Choose a call</option>')+
 calls.map(({a})=>'<option value="'+esc(a.key)+'">'+esc(a.phone+' · '+new Date(a.date).toLocaleString())+'</option>').join('')+
 '<option value="manual">Separate call</option></select></label>';
}

function smartTimeline(rr){let m=smartMeta(rr),w=rr.find(x=>x.workflow)?.workflow||{};return [...(m.notes||[]).map(x=>({...x,type:x.type||'Note'})),...(w.history||[]).map(x=>({...x,type:x.result})),...rr.filter(x=>num(x.paid)>0).map(x=>({date:x.date,type:'Payment '+x.status,note:money(x.paid)})),...rr.filter(x=>x.notes).map(x=>({date:x.date||x.invoiceDate,type:'Record note',note:x.notes}))].sort((a,b)=>String(b.date).localeCompare(String(a.date)))}
function smartPanel(id,rr){let m=smartMeta(rr),w=rr.find(x=>x.workflow)?.workflow||{},late=w.promise&&w.due<workDate(0)&&accountBalance(rr)>0;return `<div class="tools"><button class="light mini" onclick="smartNote('${esc(id)}')">+ Quick Note</button>${late?'<span class="pill bad">Promise overdue — verify payment</span>':''}</div><details class="card document-fold"><summary><b>Activity Timeline</b></summary><div class="document-fold-body">${smartTimeline(rr).map(x=>`<p><b>${esc(String(x.date||'').slice(0,10))} · ${esc(x.type)}</b><br>${esc(x.note)}</p>`).join('')||'No activity yet.'}</div></details><details class="card document-fold"><summary><b>Payment Arrangements</b></summary><div class="document-fold-body"><p>Account balance: ${money(accountBalance(rr))} · Scheduled unpaid: ${money((m.plans||[]).filter(x=>!x.done).reduce((a,x)=>a+num(x.amount),0))}</p><button class="light mini" onclick="smartPlan('${esc(id)}')">+ Add Payment Schedule</button>${(m.plans||[]).map(x=>`<p>${esc(x.due)} · ${money(x.amount)} · ${x.done?'Completed':x.due<workDate(0)?'Overdue':'Scheduled'} <button class="light mini" onclick="smartPlanDone('${esc(id)}','${esc(x.id)}')">${x.done?'Reopen':'Mark completed'}</button></p>`).join('')}<small>Payment schedules are reminders only. No card or bank charges run automatically. Marking an installment completed does not record a payment. Holidays are not automatically calculated.</small></div></details>`}
function smartEmail(id){return rfDraftMessage(id,'email');}

function smartSearch(q){let el=document.getElementById('smartResults');if(!q.trim()){el.innerHTML='';return}let matches=[];for(let s of db.stores)for(let rr of accountGroups(db.payments.filter(x=>x.storeId===s.id)).values())if(rr.some(p=>[p.customer,p.account,p.contact,p.owner1,p.owner2,p.phone,p.phone2,p.email,p.owner1Phone,p.owner2Phone,p.owner1Email,p.owner2Email,p.invoice,p.owner1OtherPhone,p.owner2OtherPhone].some(v=>String(v||'').toLowerCase().includes(q.toLowerCase()))))matches.push(rr[0]);el.innerHTML=matches.slice(0,40).map(p=>`<button class="light mini" onclick="workOpen('${esc(p.id)}');document.getElementById('smartQuery').value='';smartSearch('')">${esc(p.customer)} · ${esc(stName(p.storeId))}</button>`).join(' ')||'No matching accounts';}
function smartIssues(){let issues=[];for(let s of db.stores){for(let rr of accountGroups(db.payments.filter(x=>x.storeId===s.id)).values()){let seen=new Set();for(let p of rr){let k=JSON.stringify([p.invoice,p.date,p.paid,p.owed,p.reference,p.status]);if(seen.has(k)&&p.invoice)issues.push(p.customer+': possible duplicate transaction '+p.invoice);seen.add(k);if(num(p.paid)<0||!Number.isFinite(Number(p.owed)))issues.push(p.customer+': review amount '+p.invoice)}if(accountBalance(rr)<0)issues.push(rr[0].customer+': negative account balance')}let b=balances(s.id);if(num(s.commission)<0||num(s.commission)>100)issues.push(s.name+': invalid commission rate');if(b.clientDue<0||b.commissionDue<0)issues.push(s.name+': review excess payouts')}return issues}
function smartHealth(){let a=smartIssues();return `<details class="card document-fold"><summary><b>Data checks (${a.length} possible issues)</b></summary><div class="document-fold-body">${a.map(x=>`<p>${esc(x)}</p>`).join('')||'No issues detected by these checks.'}<small>Review flags manually; no records are changed.</small></div></details>`}
async function smartBackup(){return;}
function smartBackupDownload(){alert('Use Export backup to download a copy of your online records.');}
function trialAccounts(){return db.stores.flatMap(s=>[...accountGroups(db.payments.filter(p=>p.storeId===s.id)).values()].map(rr=>({p:rr[0],rr,s})))}
function trialFold(title,body){return `<details class="card document-fold"><summary><b>${esc(title)}</b></summary><div class="document-fold-body">${body}</div></details>`}
function trialButton(label,action){return `<button class="light mini" onclick="${action}">${esc(label)}</button>`}
function trialId(id){return esc(id)}
function trialMeta(rr){return smartMeta(rr).trial||{}}
function trialChange(id,fn){return smartChange(id,m=>{m.trial??={};fn(m.trial)})}
function trialCase(id,type){let rr=accountRows(id),m=trialMeta(rr),v=m[type]||{},settle=type==='settlement';let owners=['Primary Owner 1','Primary Owner 2','Contact Person','Other'];let fields=[field('status','Status',v.status||'Open','select',{options:settle?['Open','Offered','Approved','Rejected','Completed']:['Open','Investigating','Resolved','Closed']}),field('amount',settle?'Amount offered to settle':'Amount',v.amount||0,'number',{step:true}),field('date','Review date',v.date||workDate(1),'date')];if(settle)fields.push(field('role','Spoke with',v.role||'Primary Owner 1','select',{options:owners}),field('person','Name of person',v.person||''),field('conversationDate','Conversation date',v.conversationDate||workDate(0),'date'),field('statement','What they said / offer terms',v.statement||'','textarea',{wide:true}));fields.push(field('note',settle?'My notes / client authorization':'Details / evidence / client authorization',v.note||'','textarea',{wide:true}));modal(settle?'Settlement offer & conversation':'Dispute record',fields,o=>{if(num(o.amount)<0){alert('Amount cannot be negative.');return false}return trialChange(id,t=>{t[type]={...v,...o,updated:today()};(t.history??=[]).push({date:today(),type,note:o.status+': '+(settle?[o.role,o.person,o.conversationDate,money(o.amount),o.statement,o.note].filter(Boolean).join(' · '):o.note)})})});if(settle){let role=document.getElementById('f_role'),person=document.getElementById('f_person');let fill=()=>{let k={'Primary Owner 1':'owner1','Primary Owner 2':'owner2','Contact Person':'contact'}[role.value];person.value=k?(rr.find(x=>x[k])?.[k]||''):''};role.onchange=fill;if(!v.person)fill()}}
function trialInvestigate(id){let m=trialMeta(accountRows(id));modal('Investigation — unverified',[field('source','Source',m.source||''),field('findings','Possible information',m.findings||'','textarea',{wide:true}),field('review','Review date',m.review||workDate(1),'date')],o=>trialChange(id,t=>Object.assign(t,o)))}
function trialLetter(id){let rr=accountRows(id),p=rr[0];if(!p)return;modal('Prepare collection letter',[field('body','Review letter',`Dear ${p.customer},\n\nWe are contacting you regarding the outstanding balance of ${money(accountBalance(rr))} referred by ${stName(p.storeId)}. Please contact Remitford to discuss the account or notify us of any discrepancies.\n\nRemitford LLC\n929-627-3221\nleo@remitford.com`,'textarea',{wide:true})],o=>printAccountDocument('Collection correspondence',p.customer,`<p style="white-space:pre-wrap">${esc(o.body)}</p>`,'Review required notices and contact restrictions before sending.',p.storeId))}
function trialReturn(id){let rr=accountRows(id);let eligible=rr.filter(p=>cleared(p.status)&&num(p.paid)>0);if(!eligible.length){alert('No cleared payments available.');return}modal('Record full returned payment / refund',[field('id','Payment',eligible[0].id,'select',{options:eligible.map(p=>[p.id,`${p.date} · ${p.invoice} · ${money(p.paid)}`])}),field('note','Reason / bank reference','','textarea',{wide:true,required:true})],o=>{let p=eligible.find(x=>x.id===o.id);if(!p||!cleared(p.status))return false;if(!confirm('Mark this full payment Returned? Client and commission balances will be recalculated.'))return false;let old={...p};p.status='Returned';p.notes=(p.notes||'')+'\n'+today()+' Return/refund: '+o.note;if(!save()){Object.assign(p,old);return false}render();return true})}
const trialSmartPanel=smartPanel;smartPanel=function(id,rr){let t=trialMeta(rr),i=trialId(id);return trialSmartPanel(id,rr)+`<div class="tools">${trialButton(t.favorite?'★ Unpin':'☆ Favorite',`trialChange('${i}',t=>t.favorite=!t.favorite)`)}${trialButton('Prepare Letter',`trialLetter('${i}')`)}</div>`+trialFold('Investigation & follow-up',`<p>${esc(t.source||'No source recorded')} · ${esc(t.review||'No review date')}</p><p style="white-space:pre-wrap">${esc(t.findings||'')}</p>${trialButton('Edit investigation',`trialInvestigate('${i}')`)}`)+trialFold('Settlements & disputes',['settlement','dispute'].map(k=>`<p><b>${k}</b> · ${esc(t[k]?.status||'Not recorded')} · ${money(t[k]?.amount||0)}<br>${k==='settlement'?`<br>${esc([t[k]?.role,t[k]?.person,t[k]?.conversationDate].filter(Boolean).join(' · '))}<br>${esc(t[k]?.statement||'')}<br>My notes: `:''}${esc(t[k]?.note||'')}</p>${trialButton('Manage '+k,`trialCase('${i}','${k}')`)}`).join('')+`<p class="small muted">Records only; settlement approval does not change invoices. Review dispute holds before contact.</p>`)+trialFold('Payment returns & refunds',trialButton('Record full return / refund',`trialReturn('${i}')`))+trialFold('Collection case history',(t.history||[]).map(h=>`<p>${esc(h.date)} · ${esc(h.type)} · ${esc(h.note)}</p>`).join('')||'No case history')};
const trialOpen=openCustomer;openCustomer=function(id){if(id){try{let a=JSON.parse(window.rfTransientStorage.getItem(KEY+'-recent')||'[]');window.rfTransientStorage.setItem(KEY+'-recent',JSON.stringify([id,...a.filter(x=>x!==id)].slice(0,12)))}catch(e){}}return trialOpen(id)};
const trialWorkOpen=workOpen;workOpen=function(id){if(db.payments.some(p=>p.id===id)){try{let a=JSON.parse(window.rfTransientStorage.getItem(KEY+'-recent')||'[]');window.rfTransientStorage.setItem(KEY+'-recent',JSON.stringify([id,...a.filter(x=>x!==id)].slice(0,12)))}catch(e){}}return trialWorkOpen(id)};
function trialRecent(){try{return JSON.parse(window.rfTransientStorage.getItem(KEY+'-recent')||'[]')}catch(e){return []}}
function trialLinks(ids){return ids.map(id=>{let p=db.payments.find(x=>x.id===id);return p?trialButton(p.customer+' · '+stName(p.storeId),`workOpen('${trialId(id)}')`):''}).join(' ')||'None yet'}
function trialDuplicates(){let a=trialAccounts(),out=[];for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){let x=a[i],y=a[j];if(x.s.id===y.s.id)continue;let phone=p=>String(p.phone||'').replace(/\D/g,'');if((nameNorm(x.p.customer)&&nameNorm(x.p.customer)===nameNorm(y.p.customer))||(phone(x.p).length>=7&&phone(x.p)===phone(y.p)))out.push(`${x.p.customer} (${x.s.name}) / ${y.p.customer} (${y.s.name})`)}return out}
function trialReport(sid){let s=store(sid),b=balances(sid);if(!s)return;printAccountDocument('Client collection report',s.name,`<p>As of ${today()}</p><table>${Object.entries(b).map(([k,v])=>`<tr><td>${esc(k)}</td><td>${money(v)}</td></tr>`).join('')}</table><table><tr><th>Customer</th><th>Outstanding</th></tr>${trialAccounts().filter(x=>x.s.id===sid).map(x=>`<tr><td>${esc(x.p.customer)}</td><td>${money(accountBalance(x.rr))}</td></tr>`).join('')}</table>`,'Internal records; verify against bank statements.',sid)}
function trialClose(sid){let s=store(sid),b=balances(sid);if(!s)return;modal('Monthly reconciliation record',[field('month','Month',today().slice(0,7)),field('bank','Verified funds still held for this client and commission',0,'number'),field('note','Bank statement / reconciliation notes','','textarea',{wide:true})],o=>{let old=s.trialClosing;s.trialClosing=[...(old||[]),{...o,date:today(),expected:b.clientDue+b.commissionDue,difference:num(o.bank)-b.clientDue-b.commissionDue}];if(!save()){s.trialClosing=old;return false}render()})}
function trialFinance(){return trialFold('Client earnings, money protection & monthly reconciliation',db.stores.map(s=>{let b=balances(s.id),i=trialId(s.id);return `<div style="border-bottom:1px solid #e1e6ec;padding:10px 0"><b>${esc(s.name)}</b><p>Collected ${money(b.collected)} · Commission earned ${money(b.commission)} · Client due ${money(b.clientDue)} · Commission due ${money(b.commissionDue)}</p><p>Expected funds remaining ${money(b.clientDue+b.commissionDue)} · ${b.clientDue<0||b.commissionDue<0?'Review excess payouts':'Verify against bank'}</p>${trialButton('Client report',`trialReport('${i}')`)} ${trialButton('Reconcile',`trialClose('${i}')`)} ${(s.trialClosing||[]).slice(-3).map(c=>`<p>${esc(c.month)} · Difference ${money(c.difference)} · ${esc(c.note)}</p>`).join('')}</div>`}).join('')+'<small>Commission is gross revenue, not net profit. No bank connection.</small>')}
function trialBulk(){let a=workRows().filter(x=>!x.w.hold&&!x.w.promise&&smartMeta(x.rr).flag!=='Disputed'&&!['Open','Investigating'].includes(trialMeta(x.rr).dispute?.status));if(!a.length){alert('No eligible accounts');return}modal('Bulk follow-up scheduling',[field('due','Next follow-up date',workDate(1),'date'),field('note','Internal note','','textarea',{wide:true}),field('ids','Account IDs to schedule (comma separated)',a.map(x=>x.p.id).join(','),'textarea',{wide:true})],o=>{let ids=new Set(o.ids.split(',').map(x=>x.trim())),selected=a.filter(x=>ids.has(x.p.id));if(!selected.length||!confirm('Schedule '+selected.length+' accounts? No messages will be sent.'))return false;let old=[];selected.forEach(x=>x.rr.forEach(p=>{old.push([p,p.workflow]);p.workflow={...x.w,due:o.due,history:[...(x.w.history||[]),{date:today(),result:'Bulk reschedule',note:o.note}]}}));if(!save()){old.forEach(([p,w])=>p.workflow=w);return false}render()})}
const trialCalls=viewCalls;viewCalls=function(){return trialCalls()+trialFold('Bulk follow-up scheduling',trialButton('Schedule multiple accounts','trialBulk()'))};
const trialDash=viewDashboard;viewDashboard=function(){return trialDash()};
function trialCustomerTools(){let a=trialAccounts(),recent=trialRecent(),dup=trialDuplicates();return trialFold('Favorites & recently viewed',`<p><b>Favorites</b> ${trialLinks(a.filter(x=>trialMeta(x.rr).favorite).map(x=>x.p.id))}</p><p><b>Continue working</b> ${trialLinks(recent.slice(0,1))}</p><p><b>Recent</b> ${trialLinks(recent)}</p>`)+trialFold('Cross-store duplicate review',dup.map(x=>`<p>${esc(x)}</p>`).join('')||'No matching names or phones across stores')}
function trialPerformance(){let a=trialAccounts(),t=totals(),owed=db.stores.reduce((n,s)=>n+owedForStore(s.id),0);return trialFold('Collection performance',`<p>Cleared collections: ${money(t.collected)} · Outstanding: ${money(owed)} · Recovery share of current recorded balances: ${t.collected+owed?Math.round(100*t.collected/(t.collected+owed)):0}%</p><p>Accounts: ${a.length} · Open settlements: ${a.filter(x=>['Open','Offered','Approved'].includes(trialMeta(x.rr).settlement?.status)).length} · Open disputes: ${a.filter(x=>['Open','Investigating'].includes(trialMeta(x.rr).dispute?.status)).length}</p>`)}
const tidySettings=viewSettings;viewSettings=function(){return tidySettings()+smartHealth()};
const trialChecks=viewChecks;viewChecks=function(){return trialChecks()+trialFinance()+trialPerformance()};
const trialStores=viewStores;viewStores=function(){let html=trialStores();if(!activeStore)html+=trialCustomerTools();if(activeStore&&store(activeStore))html+=trialFold('Client contracts & reports',`<p>Use existing Store Documents to upload signed agreements and authorizations. Label each file with its contract type.</p>${trialButton('Upload contract',`uploadStoreDocs('${trialId(activeStore)}')`)} ${trialButton('Prepare current client report',`trialReport('${trialId(activeStore)}')`)}`);return html};
render();
;

(()=>{const groups=[['Activity',['Activity Timeline','Collection case history','Account Notes']],['Owners',['Primary Owner 1','Primary Owner 2','Additional Owners & Contacts']],['Payment plans',['Payment Arrangements']],['Investigation',['Investigation & follow-up','Possible Information (Unverified)']],['Cases',['Settlements & disputes']],['Returns',['Payment returns & refunds']],['Documents',['Account Documents']]];function setup(){document.querySelectorAll('.account-tab-area:not([data-tabs])').forEach(area=>{area.dataset.tabs='1';const folds=[...area.querySelectorAll('details')].filter(d=>!d.parentElement.closest('details'));const actions=document.createElement('div');actions.className='account-tab-actions';[...area.querySelectorAll('.tools')].filter(d=>!d.closest('details')).forEach(d=>actions.append(d));const bar=document.createElement('div');bar.className='account-tab-bar';bar.setAttribute('role','tablist');const content=document.createElement('div');content.className='account-tab-content';area.append(actions,bar,content);const used=new Set();const panels=[];function add(label,items){if(!items.length)return;const panel=document.createElement('div');panel.hidden=true;items.forEach(d=>{used.add(d);d.open=true;const heading=document.createElement('h4');heading.textContent=d.querySelector('summary')?.textContent.trim()||label;panel.append(heading,d)});content.append(panel);const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('role','tab');b.setAttribute('aria-selected','false');b.onclick=()=>{const was=!panel.hidden;panels.forEach(([p,t])=>{p.hidden=true;t.setAttribute('aria-selected','false')});if(!was){panel.hidden=false;b.setAttribute('aria-selected','true')}};bar.append(b);panels.push([panel,b])}groups.forEach(([label,names])=>add(label,folds.filter(d=>names.some(n=>d.querySelector('summary')?.textContent.trim().startsWith(n)))));add('Other',folds.filter(d=>!used.has(d)));});}new MutationObserver(setup).observe(document.body,{childList:true,subtree:true});setup()})();
;

function majorHold(rr){let m=smartMeta(rr),t=trialMeta(rr);return !!(rr.some(p=>p.workflow?.hold)||['Disputed','Do Not Contact'].includes(m.flag)||m.debtStatus==='Uncollectible'||['Open','Investigating'].includes(t.dispute?.status)||m.compliance?.hold)}
function majorCompliance(id){let rr=accountRows(id),c=smartMeta(rr).compliance||{};modal('Contact restrictions & compliance',[field('hold','Contact hold',c.hold?'Yes':'No','select',{options:['No','Yes']}),field('channel','Permitted contact channel',c.channel||'Review required','select',{options:['Review required','Phone','Email','Mail','No contact']}),field('notice','Notice sent date',c.notice||'','date'),field('review','Review deadline',c.review||'','date'),field('note','Restrictions / evidence',c.note||'','textarea',{wide:true})],o=>smartChange(id,m=>m.compliance={...o,hold:o.hold==='Yes'||o.channel==='No contact'}))}
function majorQueue(){let a=workRows().map(x=>({...x,hold:majorHold(x.rr),amount:accountBalance(x.rr)})).sort((a,b)=>Number(a.hold)-Number(b.hold)||String(a.w.due).localeCompare(String(b.w.due))||b.amount-a.amount);return `<div class="card"><h2>Collection priority queue</h2><p class="muted">Review restrictions before contacting. No automatic messages.</p><div class="tablewrap"><table><tr><th>Customer</th><th>Balance</th><th>Next action</th><th></th></tr>${a.map(x=>`<tr><td>${esc(x.p.customer)} · ${esc(stName(x.p.storeId))}</td><td>${money(x.amount)}</td><td>${x.hold?'HOLD — review':x.w.due<=today()?'Follow-up due':'Scheduled '+esc(x.w.due)}</td><td><button class="light mini" onclick="workOpen('${esc(x.p.id)}')">Open</button></td></tr>`).join('')}</table></div></div>`}
function majorLedger(){let rows=[...db.payments.filter(p=>num(p.paid)>0).map(p=>({date:p.date,client:stName(p.storeId),type:'Customer payment',ref:p.reference||p.invoice,amount:num(p.paid),status:p.status})),...db.checks.map(c=>({date:c.date,client:stName(c.storeId),type:c.type,ref:c.reference||c.checkNumber,amount:-num(c.amount),status:c.status}))].sort((a,b)=>String(b.date).localeCompare(String(a.date)));return rows}
function majorFinance(){let rows=majorLedger();return trialFold('Trust ledger & bank matching',`<p>Recorded cleared net cash: ${money(rows.filter(r=>cleared(r.status)).reduce((n,r)=>n+r.amount,0))}. Verify against actual bank balance.</p><div class="tools"><button class="light" onclick="majorBank()">Match bank CSV</button><button class="light" onclick="majorExport()">Export ledger</button></div><div class="tablewrap"><table><tr><th>Date</th><th>Client</th><th>Type</th><th>Reference</th><th>Amount</th><th>Status</th></tr>${rows.map(r=>`<tr>${[r.date,r.client,r.type,r.ref,money(r.amount),r.status].map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</table></div>`)}
function majorExport(){let q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';dl('Remitford_Ledger.csv',['Date,Client,Type,Reference,Amount,Status',...majorLedger().map(r=>[r.date,r.client,r.type,r.ref,r.amount,r.status].map(q).join(','))].join('\n'),'text/csv')}
function majorBank(){let f=document.createElement('input');f.type='file';f.accept='.csv';f.onchange=async()=>{try{let rows=csvParse(await f.files[0].text()),h=rows.shift().map(x=>x.toLowerCase().trim()),d=h.findIndex(x=>/^(posting date|date|transaction date)$/.test(x)),a=h.indexOf('amount');if(d<0||a<0)throw Error('CSV requires Date or Posting Date, and Amount columns');let ledger=majorLedger().filter(r=>cleared(r.status)),used=new Set(),out=rows.map(r=>{let amount=Number(r[a].replace(/[$,]/g,'')),date=new Date(r[d]),iso=isNaN(date)?'':date.toLocaleDateString('en-CA');let matches=ledger.map((l,i)=>({l,i})).filter(({l,i})=>!used.has(i)&&Math.abs(l.amount-amount)<.005&&l.date===iso);if(matches.length===1)used.add(matches[0].i);return [r[d],r[a],matches.length===1?'Candidate: '+matches[0].l.client:matches.length?'Ambiguous':'Unmatched']});modal('Bank matching review',[field('report','Candidate matches — no records changed',out.map(r=>r.join(' | ')).join('\n'),'textarea',{wide:true})],()=>true)}catch(e){alert(e.message)}};f.click()}
const majorOldCalls=viewCalls;viewCalls=function(){return majorQueue()+majorOldCalls()};const majorOldChecks=viewChecks;viewChecks=function(){return majorOldChecks()+majorFinance()};const majorOldSmart=smartPanel;smartPanel=function(id,rr){return majorOldSmart(id,rr)+trialFold('Compliance & contact restrictions',`<p>${majorHold(rr)?'Contact hold — review before contacting':'Review contact permissions before sending'}</p><button class="light mini" onclick="majorCompliance('${esc(id)}')">Edit restrictions</button>`)};
render();

;

(function(){
const copy=x=>JSON.parse(JSON.stringify(x));
const oldSave=save;let baseline=copy(db);let journal=[];const journalKey=KEY+'-recovery-v2';try{journal=JSON.parse(window.rfTransientStorage.getItem(journalKey)||'[]');if(!Array.isArray(journal))journal=[]}catch(e){journal=[]}
save=function(){let before=baseline;if(!oldSave())return false;baseline=copy(db);let changes=[];for(let k of ['payments','checks','stores','documents']){let a=new Map((before[k]||[]).map(x=>[x.id,x])),b=new Map((db[k]||[]).map(x=>[x.id,x]));for(let id of new Set([...a.keys(),...b.keys()]))if(JSON.stringify(a.get(id))!==JSON.stringify(b.get(id)))changes.push({kind:k,id,before:a.get(id)||null,after:b.get(id)||null});}if(changes.length){journal.unshift({date:new Date().toISOString(),changes});journal=journal.slice(0,50);try{window.rfTransientStorage.setItem(journalKey,JSON.stringify(journal))}catch(e){alert('Records saved, but recovery history could not be saved. Download a backup.')}}return true};
window.proHistory=function(id){let rr=id?accountRows(id):[],ids=new Set(rr.map(p=>p.id));let entries=journal.flatMap((j,i)=>j.changes.filter(c=>!id||ids.has(c.id)||rr.some(p=>c.before?.storeId===p.storeId&&c.before?.customer===p.customer)).map(c=>({j,i,c})));modal('Change history',[field('history','Recent changes (up to 50 save operations)',entries.map(({j,c})=>`${j.date} | ${c.kind} | ${c.before?.customer||c.after?.customer||c.id} | ${!c.before?'Added':!c.after?'Deleted':'Edited'}`).join('\n')||'No recorded changes yet','textarea',{wide:true})],()=>true)};
window.proRecover=function(){let list=journal.flatMap(j=>j.changes.filter(c=>c.before&&!c.after&&['payments','checks'].includes(c.kind)).map(c=>({...c,date:j.date}))).filter(c=>!db[c.kind].some(x=>x.id===c.id)&&store(c.before.storeId));if(!list.length){alert('No recoverable deleted invoice or payment/check records.');return}let labels=list.map((c,i)=>`${i+1}. ${c.kind} | ${c.before.customer||c.before.number||c.id} | ${c.date}`);modal('Recover deleted record',[field('record','Choose record',labels[0],'select',{options:labels,wide:true})],o=>{let c=list[labels.indexOf(o.record)];if(!c||db[c.kind].some(x=>x.id===c.id))return false;if(!confirm('Restore this financial record? Verify the balance afterwards.'))return false;db[c.kind].push(copy(c.before));if(!save()){db[c.kind].pop();return false}render()})};
window.proAllocate=function(id){let rr=accountRows(id),p=rr[0];if(!p)return;let invoices=accountInvoices(rr).filter(v=>v.balance>0&&v.invoice!=='—').sort((a,b)=>String(a.invoiceDate||'9999').localeCompare(String(b.invoiceDate||'9999')));let limit=Math.min(accountBalance(rr),invoices.reduce((n,v)=>n+v.balance,0));modal('Allocate cleared payment — oldest invoices first',[field('amount','Amount received (maximum '+money(limit)+')',0,'number',{step:true}),field('date','Cleared date',today(),'date'),field('reference','Unique bank / processor reference',''),field('method','Method','ACH','select',{options:['ACH','Check','Credit Card','Cash','Wire','Other']})],o=>{let cents=Math.round(Number(o.amount)*100),ref=String(o.reference||'').trim();if(!Number.isFinite(cents)||cents<=0||cents>Math.round(limit*100)||!ref||!o.date||db.payments.some(x=>x.reference===ref||x.allocationReference===ref)){alert('Check amount, date and unique reference.');return false}let rows=[];for(let v of invoices){let n=Math.min(cents,Math.round(v.balance*100));if(n<=0)continue;rows.push({...copy(v.rows[0]),id:uid(),paid:n/100,owed:v.original,date:o.date,method:o.method,reference:ref+' / '+v.invoice,allocationReference:ref,status:'Cleared',transactionType:'PAYMENT',notes:'Allocated payment'});cents-=n}if(cents||!confirm(rows.map(r=>r.invoice+': '+money(r.paid)).join('\n')+'\nConfirm cleared funds?'))return false;db.payments.push(...rows);if(!save()){db.payments.splice(-rows.length);return false}render()})};
window.proMonth=function(){modal('Monthly client report',[field('month','Month (YYYY-MM)',today().slice(0,7))],o=>{if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(o.month))return false;let q=x=>'"'+String(x??'').replace(/"/g,'""')+'"';let lines=['Client,Month,Cleared collections,Estimated commission,Cleared client payouts,Current outstanding'];for(let s of db.stores){let total=db.payments.filter(p=>p.storeId===s.id&&cleared(p.status)&&String(p.date).startsWith(o.month)).reduce((n,p)=>n+num(p.paid),0),payout=db.checks.filter(c=>c.storeId===s.id&&cleared(c.status)&&c.type==='Client Payout'&&String(c.clearedDate||c.date).startsWith(o.month)).reduce((n,c)=>n+num(c.amount),0);lines.push([s.name,o.month,total.toFixed(2),(total*num(s.commission)/100).toFixed(2),payout.toFixed(2),owedForStore(s.id).toFixed(2)].map(q).join(','))}dl('Remitford_Month_'+o.month+'.csv',lines.join('\n'),'text/csv')})};
const oldPanel=smartPanel;smartPanel=function(id,rr){return `<div class="tools"><button class="light mini" onclick="proAllocate('${esc(id)}')">Allocate payment</button><button class="light mini" onclick="proHistory('${esc(id)}')">Change history</button></div>`+oldPanel(id,rr)};
const oldSettings=viewSettings;viewSettings=function(){return oldSettings()+`<div class="card"><h2>Recovery & change history</h2><p>Local history of up to 50 save operations, starting with this version. Does not restore document files.</p><button class="light" onclick="proRecover()">Recover deleted record</button> <button class="light" onclick="proHistory()">View changes</button></div>`};
const oldChecks=viewChecks;viewChecks=function(){return oldChecks()+`<div class="card"><h2>Monthly client closing report</h2><p>CSV uses recorded cleared dates and current commission rates; verify historical rates and bank totals.</p><button class="light" onclick="proMonth()">Export monthly report</button></div>`};
render();
})();

;
(function(){
const centers=[['command','Collection Command Center'],['clients','Client Management'],['finance','Financial Control'],['communication','Communication Center'],['protection','Intelligence & Protection']];
menu.splice(menu.length-1,0,...centers);
const prior=render;
const btn=(label,fn,id)=>`<button class="light mini" data-ent-action="${fn}" data-ent-id="${esc(String(id??''))}">${esc(label)}</button>`;
const panel=(title,body)=>`<section class="card ent-panel"><h2>${title}</h2>${body}</section>`;
const table=(heads,rows)=>`<div class="tablewrap"><table><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${heads.length}">No records</td></tr>`}</tbody></table></div>`;
const actions={open:(id)=>workOpen(id),edit:(id)=>editStore(id),report:(id)=>trialReport(id),close:(id)=>trialClose(id),email:(id)=>smartEmail(id),letter:(id)=>trialLetter(id),compliance:(id)=>majorCompliance(id),bank:()=>majorBank(),ledger:()=>majorExport(),monthly:()=>window.proMonth(),history:()=>window.proHistory(),recover:()=>window.proRecover(),bulk:()=>trialBulk(),add:()=>editStore(),backup:()=>exportBackup()};
const views={
command:()=>panel('Priority queue',majorQueue()),
clients:()=>panel('Business clients',btn('Add client','add')+table(['Client','Outstanding','Collected','Commission','Actions'],db.stores.map(s=>{let b=balances(s.id);return [esc(s.name),money(owedForStore(s.id)),money(b.collected),money(b.commission),btn('Edit','edit',s.id)+btn('Report','report',s.id)+btn('Reconcile','close',s.id)]}))),
finance:()=>panel('Financial operations',btn('Match bank CSV','bank')+btn('Export ledger','ledger')+btn('Monthly report','monthly')+trialFinance())+panel('Recorded transactions',table(['Date','Client','Type','Reference','Amount','Status'],majorLedger().map(r=>[esc(r.date),esc(r.client),esc(r.type),esc(r.ref),money(r.amount),esc(r.status)]))),
communication:()=>panel('Customer correspondence','<p>Prepare messages for review. Contact holds block message preparation here; verify all other restrictions before sending.</p>'+table(['Customer','Client','Balance','Contact status','Actions'],trialAccounts().map(({p,rr,s})=>[esc(p.customer),esc(s.name),money(accountBalance(rr)),majorHold(rr)?'On hold':'Review required',btn('Account','open',p.id)+btn('Restrictions','compliance',p.id)+(majorHold(rr)?'':btn('Email','email',p.id)+btn('Letter','letter',p.id))]))),
protection:()=>panel('System safeguards',btn('Backup','backup')+btn('Change history','history')+btn('Recover deleted records','recover'))+panel('Data verification',smartIssues().map(x=>`<p>${esc(x)}</p>`).join('')||'No issues detected by current checks.')+panel('Possible duplicate accounts',trialDuplicates().map(x=>`<p>${esc(x)}</p>`).join('')||'No potential cross-client duplicates detected.')+trialPerformance()
};
render=function(){if(!views[page])return prior();navRender();try{let html=views[page]();setHeader(centers.find(x=>x[0]===page)[1],'Remitford Enterprise · Business operations');document.getElementById('app').innerHTML=html}catch(e){document.getElementById('app').textContent='Center could not load: '+e.message;console.error(e)}};
document.addEventListener('click',e=>{let b=e.target.closest('[data-ent-action]');if(!b)return;let f=actions[b.dataset.entAction];if(typeof f==='function')try{f(b.dataset.entId||undefined)}catch(err){alert(err.message)}});
navRender();
})();
;

(function(){
const prior=render;menu.splice(menu.length-1,0,['intelligence','Business Assistant']);
const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
function accounts(){return trialAccounts().map(x=>({...x,b:accountBalance(x.rr),hold:majorHold(x.rr)}))}
function report(kind){let a=accounts(),out=[];if(kind==='daily')out=a.filter(x=>x.b>0).sort((x,y)=>Number(x.hold)-Number(y.hold)||y.b-x.b).map(x=>[x.p.customer,x.s.name,money(x.b),x.hold?'HOLD — review':'Review account and next contact date']);if(kind==='aging')out=a.flatMap(x=>x.rr.filter(p=>p.dueDate&&Date.parse(p.dueDate)<Date.now()-90*86400000).map(p=>[x.p.customer,x.s.name,p.invoice,p.dueDate]));if(kind==='finance')out=db.stores.map(s=>{let b=balances(s.id);return [s.name,money(b.collected),money(b.clientDue),money(b.commissionDue)]});if(kind==='issues')out=smartIssues().map(x=>[x]);if(kind==='matching'){let norm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'');for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){let x=a[i],y=a[j];if(x.s.id!==y.s.id)continue;let n=norm(x.p.customer),m=norm(y.p.customer),p=String(x.p.phone||'').replace(/\D/g,''),q=String(y.p.phone||'').replace(/\D/g,'');if((n&&n===m)||(p.length>=7&&p===q))out.push([x.p.customer,y.p.customer,x.s.name,'Review only — no automatic merge'])}}if(kind==='health'){out=[['Stores',db.stores.length],['Transactions',db.payments.length],['Checks',db.checks.length],['Duplicate record IDs',db.payments.length-new Set(db.payments.map(p=>p.id)).size],['Orphan transactions',db.payments.filter(p=>!store(p.storeId)).length]];try{JSON.parse(window.rfTransientStorage.getItem(KEY)||'{}');out.push(['Saved data JSON','Readable'])}catch(e){out.push(['Saved data JSON','Invalid'])}}let heads={daily:['Customer','Client','Balance','Action'],aging:['Customer','Client','Invoice','Due date'],finance:['Client','Collected','Client due','Commission due'],issues:['Issue'],matching:['Account','Possible match','Client','Action'],health:['Check','Result']}[kind];document.getElementById('plusResults').innerHTML='<div class="tablewrap"><table><thead><tr>'+heads.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+out.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+(out.length?'':'<p>No matching records.</p>');}
render=function(){if(page!=='intelligence')return prior();navRender();setHeader('Business Assistant','Offline business intelligence · read-only analysis');document.getElementById('app').innerHTML='<div class="card"><h2>Remitford Intelligence</h2><p>Choose a report. Calculations use your current local records; this is a rules-based assistant, not connected AI.</p><div class="toolbar">'+[['daily','Daily collection workload'],['aging','Invoices with due dates over 90 days'],['finance','Client money & commissions'],['issues','Financial checks'],['matching','Possible account matches'],['health','Database health']].map(([k,l])=>'<button class="light" data-plus="'+k+'">'+l+'</button>').join('')+'</div></div><div class="card" id="plusResults"></div><div class="card"><h2>Recovery and backup</h2><button class="light" data-plus="backup">Export backup now</button><p>Keep a separate backup before changing versions. Live payments, OCR, QuickBooks and multi-user portals require connected services.</p></div>';report('daily')};document.addEventListener('click',e=>{let b=e.target.closest('[data-plus]');if(!b)return;try{if(b.dataset.plus==='backup')exportBackup();else report(b.dataset.plus)}catch(err){document.getElementById('plusResults').textContent=err.message}});navRender();})();
;
(function(){
const prior=render; menu.splice(menu.length-1,0,['ownercenter','Owner Control Center']);
const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0), table=(h,r)=>`<div class="tablewrap"><table><thead><tr>${h.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${r.map(a=>`<tr>${a.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`, card=(h,b)=>`<section class="card"><h2>${h}</h2>${b}</section>`, button=(k,l)=>`<button class="light" data-ultimate="${k}">${l}</button>`;
function data(){return db.ultimate||{expenses:[],contracts:[],campaigns:[]}}
function change(k,v){let old=db.ultimate;db.ultimate={...data(),[k]:v};if(!save()){db.ultimate=old;return false}render();return true}
function monthRows(m){return db.payments.filter(p=>cleared(p.status)&&String(p.date||'').startsWith(m))}
function owner(){let m=today().slice(0,7),p=monthRows(m),d=data(),b=db.stores.map(s=>({s,...balances(s.id)})),gross=sum(p,x=>num(x.paid)*num(store(x.storeId)?.commission)/100),expenses=sum(d.expenses.filter(x=>x.date.startsWith(m)),x=>num(x.amount));return `<div class="metrics">${metric('Outstanding',money(sum(b,x=>x.owed)))}${metric('Collected this month',money(sum(p,x=>num(x.paid))))}${metric('Estimated monthly commission',money(gross),'Current rates')}${metric('Client funds due',money(sum(b,x=>x.clientDue)))}${metric('Monthly expenses',money(expenses))}${metric('Estimated net earnings',money(gross-expenses),'Before taxes')}</div>`+card('Executive operations',`<div class="toolbar">${button('expense','Record expense')}${button('contract','Record contract renewal')}${button('campaign','Collection strategy')}${button('report','Export executive monthly report')}</div>`)+card('Client performance',table(['Client','Outstanding','Collected (all time)','Estimated commission','Client funds due'],b.map(x=>[x.s.name,money(x.owed),money(x.collected),money(x.commission),money(x.clientDue)])))+card('Expenses',table(['Date','Category','Description','Amount'],d.expenses.map(x=>[x.date,x.category,x.note,money(x.amount)])))+card('Contract renewal monitor',table(['Client','Renewal','Status','Notes'],d.contracts.map(x=>[stName(x.client),x.date,x.date<=today()?'Due / overdue':'Upcoming',x.note])))+card('Client collection strategies',table(['Client','Follow-up interval (days)','Strategy'],d.campaigns.map(x=>[stName(x.client),x.days,x.note])))+card('Unassigned payment references',table(['Client','Customer','Reference','Amount'],db.payments.filter(x=>num(x.paid)>0&&!x.invoice).map(x=>[stName(x.storeId),x.customer,x.reference,money(x.paid)])))+'<p>Reports use current commission rates. Strategies are saved instructions, not unattended campaigns. Unassigned references require manual review.</p>'}
const actions={expense:()=>modal('Business expense',[field('date','Date',today(),'date',{required:true}),field('category','Category','','text',{required:true}),field('note','Description'),field('amount','Amount','','number',{required:true})],o=>{if(!(num(o.amount)>0)||!o.date)return false;return change('expenses',[...data().expenses,{...o,id:uid()}])}),contract:()=>modal('Contract renewal',[field('client','Client',defaultStore(),'select',{options:storesSelect()}),field('date','Renewal date',today(),'date',{required:true}),field('note','Notes','','textarea')],o=>change('contracts',[...data().contracts.filter(x=>x.client!==o.client),o])),campaign:()=>modal('Client collection strategy',[field('client','Client',defaultStore(),'select',{options:storesSelect()}),field('days','Follow-up interval',7,'number'),field('note','Instructions','','textarea')],o=>{if(num(o.days)<1)return false;return change('campaigns',[...data().campaigns.filter(x=>x.client!==o.client),o])}),client:()=>editStore(),payment:()=>editPayment(),backup:()=>exportBackup(),history:()=>window.proHistory(),recover:()=>window.proRecover(),report:()=>{let m=prompt('Report month (YYYY-MM)',today().slice(0,7));if(!m||!/^\d{4}-\d{2}$/.test(m))return;let p=monthRows(m);let rows=[['Client','Collected','Estimated commission','Client payouts','Commission withdrawals'],...db.stores.map(s=>{let v=sum(p.filter(x=>x.storeId===s.id),x=>num(x.paid)),c=db.checks.filter(x=>x.storeId===s.id&&cleared(x.status)&&String(x.date).startsWith(m));return [s.name,v,v*num(s.commission)/100,sum(c.filter(x=>x.type==='Client Payout'),x=>num(x.amount)),sum(c.filter(x=>x.type==='Remitford Commission'),x=>num(x.amount))]})];dl('Remitford_Monthly_'+m+'.csv',rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\n'))},verify:()=>{let f=document.createElement('input');f.type='file';f.accept='.json';f.onchange=async()=>{try{let o=JSON.parse(await f.files[0].text());for(let k of ['stores','payments','checks'])if(!Array.isArray(o[k]))throw Error('Missing '+k);let ids=new Set(o.stores.map(x=>x.id));let orphan=o.payments.filter(x=>!ids.has(x.storeId)).length;alert('Backup readable. Clients: '+o.stores.length+'; records: '+o.payments.length+'; checks: '+o.checks.length+'; orphan records: '+orphan+'. No data restored. This does not verify document attachments.')}catch(e){alert('Backup verification failed: '+e.message)}};f.click()}};
render=function(){if(page!=='ownercenter')return prior();navRender();setHeader('Owner Control Center','Executive overview · local records');try{document.getElementById('app').innerHTML=owner()}catch(e){document.getElementById('app').textContent='Owner center error: '+e.message}};document.addEventListener('click',e=>{let b=e.target.closest('[data-ultimate]');if(b)try{actions[b.dataset.ultimate]()}catch(e){alert(e.message)}});navRender();})();
;

(function(){
const prior=render;menu.splice(menu.length-1,0,['infinity','Business Autopilot']);
const stages=['New accounts','Contact required','Customer contacted','Payment promised','Payment arrangement','Disputed accounts','Successfully collected'];
const sum=(a,f)=>a.reduce((n,x)=>n+num(f(x)),0), table=(h,r)=>`<div class="tablewrap"><table><thead><tr>${h.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${r.map(a=>`<tr>${a.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`, card=(h,b)=>`<section class="card"><h2>${h}</h2>${b}</section>`, btn=(k,l)=>`<button class="light" data-infinity="${k}">${l}</button>`;
let selected='all';function data(){return db.infinity||{cases:[],evidence:[],placements:[]}}function update(k,v){let old=db.infinity;db.infinity={...data(),[k]:v};if(!save()){db.infinity=old;return false}render();return true}
function accounts(){return trialAccounts().map(x=>({...x,b:accountBalance(x.rr),hold:majorHold(x.rr)}))}function key(x){return JSON.stringify([x.s.id,x.p.customer,x.p.account||''])}function stage(x){if(x.b<=0)return stages[6];if(x.hold)return stages[5];return data().cases.find(c=>c.account===key(x))?.stage||stages[1]}
function options(){return accounts().map(x=>({value:key(x),label:x.s.name+' / '+x.p.customer}))}function accountField(){return field('account','Account',options()[0]?.value||'','select',{options:options()})}
function screen(){let a=accounts(),d=data(),open=a.filter(x=>x.b>0),due=calls().filter(x=>x.nextCall<=today());return `<div class="metrics">${metric('Outstanding',money(sum(open,x=>x.b)))}${metric('Open accounts',open.length)}${metric('Contact holds',open.filter(x=>x.hold).length)}${metric('Calls due',due.length)}</div>`+card('Collection takeover',btn('placement','Record client placement')+btn('import','Open import workspace')+table(['Client','Mode','Start','Instructions'],d.placements.map(x=>[stName(x.client),x.mode,x.date,x.note])))+card('Master collection pipeline',`<div class="toolbar">${btn('all','All accounts')}${stages.map((s,i)=>btn('stage'+i,s+' ('+a.filter(x=>stage(x)===s).length+')')).join('')}</div>`+table(['Client','Customer','Stage','Outstanding'],a.filter(x=>selected==='all'||stage(x)===selected).map(x=>[x.s.name,x.p.customer,stage(x),money(x.b)])))+card('Case management',btn('case','Create / update case')+table(['Case','Account','Stage','Assigned to','Deadline','Notes'],d.cases.map(x=>[x.id,x.account,x.stage,x.assigned,x.deadline,x.note])))+card('Investigation evidence',btn('evidence','Record evidence')+table(['Account','Verification','Source','Information'],d.evidence.map(x=>[x.account,x.status,x.source,x.note])))+card('Pipeline report',btn('report','Export pipeline CSV'))+'<p>Local, rules-based planning. No automatic external communications, bank transactions or accounting postings.</p>'}
const actions={all:()=>{selected='all';render()},placement:()=>modal('Collection takeover placement',[field('client','Client',defaultStore(),'select',{options:storesSelect()}),field('mode','Service','Full takeover','select',{options:[{value:'Full takeover',label:'Full takeover'},{value:'Overdue balances',label:'Overdue balances'}]}),field('date','Start date',today(),'date'),field('note','Instructions','','textarea')],o=>update('placements',[...data().placements.filter(x=>x.client!==o.client),o])),case:()=>modal('Case management',[accountField(),field('stage','Stage',stages[1],'select',{options:stages.map(x=>({value:x,label:x}))}),field('assigned','Assigned to'),field('deadline','Deadline',today(),'date'),field('note','Case notes','','textarea')],o=>{if(!o.account)return false;return update('cases',[...data().cases.filter(x=>x.account!==o.account),{...o,id:data().cases.find(x=>x.account===o.account)?.id||uid()}])}),evidence:()=>modal('Investigation evidence',[accountField(),field('status','Verification','Unverified','select',{options:['Unverified','Confirmed'].map(x=>({value:x,label:x}))}),field('source','Source / reference'),field('note','Information','','textarea')],o=>{if(!o.account||!o.note)return false;return update('evidence',[...data().evidence,{...o,date:today()}])}),report:()=>dl('Remitford_Pipeline.csv',[['Client','Customer','Stage','Outstanding'],...accounts().map(x=>[x.s.name,x.p.customer,stage(x),x.b])].map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n')),finance:()=>{page='finance';render()},import:()=>{let m=menu.find(x=>/backup|import/i.test(x[1]));if(m){page=m[0];render()}},backup:()=>exportBackup()};stages.forEach((s,i)=>actions['stage'+i]=()=>{selected=s;render()});
render=function(){if(page!=='infinity')return prior();navRender();setHeader('Business Autopilot','Collection takeover · pipeline · case management');try{document.getElementById('app').innerHTML=screen()}catch(e){document.getElementById('app').textContent='Autopilot error: '+e.message}};document.addEventListener('click',e=>{let b=e.target.closest('[data-infinity]');if(b)try{actions[b.dataset.infinity]()}catch(e){alert(e.message)}});navRender();})();

;

(function(){
const prior=render; menu.splice(menu.length-1,0,['autonomous','Start My Working Day']);
let selected=null;
const queue=()=>workRows().filter(x=>x.w.due<=workDate(0)&&!majorHold(x.rr)).sort((a,b)=>Number(!!b.w.promise)-Number(!!a.w.promise)||String(a.w.due||'').localeCompare(String(b.w.due||''))||accountBalance(b.rr)-accountBalance(a.rr));
const button=(action,label)=>`<button class="light" data-auto-action="${action}">${label}</button>`;
function screen(){return `<section class="card"><h2>Daily collections</h2><p>Use the scheduled actions above to open accounts, edit, complete or delete follow-ups. Only saved actions are listed.</p></section>`}
function outcome(kind){let x=queue().find(x=>x.p.id===selected);if(!x)return;let labels={called:'Called customer',noanswer:'No answer',promise:'Promise to pay',hold:'Disputed / hold'};modal(labels[kind],[field('due','Next review / promised date',workDate(kind==='noanswer'?1:3),'date',{required:true}),field('note','Notes','','textarea')],o=>{if(!o.due||o.due<workDate(0)){alert('Choose today or a future date.');return false}if(kind==='called'||kind==='noanswer'){
 const hits=rfPendingContacts(x.rr,'Call');
 let key=null;
 if(hits.length){
 const choice=prompt('Which call are you logging? Enter 0 for a separate call.\n'+hits.map(({a},i)=>(i+1)+'. '+a.phone+' · '+new Date(a.date).toLocaleString()).join('\n'),hits.length===1?'1':'');
 if(choice===null||!/^\d+$/.test(choice)||Number(choice)>hits.length)return false;
 key=hits[Number(choice)-1]?.a.key;
 }
 return rfFinishContact(x.p.id,key,labels[kind],o.note,{due:o.due,step:kind==='called'?Math.min(3,(x.w.step||0)+1):x.w.step});
 }let old=x.rr.map(p=>p.workflow),w={...x.w,due:o.due,promise:kind==='promise'||(kind!=='hold'&&!!x.w.promise),hold:kind==='hold',step:kind==='called'?Math.min(3,(x.w.step||0)+1):x.w.step,history:[...(x.w.history||[]),{date:workDate(0),result:labels[kind],note:o.note}]};x.rr.forEach(p=>p.workflow=w);if(!save()){x.rr.forEach((p,i)=>p.workflow=old[i]);return false}selected=queue().find(y=>y.p.id!==x.p.id)?.p.id||null;render();return true})}
render=function(){if(page!=='autonomous')return prior();navRender();setHeader('Start My Working Day','Offline collection desk · review and record each outcome');document.getElementById('app').innerHTML=screen()};
document.addEventListener('click',e=>{let b=e.target.closest('[data-auto-action]');if(!b)return;let k=b.dataset.autoAction;try{if(['called','noanswer','promise','hold'].includes(k))return outcome(k);if(k==='next'){let q=queue();selected=q[(q.findIndex(x=>x.p.id===selected)+1)%q.length]?.p.id;return render()}if(k==='open'&&selected)return workOpen(selected);if(k==='notice'&&selected&&queue().some(x=>x.p.id===selected))return smartEmail(selected);if(k==='backup')return exportBackup();if(k==='report')return dl('Remitford_Daily_Queue.csv',[['Client','Customer','Due','Balance','Action'],...queue().map(x=>[stName(x.p.storeId),x.p.customer,x.w.due,accountBalance(x.rr),workLabel(x.w)])].map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n'),'text/csv');if(k==='holds')page='calls';if(k==='finance')page='finance';if(k==='import')page=menu.find(x=>/backup|import/i.test(x[1]))[0];render()}catch(err){alert(err.message)}});navRender();
})();
;

(function(){
const previous=render;
const canonical=[['dashboard','Dashboard'],['autonomous','Daily Collections'],['stores','Clients & Customers'],['payments','Payments'],['checks','Finance & Payouts'],['infinity','Cases & Takeover'],['ownercenter','Business Management'],['settings','Backup & Settings']];
menu.splice(0,menu.length,...canonical);
const app=()=>document.getElementById('app');
const section=(title,html)=>`<details class="card clean-fold"><summary>${title}</summary><div class="clean-content">${html}</div></details>`;
const extract=(id)=>{let old=page;try{page=id;previous();return app().innerHTML}finally{page=old}};
const cleanButtons=()=>{for(let bar of app().querySelectorAll('.toolbar,.tools')){let seen=new Set();for(let b of bar.querySelectorAll('button')){let k=b.textContent.trim()+'|'+(b.getAttribute('onclick')||'')+'|'+JSON.stringify({...b.dataset});if(seen.has(k))b.remove();else seen.add(k)}}};
render=function(){
 if(page==='command'||page==='calls')page='autonomous';
 if(page==='clients')page='stores';
 if(page==='finance')page='checks';
 if(page==='protection'||page==='intelligence')page='settings';
 let current=page,extra='';
 if(current==='autonomous'){extra=section('All scheduled work & bulk follow-ups',trialCalls()+trialFold('Bulk follow-up scheduling',trialButton('Schedule multiple accounts','trialBulk()')));}
 if(current==='stores'&&!activeStore){let h=extract('clients');let t=document.createElement('div');t.innerHTML=h;let add=t.querySelector('[data-ent-action="add"]');if(add)add.remove();extra=section('Client reports & reconciliation',t.innerHTML);}
 if(current==='settings'){let h=extract('intelligence');let t=document.createElement('div');t.innerHTML=h;let bar=t.querySelector('.toolbar');if(bar)for(let b of bar.querySelectorAll('[data-plus]'))if(['daily','finance','issues'].includes(b.dataset.plus))b.remove();let result=t.querySelector('#plusResults');if(result)result.innerHTML='<p>Select a diagnostic report.</p>';for(let b of t.querySelectorAll('[data-plus="backup"]'))b.closest('.card')?.remove();extra=section('Advanced diagnostics & account matching',t.innerHTML)+section('Verify a backup','<button class="light" data-ultimate="verify">Verify backup file</button>');}
 page=current;previous();
 if(current==='dashboard'){let a=app();for(let c of a.querySelectorAll('.card'))if(c.querySelector('h2')?.textContent==="Today's Work")c.innerHTML='<h2>Daily Collections</h2><p>Open your prioritized collection desk to record calls, promises and follow-ups.</p><button class="primary" onclick="switchPage(\'autonomous\')">Start working</button>';}
 if(current==='autonomous'){for(let c of app().querySelectorAll('section.card'))if(c.querySelector('h2')?.textContent==='Upcoming work')c.remove();}
 if(extra)app().insertAdjacentHTML('beforeend',extra);
 cleanButtons();navRender();
};
render();
})();
;

document.addEventListener('keydown',function(e){if(e.key==='Escape'&&document.querySelector('.rf-account-overlay')&&!document.getElementById('modalbg')?.classList.contains('show')){e.preventDefault();openCustomer('');}});
;

function rfKvmDate(k){
 const d=String(k?.follow||'').match(/\b(?:\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2})\b/);
 return d?rfDateInput(d[0]):'';
}
function rfKvmSizes(k){
 return ['small','medium','large'].filter(key=>k?.buckets?.[key]>0);
}
function rfKvmPlan(k){
 return ['Has a plan','No plan'].includes(k?.planStatus)?k.planStatus:'Unknown';
}
function rfKvmFollowList(){
 const a=db.payments.filter(p=>p.transactionType==='BILL'&&p.kvm?.follow&&!/^[—–-]$/.test(p.kvm.follow)).sort((a,b)=>rfKvmDate(a.kvm).localeCompare(rfKvmDate(b.kvm)));
 if(!a.length)return '';
 return '<details class="card"><summary><b>Collector follow-ups · '+a.length+' across all stores</b> · View all dates</summary><div class="tablewrap"><table><thead><tr><th>Follow up</th><th>Customer</th><th>Store</th><th>Plan</th><th></th></tr></thead><tbody>'+a.map(p=>'<tr><td>'+esc(p.kvm.follow)+'</td><td>'+esc(p.customer)+'</td><td>'+esc(stName(p.storeId))+'</td><td>'+rfKvmPlan(p.kvm)+'</td><td><button class="primary mini" data-open="'+esc(p.id)+'" onclick="search=\'\';workOpen(this.dataset.open)">Open account</button></td></tr>').join('')+'</tbody></table></div></details>';
}
function rfKvmFilters(rows){
 const a=rows.filter(p=>p.transactionType==='BILL'&&p.kvm);
 const option=(key,label,count)=>'<option value="'+key+'">'+label+' ('+count+')</option>';
 return '<div class="toolbar" id="kvmFilters"><label>Collector size <select id="kvmSize" onchange="renderStoreRows()"><option value="">All sizes</option>'+['small','medium','large'].map((k,i)=>{
 const matches=a.filter(p=>rfKvmSizes(p.kvm).includes(k));
 return option(k,['Small','Medium','Large'][i]+' · '+money(matches.reduce((n,p)=>n+p.kvm.buckets[k],0)/100),matches.length)
 }).join('')+'</select></label><label>Plan <select id="kvmPlan" onchange="renderStoreRows()"><option value="">All plans</option>'+['Has a plan','No plan','Unknown'].map(k=>option(k,k,a.filter(p=>rfKvmPlan(p.kvm)===k).length)).join('')+'</select></label><label>Follow up <select id="kvmFollow" onchange="renderStoreRows()"><option value="">All customers</option>'+option('all','All follow-ups',a.filter(p=>p.kvm.follow).length)+'<option value="due">Today and overdue</option><option value="next">Upcoming</option></select></label></div><small>Collector pledge amounts by size. One customer can appear in several groups. Unknown means plan information was unavailable.</small>';
}
function rfKvmMatch(k){
 const val=id=>document.getElementById(id)?.value||'';
 const size=val('kvmSize'),plan=val('kvmPlan'),when=val('kvmFollow'),d=rfKvmDate(k);
 return (!size||rfKvmSizes(k).includes(size))&&(!plan||k&&rfKvmPlan(k)===plan)&&(!when||(when==='all'?!!k?.follow:d&&(when==='due'?d<=workDate(0):d>workDate(0))));
}
function rfKvmInfo(k){
 if(!k)return '';
 return '<div class="small">'+[...rfKvmSizes(k).map(key=>key[0].toUpperCase()+key.slice(1)+' '+money(k.buckets[key]/100)),rfKvmPlan(k),k.follow?'Follow up '+esc(k.follow):''].filter(Boolean).join(' · ')+'</div>';
}

function rfCollectorStore(sid){
 const rows=db.payments.filter(p=>p.storeId===sid);
 if(!rows.some(p=>p.kvm&&p.transactionType==='BILL'))return '';
 let open=0,total=0,review=0;
 for(const group of accountGroups(rows).values()){
  const bills=accountInvoices(group).filter(v=>v.rows.some(r=>r.kvm&&r.transactionType==='BILL'));
  const due=bills.reduce((a,v)=>a+Math.round(v.balance*100),0);
  if(due>0){open++;total+=due}
  if(bills.some(v=>v.rows.some(r=>r.transactionType==='BILL'&&r.kvm&&r.kvm.open!==r.kvm.accepted)))review++;
 }
 return '<div class="card"><b>KVM Collector · '+open+' customers with open balances · '+money(total/100)+'</b> · '+review+' to review'+rfKvmFilters(rows)+'</div>';
}
function rfCollectorCard(rr){
 const p=rr.find(r=>r.kvm&&r.transactionType==='BILL');if(!p)return '';
 const k=p.kvm,b=accountInvoices(rr).find(v=>v.rows.includes(p));
 const lines=[['Collector plan',rfKvmPlan(k)],['Pledge groups',rfKvmSizes(k).map(key=>key+' '+money(k.buckets[key]/100)).join(' · ')],['Collector open',money(k.open/100)],['Office open',money(b?.balance)],['Last paid in Collector',k.last],['Cell',k.cell],['Home',k.home],['Email',k.email],['Hebrew name',k.hebrew],['Last call',k.call],['Follow up',k.follow],['Credited',k.credited],['Last change',new Date(k.checked).toLocaleString()]];
 const log=(k.history||[]).slice().reverse().map(h=>'<p>'+esc(new Date(h.at).toLocaleString())+' · Open '+money(h.open/100)+(h.last?' · Last paid '+esc(h.last):'')+'</p>').join('');
 return '<div class="card"><strong>KVM Collector</strong> '+(k.open!==k.accepted?' · Review balance difference. Office amount kept.':Math.round(b?.balance*100)!==k.open?' · Office and Collector differ.':'')+'<div class="rf-summary-grid">'+lines.filter(a=>a[1]).map(([label,value])=>'<div><small>'+esc(label)+'</small><b>'+esc(value)+'</b></div>').join('')+'</div><details><summary>Collector balance changes</summary>'+log+'</details></div>';
}

function rfCollectorCall(id,home=false){const p=accountRows(id)[0];if(!p)return;const number=home?p.phone2:p.phone;if(!number)return alert('No phone number saved.');if(typeof window.rfConfirmVoiceCall==='function')return window.rfConfirmVoiceCall(number,p.storeId,id);window.open('tel:'+String(number).replace(/[^+0-9]/g,''),'_blank');}
function rfCollectorText(id,home=false){const p=accountRows(id)[0];if(!p)return;const number=home?p.phone2:p.phone;if(!number)return alert('No phone number saved.');return rfDraftMessage(id,'text',number);}
function rfQuickCallMade(id){
 if(window.rfReadOnly)return alert('This account is read-only.');
 const rr=accountRows(id);if(!rr.length)return;
 const now=Date.now(),pending=rfPendingContacts(rr,'Call').filter(x=>{const age=now-Date.parse(x.a.date);return age>=0&&age<=2*60*60*1000});
 let key=null;
 if(pending.length===1)key=pending[0].a.key;
 else if(pending.length>1){const choice=prompt('Which call did you make? Enter the number, or 0 for a separate call.\n'+pending.map((x,i)=>(i+1)+'. '+x.a.phone+' · '+new Date(x.a.date).toLocaleString()).join('\n'),'1');if(choice===null||!/^\d+$/.test(choice)||Number(choice)>pending.length)return;key=pending[Number(choice)-1]?.a.key||null;}
 if(!key){const history=rr.find(p=>p.workflow)?.workflow?.history||[];const last=history[history.length-1];if(last&&last.kind==='Call'&&last.result==='Called customer'&&now-Date.parse(last.date)>=0&&now-Date.parse(last.date)<60000)return alert('A call was just logged for this account. Use the Follow-up tab if you need to log a separate call.');}
 rfFinishContact(id,key,'Called customer','',{},'Call',key?'':new Date().toISOString());
}

function rfCollectorSaveCall(id){
 const rr=accountRows(id);if(!rr.length)return;
 const selection=document.getElementById('rf-call-outcome')?.value||'Called customer';const result=rfCallOutcomeValue(selection,document.getElementById('rf-call-custom')?.value);if(!result)return alert('Enter your custom outcome.');
 const note=document.getElementById('rf-call-note')?.value||'';
 const due=document.getElementById('rf-call-date')?.value||'';
 const link=document.getElementById('rf-call-link');
 if(link&&!link.value)return alert('Select the call you are logging.');
 const changes=rfCallOutcomeChanges(result,due);
 rfFinishContact(id,link&&link.value!=='manual'?link.value:null,result==='Completed'?'Called customer':result,note,changes,'Call',document.getElementById('rf-call-occurred')?.value||'');
}
/* Collector-style account header, always above pledges and activity. */
const rfDailyCss='<style>.rf-daily-actions{display:flex;gap:9px;flex-wrap:wrap;align-items:center;padding:16px 26px;background:#fff;border-bottom:1px solid #e7ecf2}.rf-daily-actions button{padding:11px 16px!important;border-radius:9px!important;font-size:13px!important;font-weight:700!important}.rf-daily-actions .primary{background:#145b9a!important;color:#fff!important}.rf-collector-account .rf-section h3{margin-bottom:12px}.rf-account-dialog .rf-collector-account .rf-collector-totals{background:#f1f6fb!important}.rf-account-dialog .rf-collector-account .rf-section{border-bottom:1px solid #edf0f4!important}@media(max-width:650px){.rf-daily-actions{padding:12px!important;gap:6px}.rf-daily-actions button{flex:1 1 42%;padding:10px!important}}</style>';
const rfCollectorPolish="<style>\n.rf-account-overlay{background:rgba(13,30,49,.48)!important;backdrop-filter:blur(3px)}\n.rf-account-dialog.workspace{background:#fff!important;border-radius:16px!important;box-shadow:0 24px 90px #091e3245!important;padding:0!important;max-width:1150px!important;overflow:auto!important}\n.rf-account-dialog .rf-account-top{position:sticky;top:0;z-index:5;background:#fff!important;border-bottom:1px solid #e5eaf0!important;color:#233b53!important;margin:0!important;padding:10px 22px!important}\n.rf-account-dialog .rf-account-top>span{font-size:13px;font-weight:700}\n.rf-account-dialog .rf-collector-identity{background:#fff!important;padding:23px 27px!important}\n.rf-account-dialog .rf-collector-identity h2{font-size:27px!important;font-weight:760!important;letter-spacing:-.5px}\n.rf-account-dialog .rf-collector-contact-actions button,.rf-account-dialog .rf-inline-actions button{border-radius:8px!important;font-weight:650!important}\n.rf-account-dialog .rf-collector-contact-actions button{background:#eaf2fb!important;border:1px solid #c9dbee!important;color:#14477c!important}\n.rf-account-dialog .rf-collector-account .rf-account-overview{background:#fff!important;padding:14px 27px 20px!important}\n.rf-account-dialog .rf-collector-account .rf-collector-totals{border:0!important;background:#f5f8fc!important;gap:1px!important;border-radius:12px!important}\n.rf-account-dialog .rf-collector-account .rf-collector-totals>div{border:0!important;padding:18px!important}\n.rf-account-dialog .rf-collector-account .rf-collector-totals strong{font-size:27px!important;letter-spacing:-.6px}\n.rf-account-dialog .rf-collector-account .rf-section{padding:20px 27px!important;border-top:1px solid #edf0f4!important}\n.rf-account-dialog .rf-collector-account h3{font-size:17px!important}\n.rf-account-dialog .rf-collector-account .rf-call-form{max-width:820px}\n.rf-account-dialog .rf-collector-account .rf-pill{border-radius:8px!important;background:#f1f5fa!important;color:#244c72!important;font-weight:650}\n.rf-account-dialog .rf-collector-account details{padding:0 27px!important}\n.rf-account-dialog .rf-collector-account details>summary{font-size:16px!important;padding:18px 0!important}\n.rf-account-dialog .rf-collector-account th{background:#f7f9fc!important}\n.rf-account-dialog .rf-collector-account td,.rf-account-dialog .rf-collector-account th{padding:12px 10px!important}\n.rf-account-dialog>.rf-legacy-details{margin:16px 27px!important;background:#fafbfc!important}\n@media(max-width:680px){.rf-account-dialog .rf-collector-identity{flex-direction:column;align-items:stretch!important}.rf-account-dialog .rf-collector-identity b,.rf-account-dialog .rf-collector-identity small{text-align:left!important}.rf-account-dialog .rf-collector-account .rf-account-overview,.rf-account-dialog .rf-collector-account .rf-section{padding:14px!important}}\n</style>";
const rfSimplifiedCss='<style>.rf-simple-account .rf-section{padding:20px 25px!important}.rf-simple-account .rf-section h3{margin:0 0 12px!important;font-size:17px!important}.rf-simple-account .rf-collector-totals{background:#f3f7fc!important;border:0!important}.rf-simple-account .rf-section:nth-child(3){background:#f8fbff}.rf-simple-account .rf-section:nth-child(3) details{border:0!important;padding:0!important}.rf-simple-account>details{padding:0 25px!important}.rf-daily-actions{position:relative;display:flex;gap:9px;flex-wrap:wrap;padding:16px 25px!important}.rf-daily-actions button:first-child{background:#135c9c!important;color:#fff!important;font-size:15px!important;font-weight:800!important;padding:12px 20px!important}.rf-collector-identity .rf-collector-contact-actions{font-size:13px;color:#345}.rf-account-dialog .rf-legacy-details{margin:14px 25px!important}</style>';
function rfAccountTab(button,key){
 const root=button.closest('.rf-account-dialog');if(!root||!['bills','payments','activity','follow','details'].includes(key))return;
 const details=root.querySelector('#rf-account-tab-details'),main=root.querySelector('.rf-account-main');if(details&&main&&details.parentElement!==main)main.append(details);
 for(const el of root.querySelectorAll('[data-rf-section]'))el.hidden=el.dataset.rfSection!==key;
 for(const el of root.querySelectorAll('[data-rf-tab]'))el.setAttribute('aria-selected',String(el.dataset.rfTab===key));

}
function rfAccountRecent(rr){
 const byId=new Map(),add=(e,source)=>{if(!e||!e.date)return;const type=String(e.type||e.result||e.kind||'Note'),status=String(e.status||e.result||''),note=String(e.note||e.text||e.notes||'').trim(),id=String(e.id||[e.date,type,status,note].join('|'));if(!byId.has(id))byId.set(id,{id,date:String(e.date),type,status,note,source});};
 const workflow=rr.find(r=>r.workflow)?.workflow||{},smart=smartMeta(rr);
 for(const row of rr)for(const e of row.rfEvents||[])add(e,'Recorded communication');
 for(const e of workflow.history||[])add(e,'Follow-up log');
 for(const e of smart.notes||[])add(e,'Account note');
 return [...byId.values()].sort((x,y)=>(Date.parse(y.date)||0)-(Date.parse(x.date)||0));
}
function rfAccountEventCard(e,compact){
 const dt=new Date(e.date),date=Number.isNaN(dt.getTime())?e.date:dt.toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
 const note=compact&&e.note.length>160?e.note.slice(0,160)+'…':e.note;
 return '<div class="rf-activity-item"><div class="rf-activity-dot"></div><div><div class="rf-activity-title">'+esc(e.type)+(e.status&&e.status!==e.type?' <span>'+esc(e.status)+'</span>':'')+'</div><div class="rf-activity-date">'+esc(date)+' · '+esc(e.source)+'</div>'+(note?'<div class="rf-activity-note">'+esc(note)+'</div>':'')+'</div></div>';
}
function rfAccountModernStyle(){return '<style>'+
'.rf-account-dialog.rf-account-modern.workspace{width:min(1280px,100%)!important;max-width:1280px!important;padding:0!important;background:#f4f7fb!important;border-radius:18px!important;box-shadow:0 25px 90px #122c4b55!important;color:#18344f;line-height:1.45}.rf-account-modern [hidden]{display:none!important}.rf-account-modern .rf-account-top{margin:0!important;border-radius:0!important;padding:10px 22px!important;background:#153b60!important;color:white!important;border:0!important;font-size:12px;font-weight:700;letter-spacing:.65px}.rf-account-modern .rf-account-top .light{color:#163d61;background:#eef6ff;border:0;box-shadow:none;padding:8px 13px}.rf-account-brand-dot{display:inline-block;width:8px;height:8px;background:#7ec4ff;border-radius:50%;margin-right:7px;vertical-align:1px}.rf-account-breadcrumb{font-weight:400;color:#c7d9ef;letter-spacing:0}.rf-account-modern .rf-modern-identity{padding:22px 25px!important;background:#fff!important;gap:18px;align-items:center;justify-content:space-between;border-bottom:1px solid #e3ebf4}.rf-modern-person{display:flex;gap:16px;align-items:center;min-width:0}.rf-account-avatar{width:58px;height:58px;flex:0 0 58px;border-radius:14px;background:#e4eefb;color:#185d9d;display:grid;place-items:center;font-size:21px;font-weight:800;letter-spacing:.5px}.rf-account-kicker{font-size:11px;text-transform:uppercase;letter-spacing:.65px;color:#647b93;font-weight:700}.rf-account-modern .rf-modern-identity h2{font-size:29px!important;letter-spacing:-.65px;margin:4px 0 7px!important;line-height:1.15;overflow-wrap:anywhere}.rf-account-modern .rf-identity-contact{display:flex;gap:6px 14px;flex-wrap:wrap;font-size:13px;color:#536b83;overflow-wrap:anywhere}.rf-account-badges{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}.rf-account-badges span{font-size:11px;font-weight:650;background:#eef4fa;border:1px solid #d8e5f4;color:#355d86;padding:3px 8px;border-radius:20px}.rf-account-badges .rf-hold-badge{background:#fff0e9;color:#9a4324;border-color:#f5d0c0}.rf-account-modern .rf-modern-balance{background:#eaf3fe;border:1px solid #d4e5fa;border-radius:13px;padding:14px 20px;min-width:195px;text-align:right}.rf-account-modern .rf-modern-balance b{display:block;font-size:29px!important;letter-spacing:-.5px;color:#144f8a;line-height:1.15;margin:5px 0}.rf-account-modern .rf-modern-balance small{font-size:11px;color:#456c96;text-align:right}.rf-account-modern .rf-daily-actions{display:flex;justify-content:flex-start;gap:8px;padding:13px 24px!important;background:#fff;border:0!important;border-bottom:1px solid #e1eaf6!important}.rf-account-modern .rf-daily-actions button{border-radius:9px!important;min-height:36px;padding:8px 13px!important;font-size:13px!important;box-shadow:none!important;font-weight:650!important}.rf-account-modern .rf-daily-actions .primary{background:#1767ae!important;color:#fff!important;padding:9px 17px!important;font-size:14px!important}.rf-account-modern .rf-collector-account{background:transparent;padding:18px 22px 24px!important;overflow:visible!important}.rf-account-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px;margin:0 0 15px}.rf-account-metric{border:1px solid #e1e9f3;border-radius:12px;padding:12px 15px;background:#fff;min-width:0;box-shadow:0 1px 2px #1b426006}.rf-account-metric small{display:block;color:#637d96;font-size:12px;font-weight:600}.rf-account-metric strong{display:block;font-size:22px;color:#193c60;font-weight:750;letter-spacing:-.35px;margin-top:4px;overflow-wrap:anywhere}.rf-modern-pending:empty{display:none}.rf-account-grid{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px;align-items:start}.rf-account-main,.rf-rail-card{background:#fff;border:1px solid #dce7f3;border-radius:13px;min-width:0;box-shadow:0 2px 7px #203d5908}.rf-account-tabs{display:flex;gap:2px;align-items:center;padding:7px;border-bottom:1px solid #e2ebf5;overflow-x:auto;scrollbar-width:thin}.rf-account-tabs button{white-space:nowrap;border:0!important;box-shadow:none!important;border-radius:7px!important;background:transparent!important;color:#49677f!important;font-weight:650;font-size:13px;padding:9px 10px!important}.rf-account-tabs button[aria-selected=true]{background:#e4f0fd!important;color:#155c9b!important}.rf-account-tabs button span{font-size:10px;margin-left:5px;padding:2px 5px;background:#edf2f8;border-radius:20px;color:#537393}.rf-account-tabs button[aria-selected=true] span{background:#cfe2fa;color:#144f8a}.rf-account-pane{padding:16px;min-width:0}.rf-account-pane h3,.rf-rail-card h3{font-size:16px!important;letter-spacing:-.2px;font-weight:750;margin:0 0 8px!important;color:#183f65}.rf-pane-header{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}.rf-pane-header p{margin:0;color:#637a91;font-size:12px}.rf-pane-count{color:#557591;font-weight:650;font-size:11px;white-space:nowrap}.rf-account-modern .rf-account-pane .tablewrap{border:1px solid #e1e9f2;border-radius:9px;overflow-x:auto}.rf-account-modern .rf-account-pane th{font-size:11px;text-transform:uppercase;letter-spacing:.3px;background:#f1f6fb!important;color:#4c6580;white-space:nowrap}.rf-account-modern .rf-account-pane td,.rf-account-modern .rf-account-pane th{padding:10px 8px!important;border-color:#eaf0f7}.rf-account-modern .rf-account-pane td{font-size:13px;vertical-align:middle}.rf-account-modern .rf-account-pane td:nth-child(3),.rf-account-modern .rf-account-pane td:nth-child(4),.rf-account-modern .rf-account-pane td:nth-child(5){font-variant-numeric:tabular-nums}.rf-account-modern .rf-account-pane tbody tr:hover{background:#f8fbff}.rf-account-modern .rf-account-pane .row-action-menu{border:0;padding:0!important}.rf-account-modern .rf-account-pane .row-action-menu summary{font-size:11px;padding:4px 0;white-space:nowrap}.rf-account-modern .rf-account-pane details.rf-account-source{margin-top:13px;padding:0;border:1px solid #e2ebf5;border-radius:8px;background:#f8fbff}.rf-account-modern .rf-account-pane details.rf-account-source summary{padding:10px 12px!important;color:#3f6b91;font-size:13px}.rf-account-source>.tablewrap,.rf-account-source>p,.rf-account-source>.rf-call-entry{margin:8px 12px 12px}.rf-contact-rail{display:grid;gap:11px;min-width:0}.rf-rail-card{padding:14px 15px}.rf-rail-kicker{color:#61809d;font-size:11px;font-weight:750;letter-spacing:.65px}.rf-rail-date{font-size:20px;font-weight:750;color:#164d82;overflow-wrap:anywhere;margin:6px 0 10px}.rf-rail-card p{font-size:12px;color:#5f7690;margin:0 0 8px}.rf-rail-card button{font-size:12px!important}.rf-rail-head{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px}.rf-rail-head h3{margin:0!important}.rf-activity-item{display:grid;grid-template-columns:9px minmax(0,1fr);gap:9px;padding:10px 0;border-bottom:1px solid #e7eff7;position:relative}.rf-activity-item:last-child{border:0}.rf-activity-dot{width:7px;height:7px;margin-top:6px;border-radius:50%;background:#6b9dce;box-shadow:0 0 0 3px #eaf3fc}.rf-activity-title{font-size:13px;font-weight:700;line-height:1.45;color:#264e75;overflow-wrap:anywhere}.rf-activity-title span{display:inline-block;font-size:10px;font-weight:600;background:#edf3f9;color:#4f6e8d;padding:1px 5px;border-radius:5px;vertical-align:1px}.rf-activity-date{font-size:10px;color:#7890a8;margin-top:2px}.rf-activity-note{font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere;color:#4f667e;margin-top:5px}.rf-rail-note{display:block;color:#7890a8;font-size:10px;margin-top:10px}.rf-account-empty{padding:16px 9px;text-align:center;color:#7890a8;background:#f7fafe;border:1px dashed #d8e5f2;border-radius:8px;font-size:12px}.rf-followup-date{font-weight:750;font-size:20px;color:#1c5a96;margin:0 0 12px}.rf-account-follow-form{background:#f7fafe;border:1px solid #dce7f2;border-radius:10px;padding:14px}.rf-account-modern .rf-details-tab{margin:0 22px 24px!important;padding:16px!important;background:#fff!important;border:1px solid #dce7f3;border-radius:13px}.rf-account-modern .rf-details-tab h3{color:#183f65}.rf-account-modern .rf-legacy-details .workspace-actions{flex-wrap:wrap}.rf-account-modern .rf-modern-identity .rf-fixed-call,.rf-account-modern .rf-modern-identity .rf-email-link{display:none!important}@media(max-width:1050px){.rf-account-grid{grid-template-columns:minmax(0,1fr) 250px}.rf-account-tabs button{padding:8px 8px!important}}@media(max-width:760px){.rf-account-grid{grid-template-columns:1fr}.rf-contact-rail{grid-template-columns:1fr 1fr}.rf-account-modern .rf-modern-identity{padding:16px!important;flex-wrap:wrap}.rf-account-modern .rf-modern-balance{min-width:0;flex:1;text-align:left}.rf-account-modern .rf-modern-balance small{text-align:left}.rf-account-modern .rf-collector-account{padding:12px!important}.rf-account-metrics{gap:6px}.rf-account-metric{padding:9px}.rf-account-metric strong{font-size:17px}.rf-account-modern .rf-daily-actions{padding:11px!important}.rf-account-modern .rf-daily-actions button{flex:1 1 auto}.rf-account-pane{padding:12px}.rf-account-modern .rf-details-tab{margin:0 12px 12px!important}}@media(max-width:420px){.rf-contact-rail{grid-template-columns:1fr}.rf-account-avatar{width:44px;height:44px;flex-basis:44px;font-size:15px}.rf-account-modern .rf-modern-identity h2{font-size:23px!important}}'+
'</style>'}

function rfCollectorStyleAccount(id,rr){if(window.rfGOpen)setTimeout(window.rfGOpen,0);
 const p=rr[0],bills=accountInvoices(rr),balance=accountBalance(rr),k=rr.find(x=>x.kvm)?.kvm||{},w=rr.find(x=>x.workflow)?.workflow||{};
 const billed=bills.reduce((v,x)=>v+num(x.original),0),paid=bills.reduce((v,x)=>v+num(x.paid),0);
 const collectorMoney=v=>Number(String(v||'').replace(/[^0-9.-]/g,''));
 const sourcePledged=collectorMoney(k.details?.pledged),sourcePaid=collectorMoney(k.details?.paid),sourceOpen=collectorMoney(k.details?.open);
 const hasCollectorTotals=!!k.details?.pledged&&!!k.details?.open;
 const payments=rr.filter(x=>num(x.paid)>0).sort((x,y)=>String(y.date||'').localeCompare(String(x.date||'')));
 const allHistory=(Array.isArray(w.history)?w.history:[]).slice().reverse();
 const history=allHistory.filter(x=>x.kind!=='Text'),texts=allHistory.filter(x=>x.kind==='Text');
 const details=k.details||{};
 const collectorPledges=Array.isArray(details.pledges)?details.pledges:[];
 const collectorPayments=Array.isArray(details.payments)?details.payments:[];
 const collectorCalls=Array.isArray(details.calls)?details.calls:[];
 const collectorTexts=Array.isArray(details.texts)?details.texts:[];
 const rowValue=(r,...names)=>{const key=Object.keys(r).find(k=>names.some(n=>k.toLowerCase().trim()===n));return key?r[key]:'—'};
 const tr=(cells)=>'<tr>'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>';
 const collectorPledgeRows=collectorPledges.map(r=>tr([esc(rowValue(r,'date')),esc(rowValue(r,'campaign')),esc(rowValue(r,'item','reason','description')),esc(rowValue(r,'fundraiser')),esc(rowValue(r,'pledged')),esc(rowValue(r,'paid')),esc(rowValue(r,'open','balance'))])).join('');
 const collectorPaymentRows=collectorPayments.map(r=>tr([esc(rowValue(r,'date')),esc(rowValue(r,'method')),esc(rowValue(r,'for','campaign')),esc(rowValue(r,'amount'))])).join('');
 const btn=(label,call)=>'<button class="light mini" onclick="'+call+'">'+label+'</button>';
 const table=(heads,rows)=>'<div class="tablewrap"><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
 const sizes=['Small','Medium','Large'].map(label=>'<span class="rf-pill">'+label+' ('+((k.sizeCounts||{})[label.toLowerCase()]??'—')+')</span>').join('');
 const pledgeRows=bills.map(v=>tr([esc(v.invoiceDate||'—'),'<button class="light mini" onclick="rfViewOneBill('+esc(JSON.stringify(v.rows[0].id))+')">'+esc(rfInvoiceLabel(v))+'</button>',money(v.original),money(v.paid),money(v.balance)])).join('');
 const paymentRows=payments.map(x=>tr([esc(x.date||'—'),esc(x.method||'—'),esc(x.invoice||'—'),money(x.paid),esc(x.status||'—')])).join('');
 const logRows=list=>list.map(x=>'<div class="rf-call-entry"><b>'+esc(x.contactId?new Date(x.date).toLocaleString():x.date||'—')+'</b><span>'+esc(x.result||x.type||'Action')+'</span><div>'+esc(x.note||x.notes||'')+'</div></div>').join('');
 const callRows=logRows(history),textRows=logRows(texts);
 const controls='<div class="rf-call-form">'+rfCallChoice(rr)+'<label>What happened?</label><select id="rf-call-outcome" onchange="document.getElementById(\'rf-call-custom-label\').hidden=this.value!==\'Custom…\'">'+rfCallOutcomes().map(x=>'<option>'+esc(x)+'</option>').join('')+'</select><label id="rf-call-custom-label" hidden>Custom outcome<input id="rf-call-custom" maxlength="160" placeholder="Type your own result"></label><label>Actual call date/time (optional)<input type="datetime-local" id="rf-call-occurred"></label><textarea id="rf-call-note" placeholder="Note (optional)" rows="2"></textarea><div class="rf-inline-actions"><span>Follow up on</span><input type="date" id="rf-call-date"><button class="light mini" onclick="document.getElementById(\'rf-call-date\').value=workDate(1)">Tomorrow</button><button class="light mini" onclick="document.getElementById(\'rf-call-date\').value=workDate(7)">Next week</button><button class="primary mini" onclick="rfCollectorSaveCall(\''+esc(id)+'\')">Log call</button></div></div>';
 const style='<style>.rf-collector-contact-actions{display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin-top:9px}.rf-collector-contact-actions b{font-size:13px!important;font-weight:600;text-align:left!important;margin-right:4px}.rf-collector-contact-actions button{padding:5px 11px}.rf-collector-identity{display:flex;align-items:center;justify-content:space-between;gap:16px;background:#f6f7f9;border-bottom:1px solid #dce3eb;padding:18px 22px}.rf-collector-identity h2{margin:0 0 5px;font-size:24px}.rf-identity-contact{font-size:13px;color:#50657a}.rf-collector-identity b{font-size:25px;display:block;text-align:right}.rf-collector-identity small{display:block;text-align:right;color:#50657a}.rf-collector-account{background:#fff;border:0;border-radius:0;margin:0;overflow:hidden;color:#172d44;box-shadow:none}.rf-collector-account .rf-account-overview{padding:16px 20px 10px;background:#f5f6f8}.rf-collector-account .rf-pledge-filters{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.rf-collector-account .rf-pill{display:inline-flex;padding:6px 13px;background:#edf4fa;border:1px solid #dce6f0;border-radius:22px;font-size:12px}.rf-collector-account .rf-collector-totals{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border:1px solid #e1e7ee;border-radius:10px;overflow:hidden;background:#fff}.rf-collector-account .rf-collector-totals>div{padding:13px 17px;border-right:1px solid #e1e7ee}.rf-collector-account .rf-collector-totals small{display:block;color:#637488;font-size:12px}.rf-collector-account .rf-collector-totals strong{font-size:24px;font-weight:750}.rf-collector-account .rf-collector-totals>div:last-child strong{color:#173e67}.rf-collector-account .rf-section{padding:15px 20px;border-top:0}.rf-collector-account .rf-call-form{display:grid;gap:8px}.rf-collector-account .rf-call-form select,.rf-collector-account .rf-call-form textarea{width:100%;padding:11px;border:1px solid #cbd3dc;border-radius:5px;background:#fff}.rf-collector-account .rf-call-form input[type=date]{padding:7px;border:1px solid #cbd3dc;border-radius:5px}.rf-collector-account h3{font-size:15px;margin:0 0 10px}.rf-collector-account .rf-inline-actions{display:flex;flex-wrap:wrap;gap:8px}.rf-collector-account table{width:100%;border-collapse:collapse;font-size:13px}.rf-collector-account th{background:#f1f5f9;color:#4c6177}.rf-collector-account td,.rf-collector-account th{padding:9px;border-bottom:1px solid #e6ebf0;text-align:left}.rf-collector-account details{border-top:1px solid #e7ecf2;padding:0 20px}.rf-collector-account details summary{font-size:14px;font-weight:700;padding:15px 0;cursor:pointer}.rf-collector-account .rf-call-entry{border-bottom:1px solid #edf0f4;padding:9px 0}.rf-collector-account .rf-call-entry span{margin-left:12px}.rf-collector-account .rf-call-entry div{color:#53667a;margin-top:4px}.rf-legacy-details{background:#f9fbfe;border:1px solid #dfe6ee;border-radius:12px;padding:10px 16px;margin:14px 0}.rf-legacy-details>summary{font-weight:700;cursor:pointer;padding:8px;color:#234668}@media(max-width:650px){.rf-collector-account .rf-collector-totals{grid-template-columns:1fr}.rf-collector-account .rf-collector-totals>div{border-right:0;border-bottom:1px solid #e1e7ee}}</style>';
 const recent=rfAccountRecent(rr),follow=w.due||k.follow||'Not scheduled';
 const metric=(label,value,sub='')=>'<div class="rf-account-metric"><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong>'+(sub?'<span>'+esc(sub)+'</span>':'')+'</div>';
 const tab=(key,label,count='')=>'<button type="button" role="tab" id="rf-account-button-'+key+'" aria-controls="rf-account-tab-'+key+'" aria-selected="'+(key==='bills')+'" data-rf-tab="'+key+'" onclick="rfAccountTab(this,\''+key+'\')">'+label+(count!==''?'<span>'+count+'</span>':'')+'</button>';
 const pane=(key,html)=>'<section class="rf-account-pane" id="rf-account-tab-'+key+'" role="tabpanel" aria-labelledby="rf-account-button-'+key+'" data-rf-section="'+key+'" '+(key==='bills'?'':'hidden')+'>'+html+'</section>';
 const empty=(message)=>'<div class="rf-account-empty">'+esc(message)+'</div>';
 const localBills=bills.length?table(['Bill #','Bill date','Billed','Paid','Balance','Status'],billRows(rr)):empty('No bills in this account.');
 const sourceBills=collectorPledges.length?'<details class="rf-account-source"><summary>Collector source pledges ('+collectorPledges.length+')</summary>'+table(['Date','Campaign','Reason','Fundraiser','Original','Paid','Due'],collectorPledgeRows)+'</details>':'';
 const localPayments=payments.length?table(['Date','Method','Bill','Amount','Status'],paymentRows):empty('No payments recorded.');
 const sourcePayments=collectorPayments.length?'<details class="rf-account-source"><summary>Collector source payments ('+collectorPayments.length+')</summary>'+table(['Date','Method','For','Amount'],collectorPaymentRows)+'</details>':'';
 const followPane='<h3>Next follow-up</h3><p class="rf-followup-date">'+esc(follow)+'</p><div class="rf-account-follow-form">'+controls+'</div><details class="rf-account-source"><summary>Payment plan</summary><p>'+esc(rfKvmPlan(k)||'No plan recorded')+'</p></details>';
 const timeline=recent.length?recent.map(e=>rfAccountEventCard(e,false)).join(''):empty('No calls, texts, emails or notes recorded.');
 const activityPane='<h3>Customer activity</h3>'+timeline+(collectorCalls.length||collectorTexts.length?'<details class="rf-account-source"><summary>Collector activity ('+(collectorCalls.length+collectorTexts.length)+')</summary>'+[...collectorCalls,...collectorTexts].map(x=>'<div class="rf-call-entry">'+esc(typeof x==='string'?x:JSON.stringify(x))+'</div>').join('')+'</details>':'')+(window.rfVHistory?window.rfVHistory(p):'');
 const rail='<div class="rf-contact-rail"><div class="rf-rail-card"><div class="rf-rail-kicker">NEXT FOLLOW-UP</div><div class="rf-rail-date">'+esc(follow)+'</div>'+(w.promise?'<p>Payment promise recorded</p>':'')+'<button class="light mini" type="button" onclick="rfAccountTab(this,\'follow\')">Log or schedule</button></div><div class="rf-rail-card"><div class="rf-rail-head"><h3>Latest activity</h3><button class="light mini" type="button" onclick="rfAccountTab(this,\'activity\')">View all</button></div>'+(recent.length?recent.slice(0,5).map(e=>rfAccountEventCard(e,true)).join(''):empty('Nothing recorded yet.'))+'<small class="rf-rail-note">Calls, texts and emails appear here when recorded. Delivery and connection status are shown as reported.</small></div>'+(rfAccountConnected(rr)&&window.rfMailOwner?'<div class="rf-rail-card"><h3>Commission eligibility</h3><p>Review saved source payments against this store’s contact window.</p><button class="light mini" onclick="rfCommissionReport(\''+esc(p.storeId)+'\',\''+esc(p.id)+'\')">View commission</button></div>':'')+'</div>';
 return style+rfAccountModernStyle()+'<div class="rf-collector-account rf-simple-account"><div class="rf-account-metrics">'+metric('Total billed',money(billed))+metric('Total paid',money(paid))+metric('Open bills',String(bills.filter(v=>v.balance>0).length))+'</div><div class="rf-modern-pending">'+rfPendingPanel(rr)+'</div><div class="rf-account-grid"><div class="rf-account-main"><div class="rf-account-tabs" role="tablist" aria-label="Customer account sections">'+tab('bills','Bills',bills.length)+tab('payments','Payments',payments.length)+tab('activity','Activity',recent.length)+tab('follow','Follow-up')+tab('details','Details')+'</div>'+pane('bills','<div class="rf-pane-header"><div><h3>Bills</h3><p>Open any bill for its items, PDF or email.</p></div><span class="rf-pane-count">'+bills.length+' bills</span></div>'+localBills+sourceBills)+pane('payments','<h3>Payment history</h3>'+localPayments+sourcePayments)+pane('activity',activityPane)+pane('follow',followPane)+'</div>'+rail+'</div></div>';
}
function rfCustomerSummary(id,rr){
 const m=smartMeta(rr), info=m.profile||{}, w=rr.find(x=>x.workflow)?.workflow||{}, bills=accountInvoices(rr), payments=rr.filter(x=>cleared(x.status)&&num(x.paid)>0).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))), last=payments[0], history=(w.history||[]).filter(x=>x.date).sort((a,b)=>String(b.date).localeCompare(String(a.date))), contact=history[0];
 const items=[['Total billed',money(bills.reduce((a,b)=>a+b.original,0))],['Total paid',money(bills.reduce((a,b)=>a+b.paid,0))],['Last payment',last?`${last.date||'Date unknown'} · ${money(last.paid)}`:'None recorded'],['Last recorded action',contact?`${contact.date} · ${contact.result||''}`:'None recorded'],['Next action',majorHold(rr)?'On hold — review':w.due?`${w.due} · ${workLabel(w)}`:'Not scheduled'],['Payment promise',w.promise?(w.due||'Date unknown'):'None recorded'],['Customer since',info.since||'Not recorded'],['Collection start',info.start||'Not recorded'],['Collection difficulty',info.difficulty||'Normal'],['Reason for nonpayment',info.reason||'Not recorded']];
 return rfCollectorCard(rr)+`<details class="card rf-summary"><summary>Customer summary & collection details</summary><div class="rf-summary-grid">${items.map(([k,v])=>`<div><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('')}</div><button class="light mini" onclick="rfEditProfile('${esc(id)}')">Edit collection details</button></details>`;
}
function rfEditProfile(id){const m=smartMeta(accountRows(id)),p=m.profile||{};modal('Collection details',[field('since','Customer since',p.since||'','date'),field('start','Collection start date',p.start||'','date'),field('difficulty','Collection difficulty',p.difficulty||'Normal','select',{options:['Easy','Normal','Difficult','Critical']}),field('reason','Reason for nonpayment',p.reason||'','textarea',{wide:true}),field('hold','Account hold',p.hold?'Yes':'No','select',{options:['No','Yes']})],o=>smartChange(id,m=>m.profile={...o,hold:o.hold==='Yes'}));}
const rfPreviousHold=majorHold;majorHold=function(rr){return rfPreviousHold(rr)||!!smartMeta(rr).profile?.hold};
const rfPreviousStores=viewStores;viewStores=function(){let html=rfPreviousStores();if(activeStore)return html;let groups=db.stores.flatMap(st=>[...accountGroups(db.payments.filter(p=>p.storeId===st.id)).values()]);let rows=groups.filter(rr=>accountBalance(rr)>0).map(rr=>{let m=smartMeta(rr),p=rr[0],w=rr.find(x=>x.workflow)?.workflow||{}, reasons=[];if(['Inactive Customer','Closed Business'].includes(m.customerStatus))reasons.push('Inactive customer with debt');if(m.customerStatus==='Active Customer'&&rfDebtStatus(rr)==='Overdue')reasons.push('Active customer with overdue debt');if(w.promise&&w.due&&w.due<today())reasons.push('Past promise date — verify');if(!rr.some(x=>x.phone||x.phone2||x.email))reasons.push('Missing contact information');if(majorHold(rr))reasons.push('Collection hold');return {p,rr,reasons}}).filter(x=>x.reasons.length);return html+`<details class="card clean-fold"><summary>Accounts requiring attention (${rows.length})</summary><div class="tablewrap"><table><thead><tr><th>Customer</th><th>Balance</th><th>Reason</th><th></th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(x.p.customer)}</td><td>${money(accountBalance(x.rr))}</td><td>${esc(x.reasons.join(' · '))}</td><td><button class="light mini" onclick="workOpen('${esc(x.p.id)}')">Open Account</button></td></tr>`).join('')}</tbody></table></div></details>`};
render();
;

(function(){
const prior=render;
const groups=sid=>[...accountGroups(db.payments.filter(p=>p.storeId===sid)).values()];
const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
const rules=s=>s.oneClickRules||{};
function panel(s){let g=groups(s.id),b=balances(s.id),v=g.flatMap(accountInvoices),r=rules(s);return `<details class="card" open><summary><b>Store control panel</b></summary><div class="metrics">${metric('Total billed',money(sum(v,x=>x.original)))}${metric('Customers',g.length)}${metric('Open bills',v.filter(x=>x.balance>0).length)}</div><div class="toolbar"><button class="primary" onclick="rfStoreImport()" ${s.rfClientMode==='CONNECTED'||g.some(rfAccountConnected)?'disabled title="Connected bills come from the source"':''}>Import new bills</button><button class="light" onclick="rfStoreRules()">Collection rules</button><button class="light" onclick="rfStoreWork()">Store collection queue</button><button class="light" onclick="rfStoreReport()">Monthly report</button></div><p class="small muted">${esc(r.service||'Collection service not specified')} · Follow-up interval ${esc(r.days??3)} days</p></details>`}
window.rfStoreRules=function(){let s=store(activeStore);if(!s||window.rfReadOnly||!window.rfMailOwner)return;let r=rules(s);modal('Store collection rules',[field('service','Service',r.service||'Full Collection Takeover','select',{options:['Full Collection Takeover','Overdue Balances']}),field('days','Follow-up interval (days)',r.days??3,'number'),field('priority','High-priority balance',r.priority??5000,'number'),field('report','Reporting frequency',r.report||'Monthly','select',{options:['Weekly','Monthly']}),field('notes','Approved collection instructions',r.notes||'','textarea',{wide:true})],o=>{if(!Number.isInteger(o.days)||o.days<1||o.days>3650||!Number.isFinite(o.priority)||o.priority<0){alert('Enter a whole follow-up interval of 1–3650 days and a valid nonnegative priority balance.');return false}let old=s.oneClickRules;s.oneClickRules=o;if(!save()){s.oneClickRules=old;return false}render()})};
window.rfStoreWork=function(){let s=store(activeStore);if(!s)return;let r=rules(s),g=groups(s.id).filter(a=>accountBalance(a)>0).sort((a,b)=>accountBalance(b)-accountBalance(a));modal('Store collection queue · '+s.name,[],()=>true);document.getElementById('modalBody').innerHTML='<p>Review contact restrictions before contacting any customer.</p>'+g.map(a=>`<p><b>${esc(a[0].customer)}</b> · ${money(accountBalance(a))} ${majorHold(a)?' · ON HOLD — review only':accountBalance(a)>=(r.priority??5000)?' · High balance':''} <button class="light" onclick="closeModal();openCustomer('${esc(a[0].id)}')">Open account</button></p>`).join('');document.getElementById('modalSave').textContent='Close'};
window.rfStoreReport=function(){let s=store(activeStore);if(!s||window.rfReadOnly||!window.rfMailOwner)return;if(s.rfClientMode==='CONNECTED'||groups(s.id).some(rfAccountConnected))return rfCommissionReport(s.id);modal('Store reporting period',[field('month','Month (YYYY-MM)',today().slice(0,7),'text',{required:true})],o=>{if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(o.month)){alert('Enter YYYY-MM.');return false}let p=db.payments.filter(x=>x.storeId===s.id&&cleared(x.status)&&String(x.date).startsWith(o.month)),c=db.checks.filter(x=>x.storeId===s.id&&cleared(x.status)&&String(x.clearedDate||x.date).startsWith(o.month)),gross=sum(p,x=>num(x.paid)),commission=gross*num(s.commission)/100;printAccountDocument('Monthly client report',s.name,`<p>${esc(o.month)} · Commission estimated using current rate</p><p>Collected: ${money(gross)}</p><p>Estimated commission: ${money(commission)}</p><p>Client payouts cleared: ${money(sum(c.filter(x=>x.type==='Client Payout'),x=>num(x.amount)))}</p><p>Current outstanding (not historical): ${money(balances(s.id).owed)}</p>`,'Review against bank records before closing.',s.id);return true})};
function rfSafeStoreImportDate(raw){
 const v=String(raw||'').trim();if(!v)return '';let m=v.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m){const us=v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(!us)return null;m=[v,us[3],us[1].padStart(2,'0'),us[2].padStart(2,'0')]}const d=m[1]+'-'+m[2]+'-'+m[3];const t=Date.parse(d+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===d?d:null;
}
function rfSafeStoreImportBatch(sid,files){
 const additions=[],issues=[],seen=new Map(),existing=groups(sid),byName=new Map();
 for(const g of existing){for(const p of g){const n=nameNorm(p.customer);if(n){if(!byName.has(n))byName.set(n,new Set());byName.get(n).add(g)}}for(const v of accountInvoices(g)){for(const p of g){const key=nameNorm(p.customer)+'|'+String(v.invoice).trim().toLowerCase();seen.set(key,Math.round(v.original*100))}}}
 const contacts=['account','mergeKey','phone','phone2','email','address','city','state','zip','owner1','owner2','owner1Phone','owner2Phone','owner1OtherPhone','owner2OtherPhone','owner1Email','owner2Email','owner1Address','owner2Address','extraContacts'];
 for(const file of files){const rows=csvParse(file.text),h=(rows.shift()||[]).map(x=>x.toLowerCase().replace(/[^a-z0-9]/g,'')),get=(row,keys)=>{const i=h.findIndex(x=>keys.includes(x));return String(row[i]||'').trim()};
 if(!h.some(x=>['customer','customername','name'].includes(x))||!h.some(x=>['invoice','invoicenumber','bill','billnumber'].includes(x))||!h.some(x=>['amount','owed','originalamount','billamount'].includes(x))){issues.push(file.name+': missing Customer, Invoice or Amount column');continue}
 for(let i=0;i<rows.length;i++){const row=rows[i],customer=get(row,['customer','customername','name']),invoice=get(row,['invoice','invoicenumber','bill','billnumber']),raw=get(row,['amount','owed','originalamount','billamount']),amountText=raw.replace(/[$,]/g,''),amount=Number(amountText),date=rfSafeStoreImportDate(get(row,['invoicedate','billdate'])),due=rfSafeStoreImportDate(get(row,['duedate','paymentdue'])),acct=get(row,['account','accountnumber','customerid']);const issue=(reason)=>issues.push(file.name+' row '+(i+2)+': '+reason);
 if(!customer||!invoice||!/^[+-]?\d+(?:\.\d{1,2})?$/.test(amountText)||!Number.isSafeInteger(Math.round(amount*100))||amount===0||date===null||due===null){issue('Invalid customer, invoice, amount or date');continue}
 const key=nameNorm(customer)+'|'+invoice.toLowerCase(),cents=Math.round(amount*100);if(seen.has(key)){if(seen.get(key)!==cents)issue('Amount conflict for '+customer+' / '+invoice);continue}
 const candidates=[...(byName.get(nameNorm(customer))||[])];if(candidates.length>1){issue('Multiple customer matches for '+customer);continue}const group=candidates[0],profile=group?.[0]||{},accounts=new Set((group||[]).map(p=>accountNorm(p.account)).filter(Boolean));if(accounts.size>1||acct&&accounts.size&&!accounts.has(accountNorm(acct))){issue('Conflicting account number for '+customer);continue}
 const contact={};for(const k of contacts)if(profile[k]!==undefined)contact[k]=profile[k];if(acct&&!contact.account)contact.account=acct;
 seen.set(key,cents);additions.push({...contact,id:uid(),storeId:sid,customer,invoice,invoiceDate:date,dueDate:due,owed:cents/100,paid:0,status:'Bill',date:'',reference:'',method:'',nextCall:'',notes:'',transactionType:'BILL'});
 }}
 return {additions,issues};
}
window.rfStoreImport=function(){
 const sid=activeStore,st=store(sid);if(!st||window.rfReadOnly||!window.rfMailOwner)return;if(st.rfClientMode==='CONNECTED'||groups(sid).some(rfAccountConnected))return alert('Connected store: bills must come from the read-only source. Manual import is disabled.');
 modal('Import new bills — '+st.name,[],()=>true);const body=document.getElementById('modalBody');body.innerHTML='<p>CSV: Customer, Invoice, Amount, Invoice Date, optional Due Date and Account. Existing bills are not overwritten. Negative amounts are credits. Review all exceptions before importing.</p><input id="rfCsv" type="file" accept=".csv,.txt" multiple><div id="rfPreview"></div>';const btn=document.getElementById('modalSave'),input=document.getElementById('rfCsv'),preview=document.getElementById('rfPreview');let generation=0;
 btn.textContent='Close';input.onchange=async()=>{const token=++generation;btn.disabled=true;btn.textContent='Checking…';preview.textContent='Reading selected files…';try{const files=await Promise.all([...input.files].map(async f=>({name:f.name,text:await f.text()})));if(token!==generation||!input.isConnected)return;
 const result=rfSafeStoreImportBatch(sid,files);preview.innerHTML='<p>'+result.additions.length+' new bills · '+result.issues.length+' exceptions</p>'+result.issues.map(x=>'<p>'+esc(x)+'</p>').join('');btn.textContent='Import '+result.additions.length+' bills';btn.disabled=!result.additions.length;btn.onclick=()=>{if(token!==generation||!input.isConnected||activeStore!==sid||window.rfReadOnly||!window.rfMailOwner||store(sid)?.rfClientMode==='CONNECTED'||groups(sid).some(rfAccountConnected))return alert('The store or permissions changed. Reopen import.');const fresh=rfSafeStoreImportBatch(sid,files);if(fresh.additions.length!==result.additions.length||fresh.issues.length!==result.issues.length){preview.textContent='The bills changed after the preview. Reselect the files to check again.';btn.disabled=true;return}if(!confirm('Import '+fresh.additions.length+' bills into '+st.name+'? '+fresh.issues.length+' exceptions will be skipped.'))return;btn.disabled=true;const old=db.payments;db.payments=[...old,...fresh.additions];if(!save()){db.payments=old;btn.disabled=false;return}closeModal();render()};
 }catch(e){if(token===generation&&input.isConnected){preview.textContent=e.message||'Could not read the files.';btn.textContent='Close';btn.onclick=closeModal;btn.disabled=false}}};
};
const originalModal=modal;modal=function(...args){document.getElementById('modalSave').disabled=false;return originalModal.apply(this,args)};
render=function(){prior();if(page==='stores'&&activeStore&&store(activeStore)){document.getElementById('app').insertAdjacentHTML('afterbegin',panel(store(activeStore)))}};render();
})();

;

(function(){
function day(v){let s=String(v||'').trim();let m=s.match(/^(\d{4}-\d{2}-\d{2})/);if(m)return m[1];m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?`${m[3]}-${m[1].padStart(2,'0')}-${m[2].padStart(2,'0')}`:''}
function clock(v,t){return String(t||String(v||'').match(/[T ](\d{2}:\d{2})/)?.[1]||'').slice(0,5)}
function nowTime(){let d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
function tasks(){let out=[];for(let rr of accountGroups(db.payments).values()){for(const p of rr){if(p.transactionType==='BILL'&&rfKvmDate(p.kvm))out.push({p,rr,d:rfKvmDate(p.kvm),t:'',kind:'collector',label:'Collector follow-up'})}let seen=new Set(),w=rr.find(x=>x.workflow)?.workflow;for(let p of rr){let d=day(p.nextCall),t=clock(p.nextCall,p.nextCallTime),k=d+'|'+t;if(d&&!seen.has(k)){seen.add(k);out.push({p,rr,d,t,kind:'call'})}}if(w?.due){let d=day(w.due),t=clock(w.due,w.time);if(d&&!seen.has(d+'|'+t))out.push({p:rr[0],rr,d,t,kind:'workflow',label:workLabel(w)})}}return out.sort((a,b)=>(a.d+a.t).localeCompare(b.d+b.t))}
function status(x){return x.d<workDate(0)||(x.d===workDate(0)&&x.t&&x.t<nowTime())?'Overdue':x.d===workDate(0)?'Today':'Upcoming'}
function panel(all){let a=tasks().filter(x=>(page!=='stores'||String(x.p.storeId)===String(activeStore))&&(all||x.d<=workDate(0)));return `<section class="card" id="rfScheduledActions"><h2>${all?'Scheduled Actions — Today & Upcoming':"Today's Actions & Scheduled Calls"}</h2><p>${a.filter(x=>status(x)==='Overdue').length} overdue · ${a.filter(x=>status(x)==='Today').length} today</p><div class="tablewrap"><table><thead><tr><th>Customer / Store</th><th>Phone</th><th>Action</th><th>Date / Time</th><th>Status</th><th></th></tr></thead><tbody>${a.map(x=>`<tr><td><b>${esc(x.p.customer)}</b><br>${esc(stName(x.p.storeId))}</td><td>${rfVoicePhone(x.rr.find(p=>p.phone)?.phone||'')}</td><td>${esc(x.kind==='call'?'Phone call':x.label)}</td><td>${esc(x.d)} ${esc(x.t||'')}</td><td><span class="pill ${status(x)==='Overdue'?'bad':'warn'}">${esc(status(x))}</span>${majorHold(x.rr)?' · HOLD — review':''}</td><td><button class="light mini" onclick="workOpen('${esc(x.p.id)}')">Open account</button> ${x.kind==='collector'?'<small>Collector</small>':`<button class="light mini" onclick="${x.kind==='call'?'editCall':'workAction'}('${esc(x.p.id)}')">Edit Action</button> <button class="light mini" data-rf-regular="${esc(JSON.stringify([x.p.id,x.kind,'Completed']))}">Mark Complete</button> <button class="red mini" data-rf-regular="${esc(JSON.stringify([x.p.id,x.kind,'Deleted']))}">Delete Action</button>`}</td></tr>`).join('')||'<tr><td colspan="6">No scheduled actions due.</td></tr>'}</tbody></table></div></section>`}
editCall=function(id){let p=db.payments.find(x=>x.id===id);if(!p)return;modal('Schedule / update phone call · '+p.customer,[field('nextCall','Call date (clear to mark completed)',day(p.nextCall),'date'),field('nextCallTime','Call time',clock(p.nextCall,p.nextCallTime),'time'),field('notes','Call notes',p.notes||'','textarea',{wide:true})],o=>{let old={...p};Object.assign(p,o);if(!o.nextCall)p.nextCallTime='';if(!save()){Object.assign(p,old);return false}render()})};
const prior=render;render=function(){prior();if(['dashboard','autonomous','calls'].includes(page)){let a=document.getElementById('app');if(a){a.querySelector('#rfScheduledActions')?.remove();a.insertAdjacentHTML('afterbegin',panel(page!=='dashboard'));}}else if(page==='stores'&&activeStore){let slot=document.getElementById('rfStoreScheduledSlot');if(slot)slot.innerHTML=panel(true);}};
render();
})();
;

(function(){
const oldHeader=rfStatusHeader;
function next(rr){let list=[];for(let p of rr){if(p.nextCall)list.push({date:String(p.nextCall).slice(0,10),time:p.nextCallTime||String(p.nextCall).match(/[T ](\d{2}:\d{2})/)?.[1]||'',label:'Phone call',id:p.id,kind:'call'})}let w=rr.find(x=>x.workflow)?.workflow;if(w?.due)list.push({date:w.due,time:w.time||'',label:workLabel(w),id:rr[0].id,kind:'workflow'});return list.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))[0]}
rfStatusHeader=function(id,rr){let n=next(rr);return oldHeader(id,rr)+(Object.keys(trialMeta(rr).splits||{}).length?'':`<div class="rf-status-bar"><div><small>Next scheduled action</small><b>${esc(n?`${n.date} ${n.time} · ${n.label}`:'Not scheduled')}</b>${majorHold(rr)?'<small>Collection hold — review before contact</small>':''}</div><button class="light mini" onclick="rfNextAction('${esc(id)}')">Schedule / Edit Action</button>${n?` <button class="light mini" data-rf-regular="${esc(JSON.stringify([n.id,n.kind,'Completed']))}">Mark Complete</button> <button class="red mini" data-rf-regular="${esc(JSON.stringify([n.id,n.kind,'Deleted']))}">Delete Action</button>`:''}</div>`)+`<div class="rf-status-bar rf-important"><div><small>Settlement offer</small><b>${esc(trialMeta(rr).settlement?.status ? money(trialMeta(rr).settlement.amount||0)+' · '+trialMeta(rr).settlement.status : 'No offer recorded')}</b><small>${esc([trialMeta(rr).settlement?.person,trialMeta(rr).settlement?.conversationDate].filter(Boolean).join(' · '))}</small></div><button class="light mini" onclick="trialCase('${esc(id)}','settlement')">Settlement Offer</button></div>`};
window.rfNextAction=function(id){let rr=accountRows(id);if(!rr.length)return;let n=next(rr);modal('Next action · '+rr[0].customer,[field('kind','Action',n?.kind==='workflow'?'Collection follow-up':'Phone call','select',{options:['Phone call','Collection follow-up']}),field('date','Date (clear to remove selected action)',n?.date||workDate(0),'date'),field('time','Time',n?.time||'','time')],o=>{let old=rr.map(p=>({nextCall:p.nextCall,nextCallTime:p.nextCallTime,workflow:p.workflow}));if(o.kind==='Phone call'){for(let p of rr){p.nextCall='';p.nextCallTime=''}rr[0].nextCall=o.date;rr[0].nextCallTime=o.date?o.time:''}else{let w=rr.find(x=>x.workflow)?.workflow||{step:0};if(w.promise&&!o.date){alert('Resolve the payment promise before clearing this action.');return false}for(let p of rr)p.workflow={...w,due:o.date,time:o.date?o.time:''}}if(!save()){rr.forEach((p,i)=>Object.assign(p,old[i]));return false}render();return true})};
render();
})();
;

(function(){
const cents=x=>Math.round(num(x)*100);
const key=v=>String(v.rows[0].invoice||v.rows[0].id);
window.rfSplitBills=function(id){let rr=accountRows(id), bills=accountInvoices(rr).filter(v=>v.balance>0),m=trialMeta(rr),p=rr[0];if(rfAccountConnected(rr))return alert('Connected bill allocations must be managed in the source system.');if(!p||!bills.length){alert('No outstanding bills.');return}let fields=[field('a','First name',rr.find(x=>x.owner1)?.owner1||''),field('b','Second name',rr.find(x=>x.owner2)?.owner2||''),field('bill','Bill','All outstanding bills','select',{options:['All outstanding bills',...bills.map((v,i)=>`${i+1}. ${v.invoice} — ${money(v.balance)}`)]}),field('percent','First person share (%)',50,'number',{step:true})];modal('Split outstanding bills',fields,o=>{if(!o.a||!o.b||o.a===o.b||o.percent<0||o.percent>100){alert('Enter two distinct names and a percentage from 0 to 100.');return false}let selected=o.bill==='All outstanding bills'?bills:[bills[parseInt(o.bill)-1]];if(selected.some(v=>v.rows.some(r=>r.splitAllocationId)||v.rows.some(r=>String(r.status).toLowerCase()==='pending'&&num(r.paid)>0))){alert('Resolve existing split payments or pending payments before changing allocations.');return false}return trialChange(id,t=>{t.splits??={};selected.forEach(v=>{let total=cents(v.balance),a=Math.round(total*o.percent/100);t.splits[key(v)]={a:o.a,b:o.b,first:a,second:total-a,total,date:today(),allocationId:uid()}})})});};
window.rfAgreement=function(id){let rr=accountRows(id),p=rr[0],v=trialMeta(rr).settlement;if(!p||!v){alert('Save a settlement offer first.');return}let old=v.agreement||{};modal('Settlement agreement', [field('creditor','Creditor legal name',old.creditor||stName(p.storeId)),field('customer','Customer legal name',old.customer||p.customer),field('amount','Agreed settlement amount',old.amount??v.amount,'number',{step:true}),field('deadline','Payment deadline',old.deadline||v.date,'date'),field('signer1','Additional signing party (optional)',old.signer1||''),field('signer2','Additional signing party (optional)',old.signer2||''),field('terms','Additional agreed terms',old.terms||'','textarea',{wide:true})],o=>{let balance=accountBalance(rr);if(!o.creditor||!o.customer||o.amount<0||cents(o.amount)>cents(balance)){alert('Check names, deadline and settlement amount.');return false}let w=window.open('','_blank');if(!w){alert('Allow pop-ups to print the agreement.');return false}if(!trialChange(id,t=>{t.settlement.agreement={...o,balance,date:today()}})){w.close();return false}w.document.write(`<!doctype html><html><head><title>Settlement Agreement</title><style>body{font:13px Arial;max-width:720px;margin:24px auto;color:#142c44}h1{border-bottom:2px solid;padding-bottom:15px}p{line-height:1.35} .sig{margin-top:22px} @media print{button{display:none}}</style></head><body><h2>REMITFORD LLC</h2><h1>Settlement Agreement</h1><p>Creditor: ${esc(o.creditor)}<br>Customer: ${esc(o.customer)}<br>Original outstanding balance: ${money(balance)}<br>Agreed settlement amount: ${money(o.amount)}<br>Payment deadline: ${esc(o.deadline||'As agreed in writing')}</p><p>The creditor agrees to accept the stated settlement amount in full satisfaction of the listed bills upon timely receipt of cleared funds. This agreement takes effect when both parties sign. Changes must be agreed in writing.</p><p>Covered invoices: ${esc(accountInvoices(rr).filter(x=>x.balance>0).map(x=>x.invoice+' ('+money(x.balance)+')').join(', '))}</p><p>Additional terms: ${esc(o.terms)}</p><div class="sig">Creditor authorized signature: _____________________ Date: __________<p>Printed name / title: __________________________________</p></div><div class="sig">Customer authorized signature: ____________________ Date: __________<p>Printed name / title: __________________________________</p></div>${[o.signer1,o.signer2].filter(Boolean).map(n=>`<div class="sig">${esc(n)} — Signature: ____________________ Date: __________<p>Printed name / capacity: ______________________________</p></div>`).join('')}<button onclick="window.print()">Print / Save as PDF</button><style>.rf-overview{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0}.rf-overview .rf-status-bar{margin:0;padding:9px}.rf-overview .rf-important,.rf-offer{background:#142c44;color:white;border-radius:8px;padding:10px}.rf-important small{color:#dce7f3}.rf-owner-grid{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.rf-owner-card{border:1px solid #9aafc4;border-top:4px solid #142c44;border-radius:8px;padding:12px;background:#f5f8fc}.rf-owner-card h2,.rf-owner-card h3{margin:3px 0}.rf-offer{margin:8px 0}@media(max-width:700px){.rf-overview,.rf-owner-grid{grid-template-columns:1fr}}</style></body></html>`);w.document.close();return true});};
function splitState(v,s){let paid=[0,0],pending=[0,0];for(let r of v.rows){if(r.splitAllocationId!==s.allocationId||!s.allocationId)continue;let i=r.splitSide===1?0:1;if(cleared(r.status))paid[i]+=cents(r.paid)+cents(r.settlementReduction);else if(String(r.status).toLowerCase()==='pending')pending[i]+=cents(r.paid)}let due=[s.first-paid[0],s.second-paid[1]];return {due,pending,ok:due.every(x=>x>=0)&&due[0]+due[1]===cents(v.balance)&&!v.rows.some(r=>String(r.status).toLowerCase()==='pending'&&num(r.paid)>0&&(!s.allocationId||r.splitAllocationId!==s.allocationId))};}
window.rfSplitState=splitState;
let prev=rfStatusHeader;rfStatusHeader=function(id,rr){return prev(id,rr)+`<div class="rf-status-bar rf-important"><div><small>Settlement paperwork</small></div><button class="light mini" onclick="rfAgreement('${esc(id)}')">Settlement Agreement</button></div>`};
})();

;

(function(){
const old=trialCase;
function scopeOptions(rr){let m=trialMeta(rr),out=[{label:'Entire account',amount:accountBalance(rr)}], names=new Map();for(const v of accountInvoices(rr)){let a=m.splits?.[String(v.rows[0].invoice||v.rows[0].id)];if(!a)continue;let st=rfSplitState(v,a);if(!st.ok)continue;[a.a,a.b].forEach((n,i)=>names.set(n,(names.get(n)||0)+st.due[i]));}for(const [n,c] of names)out.push({label:'Owner: '+n,amount:c/100});return out;}
trialCase=function(id,type){if(type!=='settlement')return old(id,type);let rr=accountRows(id),v=trialMeta(rr).settlement||{},opts=scopeOptions(rr);if(v.scope&&!opts.some(x=>x.label===v.scope))opts.push({label:v.scope,amount:NaN});modal('Settlement offer & conversation',[field('scope','Settlement applies to',v.scope||opts[0].label,'select',{options:opts.map(x=>x.label)}),field('amount','Amount offered',v.amount||0,'number',{step:true}),field('status','Status',v.status||'Offered','select',{options:['Offered','Approved','Rejected','Completed']}),field('person','Spoke with',v.person||''),field('conversationDate','Conversation date',v.conversationDate||today(),'date'),field('date','Payment deadline (optional)',v.date||'','date'),field('authorized','Creditor approved',v.authorized==='Yes'?'Yes':'No','select',{options:['No','Yes']}),field('statement','What they told me',v.statement||'','textarea',{wide:true}),field('note','My notes (optional)',v.note||'','textarea',{wide:true})],o=>{let b=opts.find(x=>x.label===o.scope)?.amount;if(!Number.isFinite(b)||num(o.amount)<0||Math.round(num(o.amount)*100)>Math.round(b*100)){alert('Offer must be within the selected balance.');return false}if(v.status==='Completed'){alert('Completed settlement cannot be edited.');return false}let plan=o.status==='Approved'?rfSettlementPlan(rr,o.scope):null;if(o.status==='Approved'){if(!plan||!plan.length){alert(rfSettlementDiagnostics(rr,o.scope));return false}if(num(o.amount)<=0){alert('Enter a settlement amount greater than zero.');return false}if(o.authorized!=='Yes'){alert('Confirm Creditor approved before approving the settlement.');return false}}if(o.status==='Completed'){alert('Complete through Pay Bills.');return false}return trialChange(id,t=>{t.settlement={...v,...o,plan,settlementId:uid(),scopeBalance:b,reduction:Math.round((b-num(o.amount))*100)/100,updated:today()};(t.history??=[]).push({date:today(),type:'settlement',note:o.scope+' · '+money(o.amount)+' · '+o.status})})});let auth=document.getElementById('f_authorized');if(auth){let check=document.createElement('input');check.type='checkbox';check.checked=auth.value==='Yes';check.style.width='auto';auth.hidden=true;auth.parentElement.appendChild(check);check.setAttribute('aria-label','Creditor approved');check.addEventListener('change',()=>{auth.value=check.checked?'Yes':'No'})}let a=document.getElementById('f_amount'),sc=document.getElementById('f_scope');if(!a||!sc)return;let box=document.createElement('div');box.className='card';a.parentElement.appendChild(box);let update=()=>{let b=opts.find(x=>x.label===sc.value)?.amount;let n=num(a.value);if(!Number.isFinite(b)){box.textContent='Selected split balance needs reconciliation before approval.';return}box.textContent='Selected balance: '+money(b)+' | Proposed reduction: '+money(Math.max(0,Math.round((b-n)*100)/100))+' | Proposed payment: '+money(n)+' (not posted)';};a.addEventListener('input',update);sc.addEventListener('change',update);update();};
let prev=rfStatusHeader;rfStatusHeader=function(id,rr){let v=trialMeta(rr).settlement||{},current=scopeOptions(rr).find(x=>x.label===v.scope)?.amount,gross=accountInvoices(rr).reduce((a,x)=>a+Math.round(x.balance*100),0)/100,net=accountBalance(rr);return prev(id,rr)+`<div class="rf-status-bar"><div><small>Balance reconciliation</small><b>Unpaid bills ${money(gross)} · Net account ${money(net)}</b><small>Credits applied to account total: ${money(gross-net)}</small></div>${v.scope?`<div><small>${esc(v.scope)} — proposed settlement</small><b>${money(v.amount)} · ${v.status==='Completed'?'Recorded reduction '+money(v.reduction):current===undefined?'Reduction unavailable — review split':'Reduction '+money(Math.max(0,Math.round((current-num(v.amount))*100)/100))}</b><small>${v.status==='Completed'?'Completed settlement':current===undefined?'Split needs reconciliation':v.status==='Approved'&&Math.round(current*100)!==Math.round(num(v.scopeBalance)*100)?'Balance changed — review and reapprove before payment':'Not posted to ledger'}</small></div>`:''}</div>`};
})();
;

(function(){
const c=x=>Math.round(num(x)*100);
window.rfSettlementDiagnostics=function(rr,scope){let issues=[],gross=0,splits=trialMeta(rr).splits||{};for(const v of accountInvoices(rr)){let p=v.rows[0],label='Bill '+(p.invoice||'(missing number; record '+p.id+')');if(v.original<0)issues.push(label+': unapplied credit '+money(-v.original));if(!v.balance)continue;gross+=c(v.balance);if(!p.invoice)issues.push(label+': missing invoice number; outstanding '+money(v.balance));let pending=v.rows.filter(r=>String(r.status).toLowerCase()==='pending'&&num(r.paid)>0).reduce((a,r)=>a+num(r.paid),0);if(pending)issues.push(label+': pending payment '+money(pending));let a=splits[String(p.invoice||p.id)];if(a){let st=rfSplitState(v,a);if(!st.ok)issues.push(label+': split balances '+money(st.due[0]/100)+' + '+money(st.due[1]/100)+'; bill balance '+money(v.balance));}}let net=c(accountBalance(rr));if(gross!==net)issues.push('Unpaid bills '+money(gross/100)+'; net account '+money(net/100)+'; difference '+money((gross-net)/100));if(!issues.length)issues.push('No payable bills found for '+scope+'.');return 'Settlement cannot be approved yet.\n\n'+issues.join('\n')+'\n\nNo balances were changed. Resolve the listed items before approval.';};
window.rfSettlementPlan=function(rr,scope){let out=[],splits=trialMeta(rr).splits||{};let gross=0;for(let v of accountInvoices(rr)){if(v.original<0)return null;if(!v.balance)continue;let p=v.rows[0],a=splits[String(p.invoice||p.id)];if(!p.invoice||v.rows.some(r=>String(r.status).toLowerCase()==='pending'&&num(r.paid)>0))return null;gross+=c(v.balance);if(a){let st=rfSplitState(v,a);if(!st.ok)return null;for(let i=0;i<2;i++){let name=i?a.b:a.a;if(st.due[i]>0&&(scope==='Entire account'||scope==='Owner: '+name))out.push({id:p.id,invoice:p.invoice,side:i+1,allocation:a.allocationId,name,due:st.due[i]});}}else if(scope==='Entire account')out.push({id:p.id,invoice:p.invoice,due:c(v.balance)});}return gross===c(accountBalance(rr))?out:null};
const oldPay=payCustomerBills;
payCustomerBills=function(id,payer){let rr=accountRows(id),v=trialMeta(rr).settlement;if(v?.status!=='Approved')return oldPay(id,payer);if(!v.plan){alert('Open Settlement Offer and save the approval again to verify the covered bills.');return}let scope=v.scope||'Entire account';if(payer!==undefined&&scope!=='Entire account'&&scope!=='Owner: '+payer)return oldPay(id,payer);if(payer===undefined){let options=['Approved settlement — '+scope];if(scope!=='Entire account'){let others=[...new Set(rfSettlementPlan(rr,'Entire account')?.map(x=>x.name||'')||[])].filter(n=>'Owner: '+n!==scope);options.push(...others.map(n=>'Other bills — '+(n||'Regular bills')))}modal('Pay Bills',[field('choice','Select payment',options[0],'select',{options})],o=>{setTimeout(()=>{if(o.choice===options[0])settle(id);else oldPay(id,o.choice.slice(14)==='Regular bills'?'':o.choice.slice(14))},0);return true});return}settle(id)};
function settle(id){let rr=accountRows(id),v=trialMeta(rr).settlement,plan=rfSettlementPlan(rr,v.scope||'Entire account');if(!plan||JSON.stringify(plan)!==JSON.stringify(v.plan)){alert('Covered balances changed. Review and reapprove the settlement.');return}let total=plan.reduce((a,x)=>a+x.due,0),amount=c(v.amount);if(amount<=0||amount>total){alert('Invalid settlement amount.');return}modal('Pay Bills · Approved settlement',[field('date','Cleared payment date',today(),'date',{required:true}),field('method','Payment method','Check','select',{options:['Check','Cash','Credit Card','ACH','Wire','Other']}),field('reference','Payment reference',''),field('notes','Notes','','textarea',{wide:true})],o=>{if(!o.date||(v.date&&o.date>v.date)||o.date>today()){alert('Payment date cannot be in the future or after an agreed deadline.');return false}if(o.reference&&db.payments.some(r=>r.reference===o.reference||r.batchReference===o.reference)){alert('Duplicate reference.');return false}let now=accountRows(id);if(JSON.stringify(rfSettlementPlan(now,v.scope||'Entire account'))!==JSON.stringify(plan)||trialMeta(now).settlement?.settlementId!==v.settlementId||trialMeta(now).settlement?.status!=='Approved'){alert('Settlement changed. Reopen Pay Bills.');return false}if(!confirm('Confirm cleared payment '+money(amount/100)+' and approved settlement credit '+money((total-amount)/100)+'?'))return false;let left=amount,remaining=total,batch=uid(),add=plan.map(x=>{let p=now.find(r=>r.id===x.id),cash=Math.min(x.due,Math.round(left*x.due/remaining));left-=cash;remaining-=x.due;return {...p,...o,id:uid(),paid:cash/100,status:'Cleared',transactionType:'PAYMENT',settlementReduction:(x.due-cash)/100,settlementId:v.settlementId,splitAllocationId:x.allocation,splitSide:x.side,splitPayer:x.name,batchId:batch,batchReference:o.reference,reference:o.reference?o.reference+' / '+x.invoice+(x.side?' / '+x.side:''):'',notes:'Approved settlement. '+o.notes}});let old=now.map(r=>r.smart),m=JSON.parse(JSON.stringify(smartMeta(now)));m.trial.settlement.status='Completed';m.trial.settlement.completedDate=o.date;[...now,...add].forEach(r=>r.smart=m);db.payments.push(...add);if(!save()){db.payments.splice(-add.length);now.forEach((r,i)=>r.smart=old[i]);return false}render();return true});let box=document.createElement('div');box.className='card';box.innerHTML=`<b>${esc(v.scope)}</b><p>Covered balance: ${money(total/100)}<br>Approved reduction: ${money((total-amount)/100)}<br><strong>Payment due: ${money(amount/100)}</strong></p><p>Record only after funds clear. Other balances are unchanged.</p>`;document.getElementById('modalBody').prepend(box);document.getElementById('modalSave').textContent='Record settlement payment · '+money(amount/100)}
})();
;

(function(){
const owners=rr=>[...new Set(Object.values(trialMeta(rr).splits||{}).flatMap(s=>[s.a,s.b]).filter(Boolean))];
const records=rr=>trialMeta(rr).ownerActions||[];
const oldNext=rfNextAction,oldWork=workAction,oldHeader=rfStatusHeader,oldRender=render;
function choose(id,fn){let rr=accountRows(id),names=owners(rr);if(!names.length)return fn('');modal('Choose owner',[field('owner','Owner',names[0],'select',{options:names})],o=>{setTimeout(()=>fn(o.owner),0);return true})}
window.rfOwnerAction=function(id,name,recordId){let rr=accountRows(id),r=records(rr).find(x=>x.id===recordId)||{},p=rr[0];if(!p)return;modal('Collection action · '+name,[field('kind','Action',r.kind||'Phone call','select',{options:['Phone call','Email','Follow-up','Payment promise','Conversation','Settlement follow-up']}),field('date','Next action date',r.date||today(),'date'),field('time','Time',r.time||'','time'),field('status','Status',r.status||'Scheduled','select',{options:['Scheduled','Completed','On hold']}),field('person','Spoke with',r.person||name),field('amount','Promised amount (optional)',r.amount||'','number',{step:true}),field('note','Conversation / notes',r.note||'','textarea',{wide:true})],o=>trialChange(id,t=>{t.ownerActions??=[];let n={...r,...o,owner:name,id:r.id||uid(),updated:new Date().toISOString()};let i=t.ownerActions.findIndex(x=>x.id===n.id);if(i<0)t.ownerActions.push(n);else t.ownerActions[i]=n;(t.ownerActionHistory??=[]).push({...n})}));};
window.rfNextAction=function(id){return choose(id,n=>n?rfOwnerAction(id,n):oldNext(id))};
workAction=function(id){return choose(id,n=>n?rfOwnerAction(id,n):oldWork(id))};
function button(id,n,r){let x=records(accountRows(id)).find(x=>x.id===r);return `<button class="light mini" data-rf-owner-action="${esc(JSON.stringify([id,n,r||'']))}">${r?'Edit Action':'Add Action'}</button>${r?`${x?.status!=='Completed'?` <button class="light mini" data-rf-action-op="${esc(JSON.stringify([id,n,r,'Completed']))}">Mark Complete</button>`:''} <button class="red mini" data-rf-action-op="${esc(JSON.stringify([id,n,r,'Deleted']))}">Delete Action</button>`:''}`}
function rows(id,rr,n){return records(rr).filter(x=>x.owner===n).sort((a,b)=>(a.status==='Completed')-(b.status==='Completed')||String(a.date+a.time).localeCompare(String(b.date+b.time))).map(x=>`<div style="margin:6px 0"><b>${esc(x.kind)} · ${esc(x.status)}</b> ${esc(x.date||'')} ${esc(x.time||'')} ${x.amount?esc(money(x.amount)):''} ${button(id,n,x.id)}<br><small>${esc(x.person||'')} ${esc(x.note||'')}</small></div>`).join('')}
rfStatusHeader=function(id,rr){let h=oldHeader(id,rr),names=owners(rr);if(!names.length)return `<div class="rf-overview">${h}</div>`;let m=trialMeta(rr),v=m.settlement||{};return `<div class="rf-overview">${h}<section class="rf-owner-grid">${names.map(n=>{let total=0,valid=true;for(let bill of accountInvoices(rr)){let a=m.splits?.[String(bill.rows[0].invoice||bill.rows[0].id)];if(!a||![a.a,a.b].includes(n))continue;let st=rfSplitState(bill,a);if(!st.ok)valid=false;else total+=(a.a===n?st.due[0]:0)+(a.b===n?st.due[1]:0)}let offer=v.scope==='Owner: '+n;return `<div class="rf-owner-card"><h3>${esc(n)}</h3><small>Allocated outstanding</small><h2>${valid?money(total/100):'Review split'}</h2>${offer?`<div class="rf-offer">Settlement · ${esc(v.status||'Offered')} · ${money(v.amount)}<br>${esc(v.note||v.notes||'')}</div>`:''}<div>${rows(id,rr,n)||'<p>No separate actions scheduled.</p>'}</div>${button(id,n)}</div>`}).join('')}</section></div>`};
document.addEventListener('click',e=>{let b=e.target.closest('[data-rf-action-op]');if(!b)return;e.preventDefault();let [id,n,r,op]=JSON.parse(b.dataset.rfActionOp),x=records(accountRows(id)).find(x=>x.id===r&&x.owner===n);if(!x)return;if(op==='Deleted'&&!confirm('Delete this action for '+n+'?'))return;trialChange(id,t=>{let i=t.ownerActions.findIndex(y=>y.id===r&&y.owner===n);if(i<0)return;let old=t.ownerActions[i];(t.ownerActionHistory??=[]).push({...old,status:op,updated:new Date().toISOString()});if(op==='Deleted')t.ownerActions.splice(i,1);else t.ownerActions[i]={...old,status:op,updated:new Date().toISOString()}})});
document.addEventListener('click',e=>{let b=e.target.closest('[data-rf-owner-action]');if(b){e.preventDefault();rfOwnerAction(...JSON.parse(b.dataset.rfOwnerAction))}});
render=function(){oldRender();if(!['dashboard','autonomous','calls','stores'].includes(page))return;let app=document.getElementById('app'),panel=app?.querySelector('#rfScheduledActions');if(!panel)return;let body=panel.querySelector('tbody'),out=[];for(let rr of accountGroups(db.payments).values()){for(let r of records(rr)){if(page==='stores'&&String(rr[0].storeId)!==String(activeStore))continue;if(r.status!=='Scheduled'||!r.date||(page==='dashboard'&&r.date>today()))continue;out.push({rr,r})}}out.sort((a,b)=>(a.r.date+a.r.time).localeCompare(b.r.date+b.r.time));if(out.length&&body){if(body.textContent.trim()==='No scheduled actions due.')body.innerHTML='';let now=new Date(),clock=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');body.insertAdjacentHTML('beforeend',out.map(({rr,r})=>{let status=r.date<today()||(r.date===today()&&r.time&&r.time<clock)?'Overdue':r.date===today()?'Today':'Upcoming';let p=rr.find(x=>x.owner1===r.owner||x.owner2===r.owner)||rr[0],phone=p.owner1===r.owner?p.owner1Phone:p.owner2===r.owner?p.owner2Phone:'';return `<tr><td><b>${esc(rr[0].customer)} · ${esc(r.owner)}</b><br>${esc(stName(p.storeId))}</td><td>${esc(phone||'')}</td><td>${esc(r.kind)}</td><td>${esc(r.date)} ${esc(r.time||'')}</td><td><span class="pill ${status==='Overdue'?'bad':'warn'}">${status}</span>${majorHold(rr)?' · HOLD — review':''}</td><td><button class="light mini" onclick="workOpen('${esc(rr[0].id)}')">Open account</button> ${button(rr[0].id,r.owner,r.id)}</td></tr>`}).join(''));let p=panel.querySelector('p');if(p)p.textContent=body.querySelectorAll('.pill.bad').length+' overdue · '+[...body.querySelectorAll('.pill')].filter(x=>x.textContent==='Today').length+' today';}};
render();
})();
;

(function(){document.addEventListener('click',e=>{let b=e.target.closest('[data-rf-regular]');if(!b)return;e.preventDefault();let [id,kind,op]=JSON.parse(b.dataset.rfRegular),rr=accountRows(id),p=rr.find(x=>x.id===id);if(!p)return;if(op==='Deleted'&&!confirm('Delete this scheduled action?'))return;let old=rr.map(x=>({nextCall:x.nextCall,nextCallTime:x.nextCallTime,workflow:x.workflow,actionAudit:x.actionAudit}));if(kind==='call'){let date=p.nextCall,time=p.nextCallTime||'';for(let x of rr){if(x.nextCall===date&&(x.nextCallTime||'')===time){x.nextCall='';x.nextCallTime=''}}}else{let w=rr.find(x=>x.workflow)?.workflow;if(!w)return;let next={...w,due:'',time:'',history:[...(w.history||[]),{date:today(),result:op,note:'Scheduled action '+op.toLowerCase()}]};rr.forEach(x=>x.workflow=next)}p.actionAudit=[...(p.actionAudit||[]),{kind,status:op,date:new Date().toISOString()}];if(!save()){rr.forEach((x,i)=>Object.assign(x,old[i]));return}render()})})();
;

(function(){const prior=render;render=function(){prior();let panel=document.getElementById('rfScheduledActions');if(!panel)return;let body=panel.querySelector('tbody');if(!body)return;let rows=[...body.querySelectorAll('tr')].filter(r=>r.cells.length===6);rows.sort((a,b)=>a.cells[3].textContent.localeCompare(b.cells[3].textContent));rows.forEach(r=>body.appendChild(r));let due=rows.filter(r=>['Today','Overdue'].includes(r.cells[4].querySelector('.pill')?.textContent));let msg=panel.querySelector('p');if(msg&&!due.length)msg.textContent='No actions scheduled for today · '+rows.filter(r=>r.cells[4].querySelector('.pill')?.textContent==='Upcoming').length+' upcoming';};render();})();
;

(function(){
const draftKey=KEY+'-oneflow-draft';
const accounts=()=>[...accountGroups(db.payments).values()].filter(r=>r.length).map(r=>r[0]);
window.rfQuickEntry=function(){let a=accounts();if(!a.length){alert('Add a customer first.');return}let labels=a.map((p,i)=>`${i+1}. ${p.customer} — ${stName(p.storeId)}`);modal('Quick entry / switch account',[field('account','Customer',labels[0],'select',{options:labels}),field('task','Action','Open account','select',{options:['Open account','Record conversation','Add bill','Payment status / Sola','Add note','Schedule action','Client report']})],o=>{let p=a[parseInt(o.account)-1];if(!p)return false;setTimeout(()=>{if(o.task==='Open account')workOpen(p.id);if(o.task==='Record conversation')rfConversation(p.id);if(o.task==='Add bill')addAccountInvoice(p.id);if(o.task==='Payment status / Sola')rfAccountPaymentRoute(p.id);if(o.task==='Add note')smartNote(p.id);if(o.task==='Schedule action')rfNextAction(p.id);if(o.task==='Client report')trialReport(p.storeId)},0);return true})};
window.rfConversation=function(id){let rr=accountRows(id),p=rr[0];if(!p)return;let names=[...new Set(Object.values(trialMeta(rr).splits||{}).flatMap(s=>[s.a,s.b]).filter(Boolean))];let choices=names.length?names:[p.owner1,p.owner2,p.contact,'Customer','Other'].filter(Boolean);let d={};try{let x=JSON.parse(window.rfTransientStorage.getItem(draftKey)||'null');if(x?.id===id)d=x.values}catch(e){};modal('Record conversation · '+p.customer,[field('person','Spoke with',d.person||choices[0],'select',{options:[...new Set(choices)]}),field('result','Result',d.result||'Spoke with customer','select',{options:['Spoke with customer','No answer','Left message','Promised payment','Settlement offer','Dispute']}),field('note','What they said',d.note||'','textarea',{wide:true}),field('personal','Personal notes',d.personal||'','textarea',{wide:true}),field('kind','Next action',d.kind||'None','select',{options:['None','Phone call','Email','Follow-up','Payment promise']}),field('date','Next action date',d.date||'','date'),field('time','Time',d.time||'','time'),field('amount','Promised amount',d.amount||'','number',{step:true})],o=>{if(o.kind!=='None'&&!o.date){alert('Choose a date for the next action.');return false}let old=rr.map(x=>({smart:x.smart,workflow:x.workflow}));let m=JSON.parse(JSON.stringify(smartMeta(rr)));m.notes??=[];m.notes.push({date:new Date().toISOString(),note:[o.person,o.result,o.note,o.personal?'Personal: '+o.personal:''].filter(Boolean).join(' | ')});m.trial??={};if(o.kind!=='None'&&names.length){(m.trial.ownerActions??=[]).push({id:uid(),owner:o.person,person:o.person,kind:o.kind,date:o.date,time:o.time,status:'Scheduled',note:o.note,amount:o.amount})}else if(o.kind!=='None'){let w=rr.find(x=>x.workflow)?.workflow||{};if(w.due&&!confirm('Replace the existing account-wide scheduled action?'))return false;rr.forEach(x=>x.workflow={...w,due:o.date,time:o.time,promise:o.kind==='Payment promise',history:[...(w.history||[]),{date:today(),result:o.kind,note:o.note}]})}rr.forEach(x=>x.smart=m);if(!save()){rr.forEach((x,i)=>Object.assign(x,old[i]));return false}try{window.rfTransientStorage.removeItem(draftKey)}catch(e){}render();return true});let body=document.getElementById('modalBody');body.addEventListener('input',()=>{let values={};body.querySelectorAll('[id^="f_"]').forEach(x=>values[x.id.slice(2)]=x.value);try{window.rfTransientStorage.setItem(draftKey,JSON.stringify({id,values}))}catch(e){} });};
const oldHeader=rfStatusHeader;rfStatusHeader=function(id,rr){return oldHeader(id,rr)+`<div class="tools"><button class="light mini" onclick="rfConversation('${esc(id)}')">Record Conversation</button></div>`};
window.rfVerifyBackup=function(){let input=document.createElement('input');input.type='file';input.accept='.json';input.onchange=async()=>{try{let b=JSON.parse(await input.files[0].text());let x=b.db||b.data||b;if(!Array.isArray(x.stores)||!Array.isArray(x.payments))throw Error('Missing stores or payments');let ids=new Set(x.stores.map(s=>s.id));let missing=x.payments.filter(p=>!ids.has(p.storeId)).length;alert(`Readable backup: ${x.stores.length} stores, ${x.payments.length} records. ${missing} records with missing store references. No data restored.`)}catch(e){alert('Backup check failed: '+e.message)}};input.click()};
const oldSettings=viewSettings;viewSettings=function(){return oldSettings()+`<details class="card"><summary>Verify backup file</summary><p>Check JSON structure and store references without restoring.</p><button class="light" onclick="rfVerifyBackup()">Check backup</button></details>`};
const prior=render;render=function(){prior();let app=document.getElementById('app');if(!app)return;let bar=document.createElement('div');bar.className='tools';bar.style.marginBottom='8px';bar.innerHTML='<button class="light mini" onclick="rfQuickEntry()">Quick entry / switch account · Alt+Q</button>';app.prepend(bar)};
document.addEventListener('keydown',e=>{if(e.altKey&&e.key.toLowerCase()==='q'){e.preventDefault();if(!document.getElementById('modalbg').classList.contains('show'))rfQuickEntry()}});render();
})();
;

(function(){
const copy=x=>JSON.parse(JSON.stringify(x)), cents=x=>Math.round(Number(x)*100), key=KEY+'-executive-undo';
let baseline=copy(db), undo=null, last=null;try{undo=JSON.parse(window.rfTransientStorage.getItem(key)||'null');last=window.rfTransientStorage.getItem(KEY+'-last-account')}catch(e){}
const groups=()=>[...accountGroups(db.payments).values()].filter(r=>r.length);
function audit(data=db){let issues=[],ids=new Set(),stores=new Set(data.stores.map(s=>s.id));for(let p of data.payments){if(ids.has(p.id))issues.push('Duplicate record ID: '+p.id);ids.add(p.id);if(!stores.has(p.storeId))issues.push('Missing client: '+p.customer);for(let k of ['owed','paid','settlementReduction'])if(p[k]!=null&&p[k]!==''&&!Number.isFinite(Number(p[k])))issues.push('Invalid '+k+': '+p.customer+' / '+p.invoice)}if(data!==db)return issues;for(let rr of groups()){let p=rr[0],splits=trialMeta(rr).splits||{}, label=p.customer+' / '+stName(p.storeId);for(let v of accountInvoices(rr)){if(v.original>=0&&cents(v.paid+v.settlementReduction)>cents(v.original))issues.push(label+' — overallocated bill '+v.invoice);let s=splits[String(v.rows[0].invoice||v.rows[0].id)];if(s&&!rfSplitState(v,s).ok)issues.push(label+' — split mismatch '+v.invoice)}let s=trialMeta(rr).settlement;if(s?.status==='Approved'&&JSON.stringify(rfSettlementPlan(rr,s.scope||'Entire account'))!==JSON.stringify(s.plan))issues.push(label+' — approved settlement requires review');}return issues;}
window.rfExecutiveAudit=function(){let a=audit();modal('Financial verification',[field('results','Read-only findings',a.join('\n')||'No discrepancies found by the implemented checks. Bank balances are not verified.','textarea',{wide:true})],()=>true);document.getElementById('f_results').readOnly=true};
const oldSave=save;save=function(){let before=baseline;let oldIssues=new Set(audit(before));let structural=audit(db).filter(x=>/^(Duplicate record ID|Missing client|Invalid )/.test(x)&&!oldIssues.has(x));if(structural.length){alert('Save blocked: '+structural.join('\n'));return false}if(!oldSave())return false;baseline=copy(db);if(JSON.stringify(before)!==JSON.stringify(db)){undo={before,after:baseline,date:new Date().toISOString()};try{window.rfTransientStorage.setItem(key,JSON.stringify(undo))}catch(e){console.warn('Recovery snapshot not persisted',e)}}return true};
window.rfUndoLast=function(){if(!undo||JSON.stringify(db)!==JSON.stringify(undo.after)){alert('No matching last-save snapshot.');return}if(!confirm('Restore all database records to immediately before the last save? Document attachment files are not restored.'))return;let current=db;db=copy(undo.before);if(!oldSave()){db=current;return}baseline=copy(db);undo=null;try{window.rfTransientStorage.removeItem(key)}catch(e){}render()};
const oldOpen=workOpen;workOpen=function(id){last=id;try{window.rfTransientStorage.setItem(KEY+'-last-account',id)}catch(e){}return oldOpen(id)};
window.rfExecutiveSearch=function(){modal('Find customer',[field('query','Name, owner, phone, invoice or amount','')],o=>{let q=o.query.trim().toLowerCase();if(!q)return false;let found=groups().filter(rr=>rr.some(p=>['customer','owner1','owner2','phone','phone2','email','invoice','owed','paid'].some(k=>String(p[k]??'').toLowerCase().includes(q))));if(!found.length){alert('No matching accounts.');return false}setTimeout(()=>{let labels=found.map((r,i)=>`${i+1}. ${r[0].customer} — ${stName(r[0].storeId)} — ${money(accountBalance(r))}`);modal('Matching accounts',[field('account','Open account',labels[0],'select',{options:labels})],v=>{setTimeout(()=>workOpen(found[labels.indexOf(v.account)][0].id),0);return true})},0);return true})};
window.rfExecutiveClose=function(){let date=today(), rows=db.payments.filter(p=>cleared(p.status)&&String(p.date).slice(0,10)===date), amount=rows.reduce((n,p)=>n+num(p.paid),0), issues=audit();modal('Daily closing — '+date,[field('summary','Recorded cleared activity',`Collections: ${money(amount)}\nPayment records: ${rows.length}\nVerification findings: ${issues.length}\n\n${issues.join('\n')}\n\nReview bank funds separately.`, 'textarea',{wide:true})],()=>true);document.getElementById('f_summary').readOnly=true};
const prior=render;render=function(){prior();let app=document.getElementById('app');if(!app)return;if(page==='dashboard'){let issues=audit(),bar=document.createElement('section');bar.className='card executive-bar';bar.innerHTML=`<div><h2>Working day</h2><p>${issues.length?esc(issues.length+' financial findings to review'):'No findings in automated record checks'}</p></div><div class="tools"><button class="light mini" onclick="rfExecutiveSearch()">Find account</button>${last&&db.payments.some(p=>p.id===last)?'<button class="light mini" id="rfResume">Resume account</button>':''}<button class="light mini" onclick="rfExecutiveAudit()">Verify balances</button><button class="light mini" onclick="rfExecutiveClose()">Daily closing</button></div>`;app.prepend(bar);bar.querySelector('#rfResume')?.addEventListener('click',()=>workOpen(last));}if(page==='settings'){let d=document.createElement('details');d.className='card';d.innerHTML='<summary>Financial verification & last-save recovery</summary><p>Review discrepancies or restore the last database save. Attachment files are not included.</p><button class="light" onclick="rfExecutiveAudit()">Verify records</button> <button class="light" onclick="rfUndoLast()">Undo last save</button>';app.append(d)}};render();
})();
;

(function(){
'use strict';
const key=KEY+'-verified-recovery';
function inspect(data){const findings=[];const ids=new Set();const stores=new Set(data.stores.map(s=>String(s.id)));for(const p of data.payments){if(!p.id||ids.has(String(p.id)))findings.push('Missing or duplicate record ID: '+String(p.id));ids.add(String(p.id));if(!stores.has(String(p.storeId)))findings.push('Missing client: '+p.customer);for(const k of ['owed','paid','settlementReduction'])if(p[k]!=null&&p[k]!==''&&!Number.isFinite(Number(p[k])))findings.push('Invalid '+k+' for '+p.customer);for(const k of ['nextCall','invoiceDate','dueDate'])if(p[k]&& !Number.isFinite(Date.parse(p[k])))findings.push('Unrecognized '+k+' for '+p.customer);}
return findings;}
window.rfProfessionalCheck=function(){let findings=inspect(db);for(const rr of accountGroups(db.payments).values()){for(const v of accountInvoices(rr)){if(v.original>=0&&Math.round((v.paid+v.settlementReduction-v.original)*100)>0)findings.push('Overallocated bill: '+rr[0].customer+' / '+v.invoice);let s=trialMeta(rr).splits?.[String(v.rows[0].invoice||v.rows[0].id)];if(s&&!rfSplitState(v,s).ok)findings.push('Split mismatch: '+rr[0].customer+' / '+v.invoice);}}let stored='Not verified';try{stored=JSON.stringify(JSON.parse(window.rfTransientStorage.getItem(KEY)))===JSON.stringify(db)?'Matches saved records':'Current records differ from saved storage'}catch(e){}modal('System verification',[field('report','Read-only report',`Saved storage: ${stored}\nClients: ${db.stores.length}\nRecords: ${db.payments.length}\nFindings: ${findings.length}\n\n${findings.join('\n')||'No findings in these checks.'}\n\nBank balances, attachment contents and historical commission rates are not verified.`, 'textarea',{wide:true})],()=>true);document.getElementById('f_report').readOnly=true;};
function snapshot(){try{let raw=window.rfTransientStorage.getItem(KEY);if(!raw)return;let data=JSON.parse(raw);if(!Array.isArray(data.stores)||!Array.isArray(data.payments))return;let previous=JSON.parse(window.rfTransientStorage.getItem(key)||'null');if(previous?.date===workDate(0))return;window.rfTransientStorage.setItem(key,JSON.stringify({date:workDate(0),data}));}catch(e){console.warn('Daily recovery copy unavailable',e)}}
window.rfRecoveryExport=function(){try{let s=JSON.parse(window.rfTransientStorage.getItem(key)||'null');if(!s)throw Error('No daily recovery copy yet. Save your records first.');dl('Remitford_Recovery_'+s.date+'.json',JSON.stringify(s.data,null,2));}catch(e){alert(e.message)}};
const priorSave=save;save=function(){snapshot();return priorSave.apply(this,arguments)};snapshot();
const priorRender=render;render=function(){priorRender();if(page==='settings'){let app=document.getElementById('app');let section=document.createElement('details');section.className='card';section.innerHTML='<summary>System verification and recovery</summary><p>Check saved records, export the daily recovery copy or make a complete backup including attachments. Recovery copies are local and do not include attachments.</p><div class="tools"><button class="light" onclick="rfProfessionalCheck()">Run verification</button><button class="light" onclick="rfRecoveryExport()">Export daily recovery copy</button><button class="light" onclick="exportBackup()">Complete backup</button></div>';app?.append(section)}};render();
})();

;
function rfMountUsers(root){
        root.innerHTML='<p>Assign access to an existing staff login. Create new authentication accounts in the Supabase dashboard first.</p><form id="rfCloudWorker"><label>Email <input name="email" type="email" required></label><label>Name <input name="name" required></label><label>Store <select name="store"></select></label><label><input type="checkbox" name="active" checked> Active</label><label><input type="checkbox" name="view" checked> View</label><label><input type="checkbox" name="add"> Add</label><label><input type="checkbox" name="edit"> Edit</label><label><input type="checkbox" name="delete"> Delete</label><button class="primary">Save permissions</button></form><p role="status"></p>';
        const f=root.querySelector('form'),m=root.querySelector('[role="status"]');
        db.stores.forEach(s=>f.elements.store.add(new Option(s.name,s.id)));
        f.onsubmit=async e=>{e.preventDefault();try{m.textContent=await rfCloudManageUser({email:f.elements.email.value,name:f.elements.name.value,store:f.elements.store.value,active:f.elements.active.checked,view:f.elements.view.checked,add:f.elements.add.checked,edit:f.elements.edit.checked,delete:f.elements.delete.checked})}catch(err){m.textContent=err.message}};
        }
        (function(){const previous=render;render=function(){if(page!=='manageusers'){previous();return;}navRender();setHeader('Manage Users','Administrator · Manage accounts and access.','');const app=document.getElementById('app');app.innerHTML='<div id="rfUserContent"></div>';rfMountUsers(app.firstElementChild);};render();})();
;

(()=>{
const rx=/(?<![\w\d])(?:\+?1[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]?\d{3}[ .-]?\d{4}(?![\w\d])/g;
function decorate(){for(const root of document.querySelectorAll('#app,.modalbg.show,.rf-account-dialog')){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const nodes=[];while(w.nextNode())nodes.push(w.currentNode);for(const n of nodes){const e=n.parentElement;if(!e||e.closest('#rfVPanel,#rfVHistory,.rf-call-processed,a,button,input,textarea,select,script,style,.receipt,.rf-fixed-call,[contenteditable]'))continue;const t=n.nodeValue;const matches=[...t.matchAll(rx)];if(!matches.length)continue;const cell=e.closest('td');const header=cell?.closest('table')?.querySelectorAll('thead th, tr:first-child th')[cell.cellIndex];const context=(e.parentElement?.textContent||'').slice(0,250);if(!/phone|telephone|mobile|cell|whatsapp/i.test((header?.textContent||'')+' '+context)&&!/^\s*(?:\+?1[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]?\d{3}[ .-]?\d{4}\s*$/.test(t))continue;if(n.nextSibling?.classList?.contains('rf-fixed-call'))continue;let f=document.createDocumentFragment(),pos=0;for(const m of matches){let end=m.index+m[0].length;f.append(document.createTextNode(t.slice(pos,end)));let digits=m[0].replace(/\D/g,'');if(digits.length===10)digits='1'+digits;const a=document.createElement('a');a.className='rf-fixed-call';a.href='#';a.dataset.rfDial='+'+digits;a.target='_self';a.textContent='☎ Call';a.title='Call '+m[0]+' using Google Voice';a.addEventListener('click',ev=>ev.stopPropagation());f.append(a);pos=end;}f.append(document.createTextNode(t.slice(pos)));const wrap=document.createElement('span');wrap.className='rf-call-processed';wrap.append(f);n.replaceWith(wrap);}}}
let pending=false;const schedule=()=>{if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;decorate()})}};new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});schedule();
window.rfOneClickUpdate=()=>{if(document.getElementById('rfDirectUpdate'))return;const d=document.createElement('dialog');d.id='rfDirectUpdate';d.style.cssText='border:1px solid #ccd6e0;border-radius:12px;padding:24px;width:min(520px,90vw);color:#142c44';d.innerHTML='<h2>Software Update</h2><p>Select a trusted Remitford HTML update directly from Downloads.</p><input type="file" accept=".html" id="rfDirectFile"><p id="rfDirectStatus" role="status"></p><button class="primary" id="rfDirectInstall">Install update</button> <button class="light" id="rfDirectClose">Close</button>';document.body.append(d);d.addEventListener('close',()=>d.remove());d.querySelector('#rfDirectClose').onclick=()=>d.close();d.querySelector('#rfDirectInstall').onclick=async()=>{const f=d.querySelector('input').files[0],msg=d.querySelector('#rfDirectStatus'),b=d.querySelector('#rfDirectInstall');if(!f||f.size>12000000){msg.textContent='Choose a compatible HTML file under 12 MB.';return}if(!confirm('Close other editing sessions before installing. Continue?'))return;b.disabled=true;try{const content=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(f)});throw Error('Online software updates are managed centrally.');const r={ok:false},x={};if(!r.ok)throw Error(x.error||'Update failed');location.reload()}catch(e){msg.textContent=e.message;b.disabled=false}};d.showModal()};
})();;

const rfLine='(347) 709-1521';
function rfSlot(url){
 try{
  const u=new URL(url);
  if(u.origin!=='https://voice.google.com'||u.username||u.password)return '';
  return u.pathname.match(/^\/u\/(\d{1,3})(?:\/|$)/)?.[1]||'';
 }catch{return ''}
}
function rfVoiceStorageKey(sid=''){const st=sid?store(sid):null;return st?.rfVoiceMode==='STORE'?'rf.storeVoice.slot.v1.'+String(st.id):'rf.sharedVoice.slot.v1'}
function rfVoiceExpected(sid=''){const st=sid?store(sid):null;return st?.rfVoiceMode==='STORE'?String(st.rfVoiceNumber||''):rfLine;}
function rfVoiceBase(sid=''){
 let slot='';
 try{slot=localStorage.getItem(rfVoiceStorageKey(sid))}catch{}
 return /^\d{1,3}$/.test(slot)?'https://voice.google.com/u/'+slot:'';
}
function rfAccountContext(el){const id=el?.closest('[data-rf-account]')?.dataset.rfAccount||'';if(!id)return null;const p=accountRows(id)[0];return p?{id,storeId:p.storeId}:null;}
function rfPickVoiceCustomer(phone,sid,go){
 const groups=[...accountGroups(db.payments).values()].filter(g=>!sid||String(g[0].storeId)===String(sid));
 const matches=[...(rfVIndex(groups).lookup.get(rfVNumber(phone))||[])];
 if(!matches.length)return false;
 if(matches.length===1){go(matches[0][0].id);return true}
 const d=document.createElement('dialog');d.className='rf-mail-dialog';
 d.innerHTML='<h2>Who is this for?</h2><p>Several customers share this number. Choose the record for the log.</p><select aria-label="Customer"></select><button class="primary">Continue</button><button class="light">Cancel</button>';
 const sel=d.querySelector('select');sel.add(new Option('Choose customer',''));
 for(const [p] of matches)sel.add(new Option([stName(p.storeId),p.customer,p.account].filter(Boolean).join(' · '),p.id));
 const [ok,cancel]=d.querySelectorAll('button');
 ok.onclick=()=>{if(!sel.value)return;d.close();go(sel.value)};
 cancel.onclick=()=>d.close();d.onclose=()=>d.remove();document.body.append(d);d.showModal();
 return true;
}
function rfVoiceMatch(number,sid){
 const groups=[...accountGroups(db.payments).values()].filter(g=>!sid||String(g[0].storeId)===String(sid));
 return rfVIndex(groups).resolve({phone:rfVNumber(number)})?.[0];
}
(()=>{
function setupVoice(next,sid=''){
 const expected=rfVoiceExpected(sid),st=sid?store(sid):null;if(st?.rfVoiceMode==='STORE'&&!expected)return rfStoreVoiceSettings(sid);
 const d=dialog(st?.rfVoiceMode==='STORE'?'Google Voice · '+st.name:'Shared Google Voice');
 const info=document.createElement('p');
 info.textContent='Choose the Google account showing '+expected+' in Voice settings. Copy its address from the browser and paste it below. This choice is remembered in this browser for '+(st?.rfVoiceMode==='STORE'?st.name:'stores using the shared number')+'. Repeat if the order of your Google sign-ins changes.';
 d.append(info);
 button(d,'Open Voice settings',()=>window.open('https://voice.google.com/settings','_blank','noopener'));
 const field=control(d,'Voice settings link');
 field.placeholder='https://voice.google.com/u/…/settings';
 button(d,'Use this account',()=>{
  const slot=rfSlot(field.value.trim());
  if(!slot)return alert('Paste the Google Voice address containing /u/ and the account number.');
  if(!confirm('Does this Google Voice account show '+expected+'?'))return;
  try{localStorage.setItem(rfVoiceStorageKey(sid),slot)}catch{return alert('Allow browser storage to remember the Voice account.')}
  d.close();if(typeof next==='function')next();else if(page==='connections')render();
 });
 button(d,'Cancel',()=>d.close());d.showModal();
}
window.rfSetupVoice=setupVoice;
function voicePicker(number='',preferredStore='',id=''){
 if(window.rfReadOnly)return;
 const sid=id?(accountRows(id)[0]?.storeId||preferredStore):preferredStore;
 const phone=rfVoiceRecipient(number);
 if(number&&!phone)return alert('Check the customer phone number.');
 if(!rfVoiceBase(sid))return setupVoice(()=>voicePicker(number,preferredStore,id),sid);
 if(!phone)return window.rfVoiceWindow(rfVoiceBase(sid)+'/calls');
 if(!id&&rfPickVoiceCustomer(phone,preferredStore,target=>voicePicker(number,preferredStore,target)))return;
 if(id){const base=rfVoiceBase(sid);const w=window.rfVoiceWindow(base+'/calls?a=nc,'+encodeURIComponent(phone));if(!w)return alert('Allow pop-ups for Remitford to open Google Voice.');rfStartContact(id,'Call',phone);return;}
 const d=dialog('Call '+phone);
 const note=document.createElement('p');note.textContent='Check that Google Voice shows '+rfVoiceExpected(sid)+' before calling.';d.append(note);
 button(d,'Open call',()=>{
  const base=rfVoiceBase(sid);if(!base)return alert('Choose your Voice account again.');
  const w=window.rfVoiceWindow(base+'/calls?a=nc,'+encodeURIComponent(phone));
  if(!w)return alert('Allow pop-ups for Remitford.');
  d.close();
  const target=id||rfVoiceMatch(phone,preferredStore)?.id;
  rfStartContact(target,'Call',phone);
 });
 button(d,'Change account',()=>{d.close();setupVoice(()=>voicePicker(number,preferredStore,id),sid)});
 button(d,'Cancel',()=>d.close());d.showModal();
}
window.rfOpenGoogleVoiceCall=voicePicker;
window.rfConfirmVoiceCall=voicePicker;
document.addEventListener('click',e=>{const a=e.target.closest('a[data-rf-dial]');if(!a)return;e.preventDefault();e.stopImmediatePropagation();const n=a.dataset.rfDial,ctx=rfAccountContext(a);voicePicker(n||'',ctx?.storeId||'',ctx?.id||'')},true);
const valid=x=>/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(x||'');
function dialog(title){let d=document.createElement('dialog');d.className='rf-mail-dialog';let h=document.createElement('h2');h.textContent=title;d.append(h);document.body.append(d);d.addEventListener('close',()=>d.remove());return d}
function control(d,label,type='input'){let l=document.createElement('label');l.textContent=label;let x=document.createElement(type);l.append(x);d.append(l);return x}
function button(d,label,fn){let b=document.createElement('button');b.className='light';b.type='button';b.textContent=label;b.onclick=fn;d.append(b);return b}
const mailConnections=new Map();
window.rfCompanyEmailSettings=()=>{let d=dialog('Company phone & email settings'),sel=control(d,'Company','select');for(let s of db.stores)sel.add(new Option(s.name,s.id));let addr=control(d,'Outgoing email address');addr.type='email';let provider=control(d,'Email provider','select');for(let v of ['Gmail / Google Workspace','Microsoft Outlook / Microsoft 365','Other / custom SMTP'])provider.add(new Option(v,v));let host=control(d,'SMTP server'),port=control(d,'SMTP port','select');port.add(new Option('587 — STARTTLS','587'));port.add(new Option('465 — TLS','465'));let user=control(d,'SMTP username'),pw=control(d,'App password');pw.type='password';pw.autocomplete='off';let note=document.createElement('p');note.textContent='Connection is remembered in this open Remitford page only. Passwords are not saved to records.';d.append(note);function defaults(){host.value=provider.value.startsWith('Gmail')?'smtp.gmail.com':provider.value.startsWith('Microsoft')?'smtp.office365.com':'';user.value=addr.value}function load(){let s=store(sel.value),c=mailConnections.get(sel.value);addr.value=s?.rfEmail?.address||s?.email||'';provider.value=s?.rfEmail?.provider||'Gmail / Google Workspace';defaults();if(c){host.value=c.host;port.value=c.port;user.value=c.username}pw.value=''}sel.onchange=load;provider.onchange=defaults;addr.onchange=()=>{user.value=addr.value};load();button(d,'Save connection',()=>{let s=store(sel.value);if(!s||!valid(addr.value.trim())||!host.value.trim()||!user.value.trim()||!pw.value)return alert('Complete the authorized email connection.');let old=s.rfEmail;s.rfEmail={address:addr.value.trim(),provider:provider.value};if(!save()){s.rfEmail=old;return}mailConnections.set(sel.value,{address:s.rfEmail.address,host:host.value.trim(),port:port.value,username:user.value.trim(),password:pw.value});pw.value='';d.close();render();alert('Connection settings saved for this open page. Actual delivery is checked when sending.')});button(d,'Close',()=>d.close());d.showModal()};
window.rfComposeCompany=(sid,to='',subject='',body='')=>{let d=dialog('Send email'),sel=control(d,'Sending company','select');for(let s of db.stores)sel.add(new Option(s.name,s.id));if(sid!=null)sel.value=String(sid);else if(db.stores.length!==1)sel.selectedIndex=-1;let from=control(d,'From');from.readOnly=true;let recipient=control(d,'To');recipient.type='email';recipient.value=to||'';let sub=control(d,'Subject');sub.value=subject;let msg=control(d,'Message','textarea');msg.rows=8;msg.value=body;function load(){from.value=store(sel.value)?.rfEmail?.address||'Not configured'}sel.onchange=load;load();let note=document.createElement('p');d.append(note);let send=button(d,'Send email',async()=>{let cfg=store(sel.value)?.rfEmail,c=mailConnections.get(sel.value);if(!cfg||!c||c.address!==cfg.address){note.textContent='Set up this company connection in Company Email first.';return}if(!valid(recipient.value.trim()))return alert('Enter a valid recipient.');send.disabled=true;try{throw Error('Direct email delivery is not configured for the online server.');let r={ok:false},x={};if(!r.ok)throw Error(x.error||'Send failed');alert('Accepted by mail server from '+x.sender);d.close()}catch(e){note.textContent=e.message;send.disabled=false}});button(d,'Close',()=>d.close());d.showModal()};

let queued=false;function decorate(){queued=false;for(let root of document.querySelectorAll('#app,.modalbg.show,.rf-account-dialog')){let w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];while(w.nextNode())nodes.push(w.currentNode);for(let n of nodes){let p=n.parentElement;if(!p||p.closest('a,button,input,textarea,select,script,style,.receipt,.rf-mail-mark'))continue;let t=n.nodeValue,rx=/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,matches=[...t.matchAll(rx)];if(!matches.length)continue;let wrap=document.createElement('span');wrap.className='rf-mail-mark';let pos=0;for(let m of matches){let end=m.index+m[0].length;wrap.append(document.createTextNode(t.slice(pos,end)));let b=document.createElement('button');b.type='button';b.className='rf-email-link';b.textContent='Email';b.onclick=e=>{e.stopPropagation();const ctx=rfAccountContext(b);if(ctx){rfDraftMessage(ctx.id,'email',undefined,m[0]);return}let candidates=[...new Set(db.payments.filter(x=>[x.email,x.owner1Email,x.owner2Email].some(v=>String(v||'').toLowerCase()===m[0].toLowerCase())).map(x=>String(x.storeId)))];rfEmailForAddress(m[0],candidates.length===1?candidates[0]:null)};wrap.append(b);pos=end}wrap.append(document.createTextNode(t.slice(pos)));n.replaceWith(wrap)}}}function schedule(){if(!queued){queued=true;requestAnimationFrame(decorate)}}new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});navRender();schedule();
})();
;

(function(){
 const previousNav=navRender, previousRender=render;
 const settingLabels=new Set(['Backup & Settings','Settings','Manage Users','Software Update','Phone & Email Settings','Google Voice']);
 navRender=function(){previousNav();const nav=document.getElementById('nav');if(!nav)return;for(const b of [...nav.querySelectorAll('button')])if(settingLabels.has(b.textContent.trim()))b.remove();const b=document.createElement('button');b.textContent='Settings';b.className=['settings','manageusers','updates'].includes(page)?'active':'';b.onclick=()=>switchPage('settings');nav.append(b);};
 function fold(title){const d=document.createElement('details');d.className='card clean-fold';const h=document.createElement('summary');h.textContent=title;d.append(h);return d;}
 function action(root,label,fn){const b=document.createElement('button');b.type='button';b.className='light';b.textContent=label;b.onclick=fn;root.append(b);}
 render=function(){previousRender();if(page!=='settings')return;const app=document.getElementById('app');if(!app)return;const original=[...app.children];
 document.getElementById('pageTitle').textContent='Settings';document.getElementById('subtitle').textContent='Manage all Remitford settings in one place.';document.getElementById('topactions').replaceChildren();

 const users=fold('Users & Permissions');const root=document.createElement('div');users.append(root);let mounted=false;users.addEventListener('toggle',()=>{if(users.open&&!mounted){mounted=true;try{rfMountUsers(root)}catch(e){root.textContent=e.message;mounted=false;}}});
 app.prepend(users);
 for(const el of original){if(el.tagName==='DETAILS'){el.open=false;continue;}if(el.classList.contains('grid2')){for(const child of [...el.children]){const d=fold(child.querySelector('h2')?.textContent||'Backup & Import');el.before(d);d.append(child);}el.remove();}else{const d=fold(el.querySelector('h2')?.textContent||'Additional settings');el.before(d);d.append(el);}}
 navRender();};
 render();
})();
;
(()=>{
const norm=x=>String(x||'').replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'');
function compose(number){const d=document.createElement('dialog');d.className='rf-mail-dialog';const h=document.createElement('h2');h.textContent='Send text';d.append(h);const mode=document.createElement('p');mode.textContent='Google Voice uses one dedicated side window. Keep Remitford open.';d.append(mode);function field(label,tag){const l=document.createElement('label');l.textContent=label;const e=document.createElement(tag);l.append(e);d.append(l);return e}const company=field('Sending company','select');company.add(new Option('Select company',''));for(const st of db.stores)company.add(new Option(st.name,st.id));const ids=[...new Set(db.payments.filter(x=>Object.entries(x).some(([k,v])=>/phone|mobile|cell/i.test(k)&&norm(v)===norm(number))).map(x=>String(x.storeId)))];if(ids.length===1)company.value=ids[0];else if(db.stores.length===1)company.value=String(db.stores[0].id);const to=field('To','input');to.value=number;to.readOnly=true;const msg=field('Message','textarea');msg.rows=5;const language=field('Language','select');language.add(new Option('English','en'));language.add(new Option('American Yiddish · אידיש','yi'));const updateTemplate=()=>{const st=db.stores.find(x=>String(x.id)===company.value);const name=st?.name||'the company';msg.value=language.value==='yi'?'א גוטן, דאס איז '+name+'. ביטע פארבינדט זיך מיט אונז וועגן אייער קאנטע. א דאנק.':'Hello, this is '+name+'. Please contact us regarding your account. Thank you.';msg.dir=language.value==='yi'?'rtl':'ltr'};language.onchange=updateTemplate;company.addEventListener('change',updateTemplate);updateTemplate();const note=document.createElement('p');d.append(note);note.textContent='Company Voice line '+rfVoiceExpected(company.value);company.addEventListener('change',()=>{note.textContent='Company Voice line '+rfVoiceExpected(company.value)});function btn(label,fn){const b=document.createElement('button');b.type='button';b.className='light';b.textContent=label;b.onclick=fn;d.append(b)}btn('Copy & open Google Voice',async()=>{if(!company.value)return alert('Select company.');await rfCopyAndOpenVoice(msg,number,note,d,rfVoiceMatch(number,company.value)?.id,company.value)});btn('Close',()=>d.close());document.body.append(d);d.addEventListener('close',()=>d.remove());d.showModal()}
let pending=false;function decorate(){pending=false;for(const a of document.querySelectorAll('a[data-rf-dial]')){if(a.dataset.rfTextAdded)continue;const n=a.dataset.rfDial;if(!n||norm(n).length!==10)continue;a.dataset.rfTextAdded='1';const b=document.createElement('button');b.type='button';b.className='light rf-text-link';b.style.cssText='font-size:11px;padding:3px 6px;margin-left:4px';b.textContent='Text';b.onclick=e=>{e.preventDefault();e.stopPropagation();const ctx=rfAccountContext(a);if(ctx){rfDraftMessage(ctx.id,'text',n);return}if(!rfPickVoiceCustomer(n,'',id=>rfDraftMessage(id,'text',n)))compose(n)};a.after(b)}}function schedule(){if(!pending){pending=true;requestAnimationFrame(decorate)}}new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});schedule();})();;

const rfVoiceTabs=new Map();
window.rfVoiceWindow=url=>{
 const slot=rfSlot(url);if(!slot)return null;
 const route=new URL(url);if(!/^\/u\/\d{1,3}\/(calls|messages)(?:\/|$)/.test(route.pathname))return null;
 let entry=rfVoiceTabs.get(slot);
 if(entry&&!entry.tab.closed){try{if(entry.url!==url){entry.tab.location.href=url;entry.url=url}entry.tab.focus();return entry.tab}catch(e){rfVoiceTabs.delete(slot)}}
 const w=window.open(url,'RemitfordGoogleVoice_'+slot);if(w){try{w.opener=null;w.focus()}catch{}rfVoiceTabs.set(slot,{tab:w,url})}return w;
};
window.rfVoiceWindow=url=>{
 const slot=rfSlot(url);if(!slot)return null;
 const tab=window.open(url,'RemitfordGoogleVoice_'+slot);
 if(!tab){alert('Your browser blocked Google Voice. Allow pop-ups for Remitford and try again.');return null}
 try{tab.opener=null;tab.focus()}catch{}return tab;
};
window.rfOneClickUpdate=()=>location.reload();
(function(){
 let bar=document.createElement('div');
 bar.style.cssText='position:fixed;bottom:12px;right:14px;background:#142c44;color:white;padding:8px 12px;border-radius:10px;box-shadow:0 4px 16px #142c4440;z-index:99999;font:12px Arial;display:flex;align-items:center;gap:10px;max-width:95vw';
 let dot=document.createElement('span');dot.textContent='●';dot.style.color='#7be1ad';
 let msg=document.createElement('span');msg.textContent='Online';
 let btn=document.createElement('button');btn.textContent='Refresh';btn.title='Load the latest shared records';btn.style.cssText='background:#355774;border:0;border-radius:6px;color:white;padding:5px 9px;cursor:pointer';
 btn.onclick=()=>{if(confirm('Refresh now? Unsaved edits will be lost.'))location.reload()};
 bar.append(dot,msg,btn);document.body.append(bar);
 let lastInteraction=Date.now(),pendingRevision=null;
 ['pointerdown','keydown','input'].forEach(ev=>document.addEventListener(ev,()=>lastInteraction=Date.now(),{passive:true}));
 function safeToReload(){
  const el=document.activeElement,editing=el&&['INPUT','TEXTAREA','SELECT'].includes(el.tagName);
  const modal=document.querySelector('.modalbg.show,[role="dialog"][aria-modal="true"]');
  return !editing&&!modal&&Date.now()-lastInteraction>45000&&!window.rfCloudWriteFailed;
 }
 setInterval(async()=>{
  try{
   const x=await rfCloudRefresh();
   if(window.rfCloudWriteFailed){msg.textContent='Save failed';dot.style.color='#ffb2b2';btn.hidden=false;return}
   if(x.revision!==window.rfRevision){
    pendingRevision=x.revision;
    if(safeToReload()){location.reload();return}
    msg.textContent='Updates ready';dot.style.color='#ffdb8a';btn.hidden=false;
   }else{pendingRevision=null;msg.textContent='Online';dot.style.color='#7be1ad';btn.hidden=true}
  }catch(e){msg.textContent='Offline — changes unavailable';dot.style.color='#ffb2b2';btn.hidden=false}
 },15000);
 btn.hidden=true;
})();


const rfProviders=['DonorFuse','QuickBooks Online','Square','Clover','Xero','FreshBooks','Zoho Books','Stripe','Shopify','Sage','Custom / Other'];
function rfSafeLink(value){
 try{const u=new URL(String(value||''));return u.protocol==='https:'?u.href:''}catch(e){return ''}
}


function rfUploadClientLogo(storeId){
 const input=document.createElement('input');input.type='file';input.accept='image/png,image/jpeg,image/webp';
 input.onchange=()=>{const file=input.files[0];if(!file)return;if(file.size>4000000){alert('Logo must be under 4 MB');return}
 const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{
 const canvas=document.createElement('canvas');const ratio=Math.min(1,650/img.width,220/img.height);
 canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));
 canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
 const data=canvas.toDataURL('image/webp',0.65);
 if(data.length>80000){alert('Please choose a simpler or smaller logo.');return}
 const client=store(storeId);if(!client)return;client.logo=data;save();render();alert('Company logo saved.');
 };img.src=reader.result};reader.readAsDataURL(file)};input.click();
}
function rfSendStatement(id,channel){
 const rr=accountRows(id),p=rr[0];if(!p)return;
 const inv=accountInvoices(rr),company=stName(p.storeId)||'Company';
 const detail=inv.map(x=>'Invoice '+x.invoice+(x.invoiceDate?' ('+x.invoiceDate+')':'')+': original '+money(x.original)+', paid '+money(x.paid)+', balance '+money(x.balance)).join('\\n');
 const body='Hello '+(p.customer||'')+',\\n\\nHere is your account statement from '+company+'.\\n\\n'+detail+'\\n\\nTotal paid: '+money(inv.reduce((a,x)=>a+x.paid,0))+'\\nRemaining balance: '+money(accountBalance(rr))+'\\n\\nPlease let us know if you have any questions.\\n\\nThank you,\\n'+company;
 if(channel==='invoice'){const invoices=accountInvoices(rr).filter(v=>v.original>=0);if(!invoices.length)return alert('No invoices found.');if(invoices.length===1)return rfEmailOneBill(invoices[0].rows[0].id);return rfComposeCompany(p.storeId,accountContactEmail(rr),'','',id,'invoice','')}
 if(channel==='email'){return rfComposeCompany(p.storeId,accountContactEmail(rr),'','',id,channel==='invoice'?'invoice':'statement');const to=accountContactEmail(rr);if(!to)return alert('Add the customer email address first.');window.location.href='mailto:'+encodeURIComponent(to)+'?subject='+encodeURIComponent('Account statement - '+company)+'&body='+encodeURIComponent(body)}
 else {return rfDraftMessage(id,'text');const phone=String(rr.find(x=>x.phone)?.phone||p.phone||'').replace(/[^0-9+]/g,'');if(!phone)return alert('Add the customer phone number first.');window.location.href='sms:'+phone+'?body='+encodeURIComponent(body)}
}
function rfEmailForAddress(address,storeId){
 const matches=db.payments.filter(x=>[x.email,x.owner1Email,x.owner2Email].some(v=>String(v||'').trim().toLowerCase()===String(address).trim().toLowerCase())&&(storeId==null||String(x.storeId)===String(storeId)));
 if(matches.length){rfDraftMessage(matches[0].id,'email',null,address);return}
 const modal=document.createElement('div');modal.className='modalbg show';const panel=document.createElement('div');panel.className='modal';
 const heading=document.createElement('h2');heading.textContent='Email';const to=document.createElement('input');to.type='email';to.value=address;to.style.width='100%';
 const subject=document.createElement('input');subject.placeholder='Subject';subject.style.width='100%';
 const body=document.createElement('textarea');body.rows=8;body.style.width='100%';
 const note=document.createElement('p');note.className='muted small';note.textContent='No matching account was found. Enter your message and choose a verified sender.';
 const send=document.createElement('button');send.textContent='Send email';send.onclick=()=>{if(!to.value.trim())return alert('Enter an email address');rfOpenEmailDraft(to.value,subject.value,body.value,storeId)};
 const close=document.createElement('button');close.textContent='Close';close.onclick=()=>modal.remove();panel.append(heading,note,to,subject,body,send,close);modal.append(panel);document.body.append(modal);
}

// Copy while the Remitford window still has focus, then open the exact recipient.
function rfVoiceRecipient(raw){
 const value=String(raw||'').trim();if(!/^[+\d().\s-]+$/.test(value))return '';
 const digits=value.replace(/\D/g,'');
 if(digits.length===10)return '+1'+digits;
 if(digits.length===11&&digits.startsWith('1'))return '+'+digits;
 if(value.startsWith('+')&&/^[1-9]\d{7,14}$/.test(digits))return '+'+digits;
 return '';
}
function rfVoiceTextUrl(number,sid=''){
 const base=rfVoiceBase(sid);return base?base+'/messages?itemId='+encodeURIComponent('t.'+number):'';
}
async function rfCopyTextArea(area){
 area.focus();area.select();
 try{if(document.execCommand('copy'))return true}catch(e){}
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(area.value);return true}}catch(e){}
 area.focus();area.select();return false;
}
async function rfCopyAndOpenVoice(area,raw,note,container,customerId,storeId=''){
 if(window.rfReadOnly)return;
 const sid=customerId?(accountRows(customerId)[0]?.storeId||storeId):storeId;
 if(!rfVoiceBase(sid))return window.rfSetupVoice(()=>rfCopyAndOpenVoice(area,raw,note,container,customerId,storeId),sid);
 const number=rfVoiceRecipient(raw);
 if(!number){note.textContent='Enter a valid customer phone number.';return}
 if(customerId){const rr=accountRows(customerId);if(!rr.length||!rfLines(rr).includes(number)){note.textContent='This number is not saved on this customer account. Use a saved number or update the account first.';return}}
 const message=area.value;
 if(!message.trim()){note.textContent='Enter a message first.';return}
 container.querySelector('.rf-voice-helper')?.remove();
 // Clipboard supports only one item at a time. Copy the message first, then offer a separate copy-number action.
 let copyPromise;
 try{if(navigator.clipboard?.writeText&&window.isSecureContext)copyPromise=navigator.clipboard.writeText(message).then(()=>true)}catch(e){}
 if(!copyPromise){
  area.focus();area.select();
  try{copyPromise=Promise.resolve(!!document.execCommand('copy'))}catch(e){copyPromise=Promise.resolve(false)}
 }
 const voiceWindow=window.rfVoiceWindow(rfVoiceTextUrl(number,sid));
 const attempt=voiceWindow?rfStartContact(customerId,'Text',number,message):null;
 let copied=false;
 try{copied=!!(await copyPromise)}catch(e){}
 const helper=document.createElement('div');helper.className='rf-voice-helper';helper.style.cssText='padding:12px;margin-top:10px;border:1px solid #c8d8e7;border-radius:8px;background:#f3f7fc';
 const instruction=document.createElement('p');instruction.textContent=(copied?'Message copied. ':'Clipboard blocked. Use Copy message below. ')+(voiceWindow?'Google Voice opened. ':'Allow pop-ups to open Google Voice. ')+'Verify the recipient and sending line '+rfVoiceExpected(sid)+'. If no conversation opens, start a message to the number below. Paste and send in Voice.';
 const phone=document.createElement('input');phone.type='text';phone.readOnly=true;phone.value=number;phone.setAttribute('aria-label','Customer phone number');phone.style.cssText='width:100%;max-width:250px;margin:6px 0';
 const buttons=document.createElement('div');buttons.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin-top:8px';
 function action(label,fn){const b=document.createElement('button');b.type='button';b.className='light';b.textContent=label;b.onclick=fn;buttons.append(b);return b}
 action('Copy number',async()=>{let ok=false;try{await navigator.clipboard.writeText(number);ok=true}catch(e){phone.focus();phone.select();try{ok=!!document.execCommand('copy')}catch(e){}}instruction.textContent=ok?'Number copied. Paste it into the New message recipient field in Google Voice. Then return here and click Copy message.':'Number selected. Press Ctrl+C, then paste into Google Voice.'});
 action('Copy message',async()=>{let ok=false;try{await navigator.clipboard.writeText(area.value);ok=true}catch(e){area.focus();area.select();try{ok=!!document.execCommand('copy')}catch(e){}}instruction.textContent=ok?'Message copied. Paste it into Google Voice with Ctrl+V, then press Send.':'Message selected. Press Ctrl+C, then paste into Google Voice.'});
 if(attempt){
  const log=action('Log text',()=>rfReviewContact(customerId,attempt,()=>{log.disabled=true;log.textContent='Logged'}));
  log.className='primary';
 }else if(!voiceWindow)action('Retry opening Voice',()=>rfCopyAndOpenVoice(area,raw,note,container,customerId,storeId));
 helper.append(instruction,phone,buttons);container.append(helper);
 note.textContent='Text draft only. Confirm the recipient in Voice.';
}

function rfSmartContactDraft(rr,mode='text',language='en'){
 const p=rr[0]||{},company=stName(p.storeId)||'the company',name=p.contact||p.customer||'',balance=money(accountBalance(rr)),w=rr.find(x=>x.workflow)?.workflow||{},smart=smartMeta(rr);
 const meaningful=[...(w.history||[]).map(e=>({...e,_kind:'log'})),...(smart.notes||[]).map(e=>({...e,_kind:'note'}))].filter(e=>e.date||e.note||e.result).sort((x,y)=>(Date.parse(y.date)||0)-(Date.parse(x.date)||0));
 const latest=meaningful[0]||{},recent=meaningful.slice(0,5),latestText=String(latest.result||latest.type||'')+' '+String(latest.note||''),comm=rr.flatMap(x=>x.rfEvents||[]).filter(e=>e.date).sort((x,y)=>(Date.parse(y.date)||0)-(Date.parse(x.date)||0))[0]||{};
 const status=(Date.parse(comm.date)||0)>=(Date.parse(latest.date)||0)?(String(comm.type||'')+' '+String(comm.status||'')).toLowerCase():'',outcome=latestText.toLowerCase();
 const priorDispute=recent.some(e=>/disput|wrong amount|incorrect balance|not mine|טעות|נישט ריכטיג/i.test(String(e.result||'')+' '+String(e.note||'')));
 const blocked=!!w.hold||smart.flag==='Disputed'||smart.flag==='Do Not Contact'||priorDispute;
 const next=w.due||rr.map(r=>r.nextCall).filter(Boolean).sort()[0]||'';
 const nextLabel=/^\d{4}-\d{2}-\d{2}$/.test(next)?next:'';
 const lastPay=rr.filter(x=>num(x.paid)>0&&cleared(x.status)).sort((x,y)=>(Date.parse(y.date)||0)-(Date.parse(x.date)||0))[0];
 const recentPay=lastPay&&Number.isFinite(Date.parse(lastPay.date))&&Date.now()-Date.parse(lastPay.date)>=0&&Date.now()-Date.parse(lastPay.date)<7*86400000;
 let reason='general',en='',yi='',subjectEn='Account follow-up',subjectYi='וועגן אייער קאנטע';
 const payPrompt='Please contact us if you have questions or would like to make a payment. Thank you.';
 const payPromptYi='פאר סיי וועלכע פראגעס אדער צו באצאלן, ביטע פארבינדט זיך מיט אונז. א דאנק!';
 if(blocked){reason='review';subjectEn='Account review';subjectYi='נאכקוקן אייער קאנטע';en='We are reviewing your account with '+company+'. We will follow up once the details have been checked. Thank you.';yi='מיר קוקן נאך אייער קאנטע ביי '+company+'. מיר וועלן זיך פארבינדן מיט אייך נאכדעם וואס מיר האבן אלעס נאכגעקוקט. א דאנק!';}
 else if(accountBalance(rr)<=0){reason='paid';subjectEn='Balance confirmation';subjectYi='אייער באלאנס';en='Our records currently show no outstanding balance with '+company+'. Thank you.';yi='לויט אונזערע פארשרייבונגען איז יעצט נישט דא קיין אפענע באלאנס ביי '+company+'. א דאנק!';}
 else if(/already paid|paid in full|payment sent|says.*paid|שוין באצאלט/.test(outcome)){reason='payment-review';subjectEn='Payment verification';subjectYi='נאכקוקן די באצאלונג';en='Thank you for the update about your payment to '+company+'. We are checking our records. If available, please share the payment date or confirmation so we can match it correctly. Thank you.';yi='א דאנק פארן לאזן וויסן וועגן דער באצאלונג ביי '+company+'. מיר וועלן עס נאכקוקן. אויב מעגליך, ביטע לאזט אונז וויסן דעם דאטום אדער א באשטעטיגונג, כדי מיר זאלן עס קענען צופאסן צום חשבון. א דאנק!';}
 else if(/needs (?:invoice|statement)|requested (?:invoice|statement)|send (?:invoice|statement)/.test(outcome)){reason='statement';subjectEn='Statement follow-up';subjectYi='וועגן דעם חשבון';en='We are following up on your request for account details from '+company+'. Your current outstanding balance is '+balance+'. Please let us know if you need a specific invoice or statement. Thank you.';yi='מיר קומען צוריק צו אייך וועגן די פרטים פונעם חשבון ביי '+company+'. אייער יעצטיגע באלאנס איז '+balance+'. אויב איר דארפט א געוויסן ביל אדער סטייטמענט, ביטע לאזט אונז וויסן. א דאנק!';}
 else if((w.promise||/promise to pay|payment promised|waiting for check/.test(outcome))&&nextLabel){reason='promise';subjectEn='Payment follow-up';subjectYi='וועגן דער באצאלונג';en='Following up on the payment we discussed for '+nextLabel+' with '+company+'. Your current balance is '+balance+'. If your plans have changed, please let us know. Thank you.';yi='מיר פרעגן זיך נאך וועגן דער באצאלונג וואס מיר האבן אפגערעדט אויף '+nextLabel+' ביי '+company+'. אייער יעצטיגע באלאנס איז '+balance+'. אויב עפעס האט זיך געטוישט, ביטע לאזט אונז וויסן. א דאנק!';}
 else if(/asked to call back|call back|callback|reschedule|next week|next month|צוריקרופן/.test(outcome)){reason='callback';en='We are following up with you as discussed regarding your balance of '+balance+' with '+company+'. Please let us know when it would be convenient to speak. Thank you.';yi='מיר פרעגן זיך נאך ווי מיר האבן זיך אפגערעדט, וועגן אייער באלאנס פון '+balance+' ביי '+company+'. ביטע לאזט אונז וויסן ווען ס׳איז א גוטע צייט צו רעדן. א דאנק!';}
 else if(/no answer|left voicemail|busy|call disconnected/.test(outcome)||(/call/.test(status)&&/no-answer|busy/.test(status))){reason='missed-call';en='We tried calling you regarding your balance with '+company+'. Your current balance is '+balance+'. '+payPrompt;yi='מיר האבן אייך פרובירט צו רופן וועגן אייער חשבון ביי '+company+'. אייער באלאנס איז '+balance+'. '+payPromptYi;}
 else if(recentPay){reason='recent-payment';en='Thank you for your recent payment to '+company+'. Your remaining balance is '+balance+'. '+payPrompt;yi='א דאנק פאר אייער לעצטע באצאלונג ביי '+company+'. אייער איבעריגע באלאנס איז '+balance+'. '+payPromptYi;}
 else {en='This is '+company+' following up regarding your account. Your balance is '+balance+'. '+payPrompt;yi='דאס איז '+company+'. מיר פרעגן זיך נאך וועגן אייער חשבון. אייער באלאנס איז '+balance+'. '+payPromptYi;}
 const isYi=language==='yi',greeting=(isYi?'א גוטן':'Hello')+(name?' '+name:'')+',';
 return {reason,blocked,subject:(isYi?subjectYi:subjectEn)+' — '+company,body:greeting+(mode==='text'?' ':'\n\n')+(isYi?yi:en)+(mode==='email'?'\n\n'+company:'')};
}
function rfDraftMessage(id,preferredType,selectedPhone,selectedEmail){
 const rr=accountRows(id),p=rr[0];if(!p)return;
 const emailAddress=selectedEmail||accountContactEmail(rr),phoneNumber=selectedPhone||rr.find(x=>x.phone)?.phone||p.phone||'';
 const draft=rfSmartContactDraft(rr,preferredType,'en'),blocked=draft.blocked;
 if(preferredType==='email'){const box=rfMailbox(store(p.storeId));if(!box.url&&!box.email)return box.shared?rfSharedEmailSetup():rfStoreEmailSettings(p.storeId);if(blocked)return alert('This account is on hold or disputed. Review it before contacting the customer.');if(!window.rfMailOwner)return alert('Email is available to the office owner only.');return rfComposeCompany(p.storeId,emailAddress,draft.subject,draft.body,id,'none','',true);}
 const details=rfAccountRecent(rr).slice(0,8);
 const historySummary=details.map(x=>[String(x.date||'').slice(0,19),x.type,x.status,x.note].filter(Boolean).join(' · ')).join('\n');
 let currentDraft=draft;
 const summaryLabels={review:'Account needs review',paid:'No balance due','payment-review':'Customer reported a payment',statement:'Customer requested account details',promise:'Payment promise',callback:'Callback requested','missed-call':'Previous call unanswered','recent-payment':'Recent payment',general:'General account reminder'};
 const historyPrompt='Suggested from latest saved activity: '+(summaryLabels[draft.reason]||'Account history')+'.';
 const modal=document.createElement('div');modal.className='modalbg show';
 const panel=document.createElement('div');panel.className='modal';
 const title=document.createElement('h2');title.textContent='Message · '+p.customer;
 const note=document.createElement('p');note.className='muted small';note.textContent='Review the account history and message before sending. '+historyPrompt;
 const historyPanel=document.createElement('details');const historyTitle=document.createElement('summary');historyTitle.textContent='Recorded follow-ups and payments ('+details.length+')';const historyBody=document.createElement('pre');historyBody.style.cssText='white-space:pre-wrap;max-height:180px;overflow:auto;font-size:12px';historyBody.textContent=historySummary||'No recorded activity found.';historyPanel.append(historyTitle,historyBody);
 const type=document.createElement('select');type.innerHTML='<option value="email">Email</option><option value="text">Text</option>';
 const language=document.createElement('select');language.innerHTML='<option value="en">English</option><option value="yi">American Yiddish · אידיש</option>';
 const recipient=document.createElement('input');recipient.type=preferredType==='text'?'tel':'email';recipient.value=preferredType==='text'?phoneNumber:emailAddress;recipient.placeholder=preferredType==='text'?'Customer phone number':'Customer email address';recipient.style.width='100%';
 const area=document.createElement('textarea');area.rows=preferredType==='text'?6:10;area.style.width='100%';
 const docLabel=document.createElement('label');docLabel.textContent='Attachment (optional)';const docSelect=document.createElement('select');docSelect.add(new Option('Text only','none'));docSelect.add(new Option('Account statement image','statement'));for(const v of accountInvoices(rr).filter(v=>v.original>=0))docSelect.add(new Option('Invoice image · '+rfInvoiceLabel(v),v.rows[0].id));docLabel.append(docSelect);
 type.value=preferredType==='text'?'text':'email';
 const update=()=>{currentDraft=rfSmartContactDraft(rr,type.value,language.value);area.value=currentDraft.body;area.dir=language.value==='yi'?'rtl':'ltr';area.lang=language.value==='yi'?'yi':'en';note.textContent='Suggested from saved activity: '+(summaryLabels[currentDraft.reason]||'Account history')+'. Review before sending.';};
 type.onchange=()=>{recipient.type=type.value==='text'?'tel':'email';recipient.value=type.value==='text'?phoneNumber:emailAddress;recipient.placeholder=type.value==='text'?'Customer phone number':'Customer email address';update()};language.onchange=update;update();if(blocked){note.textContent='Account is marked disputed or on hold. Review the account before contacting the customer.';}
 const actions=document.createElement('div');actions.className='modalactions';
 const close=document.createElement('button');close.className='light';close.textContent='Close';close.onclick=()=>modal.remove();
 const copy=document.createElement('button');copy.className='light';copy.textContent='Copy';copy.onclick=async()=>{if(await rfCopyTextArea(area))copy.textContent='Copied';else note.textContent='Message selected. Press Ctrl+C to copy.'};
 const send=document.createElement('button');send.className='primary';send.textContent=preferredType==='text'?'Copy text & open Google Voice':'Review email & PDF';
 send.onclick=async()=>{if(blocked){alert('This account is on hold or disputed. Review before contacting the customer.');return}
 if(type.value==='email'){if(!recipient.value.trim())return alert('Enter the customer email address first.');const subjectLine=currentDraft.subject;if(!window.rfMailOwner){note.textContent='Only the office owner can open email drafts.';return}
 return rfComposeCompany(p.storeId,recipient.value,subjectLine,area.value,id)}
 if(docSelect.value==='none'){await rfCopyAndOpenVoice(area,recipient.value,note,actions,id);return;}
 const doc=docSelect.value,live=accountRows(id),st=store(p.storeId),rows=doc==='statement'?live:accountInvoices(live).find(v=>v.rows.some(r=>r.id===doc))?.rows;
 if(!rows?.length||!st)return alert('Select a valid document.');
 if(!rfVoiceBase(p.storeId)){await rfCopyAndOpenVoice(area,recipient.value,note,actions,id);return}
 if(!rfLines(live).includes(rfVoiceRecipient(recipient.value)))return alert('Use a saved number on this account.');
 await rfCopyAndOpenVoice(area,recipient.value,note,actions,id);
 try{const imageSet=await rfLetter(st,rows,doc==='statement',true);actions.querySelector('.rf-mms-docs')?.remove();const wrap=document.createElement('div');wrap.className='rf-mms-docs rf-voice-helper';const help=document.createElement('p');help.textContent='Download the image(s), then attach them in Google Voice and review before sending. Remitford cannot send MMS attachments through Google Voice automatically.';wrap.append(help);
 for(const item of imageSet.images){const file=new Blob([Uint8Array.from(atob(item.content),c=>c.charCodeAt(0))],{type:'image/jpeg'}),url=URL.createObjectURL(file),link=document.createElement('a');link.className='light';link.download=item.name;link.href=url;link.textContent='Download '+item.name;wrap.append(link,document.createElement('br'));setTimeout(()=>URL.revokeObjectURL(url),300000);}
 actions.append(wrap);if(imageSet.images.length===1)wrap.querySelector('a')?.click();
 }catch(e){note.textContent='Image could not be prepared: '+e.message}
 };
 const call=document.createElement('button');call.className='light';call.textContent='Call';call.onclick=()=>{const number=String(phoneNumber||recipient.value||'').replace(/[^0-9+]/g,'');if(!number)return alert('Add a customer phone number first.');window.rfConfirmVoiceCall(number,p.storeId,id);note.textContent='Confirm the call in Google Voice.';};
 actions.append(close,copy,send,call);docSelect.onchange=()=>send.textContent=docSelect.value==='none'?'Copy text & open Google Voice':'Open Google Voice + prepare image';panel.append(title,note,historyPanel,recipient,language,docLabel,area,actions);modal.append(panel);document.body.append(modal);
}

function rfQuickSearch(){
 const q=String(document.getElementById('rfQuickSearch')?.value||'').trim().toLowerCase();
 const out=document.getElementById('rfQuickResults');if(!out)return;
 if(!q){out.innerHTML='<p class="muted small">Search by customer, account number, invoice, or client business.</p>';return}
 const found=[...accountGroups(db.payments).values()].filter(rr=>rr.some(p=>[p.customer,p.account,p.invoice,stName(p.storeId),p.phone].some(v=>String(v||'').toLowerCase().includes(q)))).slice(0,30);
 out.innerHTML=found.length?'<div class="tablewrap"><table><thead><tr><th>Customer</th><th>Client</th><th>Balance</th><th></th></tr></thead><tbody>'+found.map(rr=>'<tr><td>'+esc(rr[0].customer)+'</td><td>'+esc(stName(rr[0].storeId))+'</td><td>'+money(accountBalance(rr))+'</td><td><button class="light mini" data-rf-open="'+esc(rr[0].id)+'">Open Account</button></td></tr>').join('')+'</tbody></table></div>':'<p>No matching accounts.</p>';
 out.querySelectorAll('[data-rf-open]').forEach(btn=>btn.onclick=()=>{const p=db.payments.find(x=>x.id===btn.dataset.rfOpen);if(!p)return;switchPage('stores',p.storeId);if(typeof openCustomer==='function')openCustomer(p.id)});
}

function rfCommandCenter(){
 const now=today(),items=[];
 for(const st of db.stores){
  for(const rr of accountGroups(db.payments.filter(p=>p.storeId===st.id)).values()){
   const p=rr[0],balance=accountBalance(rr);if(balance<=0)continue;
   const due=rr.map(x=>x.nextCall).filter(Boolean).sort()[0]||'';
   const oldest=accountInvoices(rr).filter(x=>x.balance>0).map(x=>x.invoiceDate).filter(Boolean).sort()[0]||'';
   const days=oldest?Math.max(0,Math.floor((Date.parse(now)-Date.parse(oldest))/86400000)):0;
   const priority=due&&due<now?0:due&&due<=now?1:days>=90?2:days>=30?3:4;
   const reason=priority===0?'Overdue follow-up':priority===1?'Follow-up due':priority===2?'Older unpaid balance':priority===3?'Aging balance':'Outstanding';
   items.push({p,balance,due,priority,reason});
  }
 }
 items.sort((a,b)=>a.priority-b.priority||b.balance-a.balance);
 const rows=items.slice(0,12).map(x=>'<tr><td><b>'+esc(x.p.customer||'Account')+'</b><div class="small muted">'+esc(stName(x.p.storeId))+'</div></td><td>'+esc(x.reason)+'</td><td class="r">'+money(x.balance)+'</td><td>'+esc(x.due||'—')+'</td><td><button class="light mini" data-rf-today="'+esc(x.p.id)+'">Open</button></td></tr>').join('');
 const keys=new Map();for(const p of db.payments){if(!p.invoice)continue;const k=String(p.storeId)+'|'+String(p.invoice).trim().toLowerCase();keys.set(k,(keys.get(k)||0)+1)}
 const duplicates=[...keys.values()].filter(n=>n>1).length;
 return '<div class="card rf-command"><div class="duo"><div><h2>Collections Command Center</h2><p class="muted small">Accounts prioritized by follow-up dates and outstanding balances.</p></div></div>'
 +'<p><b>'+items.length+'</b> outstanding accounts · <b>'+items.filter(x=>x.priority<=1).length+'</b> follow-ups due</p>'
 +(rows?'<div class="tablewrap"><table><thead><tr><th>Account</th><th>Priority</th><th class="r">Balance</th><th>Follow-up</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<p class="muted">No outstanding accounts.</p>')
 +'<details><summary>Data review</summary><p class="muted small">'+duplicates+' repeated invoice numbers within the same client. Multiple payments on one invoice may be valid; review before merging. No records changed.</p></details></div>';
}
function rfSimpleHome(){
 const t=totals(),due=calls().filter(p=>p.nextCall<=today()),outstanding=db.stores.reduce((sum,s)=>sum+owedForStore(s.id),0);
 const advanced=viewDashboard();setHeader('Home','Your work, organized.','');
 return '<div class="metrics rf-home-metrics">'+metric('Outstanding',money(outstanding))+metric('Collected',money(t.collected))+metric('My commission',money(t.commission))+metric('Follow-ups due',String(due.length+db.payments.filter(p=>p.transactionType==='BILL'&&rfKvmDate(p.kvm)&&rfKvmDate(p.kvm)<=workDate(0)).length))+'</div>'+rfPendingPanel(db.payments,true)+rfKvmFollowList()+rfCommandCenter()+'<details class="rf-home-advanced"><summary>Detailed reports and financial dashboard</summary>'+advanced+'</details>';
}

function rfQuickHome(){
 return '<div class="card rf-home-search"><h2>Find an account</h2><div class="rf-quick-actions"><button class="primary" onclick="switchPage(\'stores\')">Accounts</button><button class="light" onclick="switchPage(\'calls\')">Follow-ups</button><button class="light" onclick="switchPage(\'payments\')">Payments</button></div><input id="rfQuickSearch" placeholder="Search customer, invoice, account or phone" aria-label="Find any account" oninput="rfQuickSearch()" style="width:100%;max-width:720px;padding:12px"><div id="rfQuickResults"><p class="muted small">Type to find an account.</p></div></div>';
}
function rfClientSetup(sid){
 const st=store(sid);if(!st||window.rfReadOnly)return;
 const bg=document.createElement('div');bg.className='modalbg show';const panel=document.createElement('div');panel.className='modal';
 const h=document.createElement('h2');h.textContent='Company setup — '+st.name;
 const label=document.createElement('p');label.textContent='How will this company work?';
 const sel=document.createElement('select');sel.add(new Option('Manual — manage invoices and statements in Remitford','MANUAL'));sel.add(new Option('Connected — use existing company system','CONNECTED'));sel.value=st.rfClientMode||'MANUAL';
 const note=document.createElement('p');note.className='muted small';const explain=()=>note.textContent=sel.value==='MANUAL'?'Create customers, invoices and statements in Remitford. Real payments require a configured payment processor.':'Use external records. Automatic synchronization requires an authorized integration.';sel.onchange=explain;explain();
 const ok=document.createElement('button');ok.className='primary';ok.textContent='Save';ok.onclick=()=>{const old=st.rfClientMode;st.rfClientMode=sel.value;if(!save()){st.rfClientMode=old;return}bg.remove();render()};
 const cancel=document.createElement('button');cancel.className='light';cancel.textContent='Cancel';cancel.onclick=()=>bg.remove();
 const comm=document.createElement('button');comm.className='light';comm.textContent='Email setup';comm.onclick=()=>{bg.remove();rfStoreEmailSettings(sid)};
 const rules=document.createElement('button');rules.className='light';rules.textContent='Commission & sync rules';rules.onclick=()=>{bg.remove();rfCommissionSettings(sid)};
 const report=document.createElement('button');report.className='light';report.textContent='Commission report';report.onclick=()=>{bg.remove();rfCommissionReport(sid)};
 panel.append(h,label,sel,note,ok,comm,rules,report,cancel);bg.append(panel);document.body.append(bg);
}
function rfClientPayment(sid){
 const st=store(sid);if(!st||window.rfReadOnly)return;
 const bg=document.createElement('div');bg.className='modalbg show';const panel=document.createElement('div');panel.className='modal';
 const h=document.createElement('h2');h.textContent='Payment method — '+st.name;
 const method=document.createElement('select');for(const x of ['Sola — secure checkout','Zelle','ACH','Credit card','Check','Payment portal','Other'])method.add(new Option(x,x));if(st.rfPaymentName&&![...method.options].some(x=>x.value===st.rfPaymentName))method.add(new Option(st.rfPaymentName,st.rfPaymentName));method.value=st.rfPaymentName||'Zelle';
 const instructions=document.createElement('textarea');instructions.rows=4;instructions.placeholder='Customer payment instructions';instructions.value=st.rfPaymentInstructions||'';
 const link=document.createElement('input');link.placeholder='Payment website (HTTPS)';link.value=st.rfPaymentUrl||'';
 const scheduleLink=document.createElement('input');scheduleLink.placeholder='Scheduling website (HTTPS, optional)';scheduleLink.value=st.rfSchedulePaymentUrl||'';
 const note=document.createElement('p');note.className='muted small';note.textContent='Payment settings only. Sola requires an approved merchant account, hosted checkout, and verified payment notifications before processing or marking bills paid. Never enter passwords, card details or API keys here.';
 const ok=document.createElement('button');ok.className='primary';ok.textContent='Save';ok.onclick=()=>{const safe=link.value.trim()?rfSafeLink(link.value):'';if(link.value.trim()&&!safe)return alert('Enter a valid HTTPS link');const scheduleSafe=scheduleLink.value.trim()?rfSafeLink(scheduleLink.value):'';if(scheduleLink.value.trim()&&!scheduleSafe)return alert('Enter a valid HTTPS scheduling link');const old=[st.rfPaymentName,st.rfPaymentInstructions,st.rfPaymentUrl,st.rfSchedulePaymentUrl];st.rfPaymentName=method.value;st.rfPaymentInstructions=instructions.value.trim().slice(0,1000);st.rfPaymentUrl=safe;st.rfSchedulePaymentUrl=scheduleSafe;if(!save()){[st.rfPaymentName,st.rfPaymentInstructions,st.rfPaymentUrl,st.rfSchedulePaymentUrl]=old;return}bg.remove();render()};
 const cancel=document.createElement('button');cancel.className='light';cancel.textContent='Cancel';cancel.onclick=()=>bg.remove();
 const a=document.createElement('label');a.textContent='Payment website';const b=document.createElement('label');b.textContent='Scheduling website (optional)';panel.append(h,method,instructions,a,link,b,scheduleLink,note,ok,cancel);bg.append(panel);document.body.append(bg);
}


function rfDonorFuseReport(sid){
 const rows=db.payments.filter(x=>String(x.storeId)===String(sid)&&x.transactionType==='EXTERNAL_PAYMENT');
 const bg=document.createElement('div');bg.className='modalbg show';bg.style.cssText='display:flex;z-index:9999';const panel=document.createElement('div');panel.className='modal';panel.style.cssText='width:min(1100px,97vw);max-height:90vh;overflow:auto';const h=document.createElement('h2');h.textContent='DonorFuse imported payment report';const totals=document.createElement('p');totals.textContent=rows.length+' payments | Payment amount: '+money(rows.reduce((a,x)=>a+num(x.externalAmount),0))+' | Credited: '+money(rows.reduce((a,x)=>a+num(x.externalCredited),0))+' | Your pay: '+money(rows.reduce((a,x)=>a+num(x.externalYourPay),0));const wrap=document.createElement('div');wrap.style.cssText='overflow:auto;max-height:60vh';const table=document.createElement('table');const fields=[['customer','Customer'],['hebrewName','Hebrew name'],['externalDonorId','DonorFuse ID'],['externalPaymentId','Payment ID'],['externalAmount','Payment amount'],['externalCredited','Credited'],['externalYourPay','Your pay'],['externalCampaign','Campaign'],['externalMethod','Method'],['externalReference','Reference'],['invoiceDate','Date'],['externalWeekEnding','Week ending'],['externalCalled','Called'],['externalEntered','Entered'],['externalCollector','Collector'],['phone','Phone'],['email','Email']];const head=document.createElement('tr');fields.forEach(([,label])=>{const th=document.createElement('th');th.textContent=label;head.append(th)});table.append(head);rows.forEach(x=>{const tr=document.createElement('tr');fields.forEach(([key])=>{const td=document.createElement('td');td.textContent=['externalAmount','externalCredited','externalYourPay'].includes(key)?money(x[key]):String(x[key]||'—');tr.append(td)});table.append(tr)});wrap.append(table);const hint=document.createElement('p');hint.textContent='Phone and email show only when supplied by the source or already saved in Remitford. This report does not represent unpaid charges.';const close=document.createElement('button');close.className='light';close.textContent='Close';close.onclick=()=>bg.remove();panel.append(h,totals,hint,wrap,close);bg.append(panel);document.body.append(bg);
}
function rfBulkImportAccounts(){
 if(window.rfReadOnly)return;
 const bg=document.createElement('div');bg.className='modalbg show';bg.style.cssText='display:flex;z-index:9999';
 const panel=document.createElement('div');panel.className='modal';panel.style.cssText='width:min(880px,96vw);max-height:90vh;overflow:auto';
 const h=document.createElement('h2');h.textContent='Import customer accounts, invoices & DonorFuse payments';
 const help=document.createElement('p');help.textContent='Upload CSV or Excel (.xlsx). DonorFuse Lines and Weeks are both read. Every source field is preserved, and totals are displayed. Phone/email cannot be imported unless the source file includes them.';
 const select=document.createElement('select');db.stores.forEach(st=>select.add(new Option(st.name,st.id)));select.value=document.getElementById('rfConnectionStore')?.value||defaultStore();
 const report=document.createElement('button');report.className='light';report.textContent='View imported DonorFuse report';report.onclick=()=>rfDonorFuseReport(select.value);
 const file=document.createElement('input');file.type='file';file.accept='.csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
 const status=document.createElement('p');status.setAttribute('role','status');
 const preview=document.createElement('div');preview.style.cssText='max-height:280px;overflow:auto;margin:10px 0';
 const review=document.createElement('button');review.className='light';review.textContent='Preview file';
 const commit=document.createElement('button');commit.className='primary';commit.textContent='Import approved rows';commit.disabled=true;
 const close=document.createElement('button');close.className='light';close.textContent='Close';close.onclick=()=>bg.remove();
 let prepared=[],mode='',summaryRows=[];
 const normalize=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const val=(obj,...names)=>{for(const n of names){const v=obj[normalize(n)];if(v!==undefined&&String(v).trim())return String(v).trim()}return ''};
 const moneyNum=x=>{let v=String(x??'').trim();if(/^\(.*\)$/.test(v))v='-'+v.slice(1,-1);return Number(v.replace(/[$,\s]/g,''))};
 function parseCSV(text){const out=[];let row=[],field='',quoted=false;for(let i=0;i<text.length;i++){const ch=text[i];if(ch==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted}else if(ch===','&&!quoted){row.push(field);field=''}else if((ch==='\n'||ch==='\r')&&!quoted){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(x=>String(x).trim()))out.push(row);row=[];field=''}else field+=ch}if(quoted)throw Error('Unclosed CSV quote');row.push(field);if(row.some(x=>String(x).trim()))out.push(row);return out}
 async function loadRows(f){
  if(/\.xlsx$/i.test(f.name)){
   if(!window.XLSX){await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';script.onload=resolve;script.onerror=()=>reject(Error('Excel reader could not load. Check internet access.'));document.head.append(script)})}
   const wb=XLSX.read(await f.arrayBuffer(),{type:'array',cellDates:true});
   const name=wb.SheetNames.find(x=>x.toLowerCase()==='lines')||wb.SheetNames[0];
   return {lines:XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,defval:'',raw:false}),sheet:name,summary:wb.SheetNames.some(x=>x.toLowerCase()==='weeks')?XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames.find(x=>x.toLowerCase()==='weeks')],{header:1,defval:'',raw:false}):[]};
  }
  return {lines:parseCSV((await f.text()).replace(/^\uFEFF/,'')),sheet:'CSV'};
 }
 const existingPaymentKey=(sid,id)=>db.payments.some(p=>String(p.storeId)===String(sid)&&String(p.externalPaymentId||'')===String(id));
 review.onclick=async()=>{
  commit.disabled=true;prepared=[];summaryRows=[];preview.textContent='';if(!file.files?.[0]){status.textContent='Choose a CSV or Excel file.';return}
  try{
   const f=file.files[0];if(f.size>10*1024*1024)throw Error('File exceeds 10 MB.');
   const loaded=await loadRows(f),lines=loaded.lines;summaryRows=loaded.summary||[];if(lines.length<2)throw Error('No data rows found.');
   const headers=lines.shift().map(normalize),sid=select.value,seen=new Set();
   mode=headers.includes('donorfusedonor')&&headers.includes('payment')&&headers.includes('credited')?'donorfuse':'invoice';
   for(let i=0;i<lines.length;i++){
    const obj={};headers.forEach((key,j)=>obj[key]=lines[i][j]??'');
    if(mode==='donorfuse'){
     const customer=val(obj,'Donor'),donorId=val(obj,'DonorFuse donor'),paymentId=val(obj,'Payment'),kind=val(obj,'Kind');
     const amount=moneyNum(val(obj,'Payment amount')),credited=moneyNum(val(obj,'Credited')),pay=moneyNum(val(obj,'Your pay')),hebrew=val(obj,'Hebrew name');
     if(!customer||!donorId||!paymentId||!Number.isFinite(amount)||amount<=0||!Number.isFinite(credited)){prepared.push({line:i+2,error:'Missing donor, payment ID, or valid amounts'});continue}
     if(kind.toLowerCase()!=='payment'){prepared.push({line:i+2,error:'Non-payment entry requires manual review'});continue}
     const key='donorfuse:'+paymentId;
     if(seen.has(key)){prepared.push({line:i+2,error:'Duplicate payment in this file'});continue}seen.add(key);
     if(existingPaymentKey(sid,key)){prepared.push({line:i+2,error:'Payment already imported'});continue}
     prepared.push({line:i+2,sid,customer,donorId,paymentId:key,value:amount,credited,pay:Number.isFinite(pay)?pay:0,hebrew,campaign:val(obj,'Campaign'),method:val(obj,'Method'),reference:val(obj,'Reference'),date:val(obj,'Date'),weekEnding:val(obj,'Week ending'),called:val(obj,'Called'),entered:val(obj,'Entered'),collector:val(obj,'Collector'),sourceFields:Object.fromEntries(Object.entries(obj)),kind:'donorfuse'});
    }else{
     const customer=val(obj,'customer','customer name','name','debtor'),invoice=val(obj,'invoice','invoice number','invoice no','bill number','charge id'),account=val(obj,'account','account number','customer id'),type=val(obj,'type','transaction type','entry type').toLowerCase(),value=moneyNum(val(obj,'amount','charge','invoice amount','total','payment amount','credit amount'));
     if(!customer||!invoice||!Number.isFinite(value)||value===0){prepared.push({line:i+2,error:'Missing customer, invoice, or amount'});continue}
     const key=normalize(invoice)+'|'+normalize(customer);if(seen.has(key)){prepared.push({line:i+2,error:'Duplicate row in file'});continue}seen.add(key);
     if(type.includes('payment')||type.includes('receipt')){prepared.push({line:i+2,error:'Invoice payment needs manual reconciliation'});continue}
     if(db.payments.some(p=>String(p.storeId)===String(sid)&&normalize(p.invoice)===normalize(invoice))){prepared.push({line:i+2,error:'Invoice already exists'});continue}
     prepared.push({line:i+2,sid,customer,account,invoice,value,isCredit:type.includes('credit')||value<0,phone:val(obj,'phone'),email:val(obj,'email'),address:val(obj,'address'),date:val(obj,'date','invoice date'),due:val(obj,'due date','due'),description:val(obj,'description','notes'),kind:'invoice'});
    }
   }
   const valid=prepared.filter(x=>!x.error);status.textContent=loaded.sheet+': '+valid.length+' '+(mode==='donorfuse'?'payments':'invoices/credits')+' ready; '+(prepared.length-valid.length)+' skipped. '+(mode==='donorfuse'?'Payment amount: '+money(valid.reduce((a,x)=>a+x.value,0))+' | Credited: '+money(valid.reduce((a,x)=>a+x.credited,0))+' | Your pay: '+money(valid.reduce((a,x)=>a+x.pay,0))+'. Payments are history, not charges.':'');
   if(summaryRows.length){const sum=document.createElement('div');sum.style.cssText='padding:10px;border:1px solid #ccd6e0;border-radius:6px;margin-bottom:10px';const heading=document.createElement('strong');heading.textContent='Original Weeks summary (from spreadsheet)';sum.append(heading);const t=document.createElement('table');summaryRows.forEach(row=>{const tr=document.createElement('tr');row.forEach(v=>{const td=document.createElement('td');td.textContent=String(v??'');tr.append(td)});t.append(tr)});sum.append(t);preview.append(sum)}
   const table=document.createElement('table');table.style.width='100%';const tr=document.createElement('tr');['Row','Customer','ID','Payment amount','Credited','Your pay','Result'].forEach(t=>{const th=document.createElement('th');th.textContent=t;tr.append(th)});table.append(tr);
   prepared.slice(0,100).forEach(x=>{const tr=document.createElement('tr');[x.line,x.customer||'—',x.paymentId||x.invoice||'—',x.value===undefined?'—':money(x.value),x.credited===undefined?'—':money(x.credited),x.pay===undefined?'—':money(x.pay),x.error||'Ready'].forEach(t=>{const td=document.createElement('td');td.textContent=t;tr.append(td)});table.append(tr)});preview.append(table);commit.disabled=!valid.length;
  }catch(e){status.textContent='Import preview failed: '+e.message}
 };
 commit.onclick=()=>{
  const ready=prepared.filter(x=>!x.error);if(!ready.length)return;
  if(!confirm('Import '+ready.length+' '+(mode==='donorfuse'?'DonorFuse payments':'invoices/credits')+' into '+store(select.value)?.name+'?'))return;
  const before=db.payments.slice();let count=0;
  for(const x of ready){
   if(x.kind==='donorfuse'){
    if(existingPaymentKey(x.sid,x.paymentId))continue;
    const match=db.payments.find(p=>String(p.storeId)===String(x.sid)&&String(p.externalDonorId||'')===String(x.donorId));
    const record={...(match||{}),id:uid(),storeId:x.sid,customer:match?.customer||x.customer,account:match?.account||x.donorId,externalDonorId:x.donorId,externalPaymentId:x.paymentId,hebrewName:x.hebrew,invoice:'',owed:0,paid:0,status:'External Payment',transactionType:'EXTERNAL_PAYMENT',externalAmount:x.value,externalCredited:x.credited,externalYourPay:x.pay,externalWeekEnding:x.weekEnding,externalCalled:x.called,externalEntered:x.entered,externalCollector:x.collector,externalSourceFields:x.sourceFields,externalCampaign:x.campaign,externalMethod:x.method,externalReference:x.reference,invoiceDate:rfDateInput(x.date)||today(),notes:'DonorFuse payment '+x.paymentId+' | Payment '+money(x.value)+' | Credited '+money(x.credited)+' | Your pay '+money(x.pay)+' | '+x.campaign+' | '+x.method+' | '+x.reference+' | '+x.hebrew};
    db.payments.push(record);
   }else{
    if(db.payments.some(p=>String(p.storeId)===String(x.sid)&&normalize(p.invoice)===normalize(x.invoice)))continue;
    const p=matchImport(x.sid,{customer:x.customer,account:x.account}).profile||{};
    db.payments.push({...p,id:uid(),storeId:x.sid,customer:p.customer||x.customer,account:p.account||x.account,phone:p.phone||x.phone,email:p.email||x.email,address:p.address||x.address,invoice:x.invoice,invoiceDate:rfDateInput(x.date)||today(),dueDate:rfDateInput(x.due)||'',owed:x.value,paid:0,status:x.isCredit?'Credit':'Bill',transactionType:x.isCredit?'CREDIT':'INVOICE',notes:x.description||'Imported from file'});
   }count++;
  }
  if(!save()){db.payments=before;status.textContent='Save failed. No records committed.';return}
  bg.remove();render();alert(count+' records imported. DonorFuse external payments do not change invoice balances.');
 };
 panel.append(h,help,select,report,file,review,status,preview,commit,close);bg.append(panel);document.body.append(bg);
}
function rfImportEmailInvoice(raw){
 if(window.rfReadOnly)return;
 const sid=document.getElementById('rfConnectionStore')?.value||defaultStore(),st=store(sid);if(!st)return alert('Choose a client company');
 if(typeof raw!=='string'){
   const bg=document.createElement('div');bg.className='modalbg show';bg.style.cssText='display:flex;z-index:9999';
   const panel=document.createElement('div');panel.className='modal';panel.style.cssText='width:min(720px,94vw);max-height:90vh;overflow:auto';
   const h=document.createElement('h2');h.textContent='Import invoice from email';
   const help=document.createElement('p');help.textContent='Paste invoice details below. Nothing is saved until you review and confirm. Your mailbox is not connected yet.';
   const input=document.createElement('textarea');input.rows=12;input.style.cssText='width:100%;min-height:220px;box-sizing:border-box';input.placeholder='Customer: ABC Grocery\\nInvoice: 1001\\nAmount: 150.00\\nDate: 2026-12-20\\nDue: 2027-01-20\\nDescription: Supplies';
   const status=document.createElement('p');status.style.color='#a32323';
   const ok=document.createElement('button');ok.className='primary';ok.textContent='Review invoice';ok.onclick=()=>{if(!input.value.trim()){status.textContent='Paste invoice details first.';return}bg.remove();rfImportEmailInvoice(input.value)};
   const cancel=document.createElement('button');cancel.className='light';cancel.textContent='Cancel';cancel.onclick=()=>bg.remove();
   panel.append(h,help,input,status,ok,cancel);bg.append(panel);document.body.append(bg);input.focus();return;
 }

 const data={};for(const line of raw.split(/\r?\n/)){const m=line.match(/^\s*(customer|invoice|amount|date|due|description|email|phone|account)\s*:\s*(.*)$/i);if(m)data[m[1].toLowerCase()]=m[2].trim()}
 if(!data.customer||!data.invoice||!data.amount)return alert('Customer, invoice and amount are required. Check the email and try again.');
 const amount=Number(data.amount.replace(/[$,]/g,''));if(!Number.isFinite(amount)||amount<=0)return alert('Invalid amount');
 if(db.payments.some(x=>String(x.storeId)===String(sid)&&String(x.invoice).trim().toLowerCase()===data.invoice.toLowerCase()))return alert('Duplicate invoice number. No record created.');
 const match=matchImport(sid,{customer:data.customer,account:data.account||''}),p=match.profile||{},profile={};
 for(const k of ['customer','account','contact','owner1','owner2','owner1Phone','owner1OtherPhone','owner1Email','owner1WhatsApp','owner1Address','owner2Phone','owner2OtherPhone','owner2Email','owner2WhatsApp','owner2Address','phone','phone2','whatsapp','email','address','storeId','mergeKey'])profile[k]=p[k]||'';
 if(!match.profile){profile.customer=data.customer;profile.account=data.account||'';profile.email=data.email||'';profile.phone=data.phone||'';profile.storeId=sid}
 if(!confirm((match.profile?'Add invoice to existing customer: ':'Create customer and invoice: ')+profile.customer+'\\nInvoice '+data.invoice+' — '+money(amount)+'\\n'+(data.description||'')+'\\n\\nConfirm details before importing.'))return;
 const before=db.payments.slice(),newId=uid();db.payments.push({...profile,id:newId,invoice:data.invoice,invoiceDate:rfDateInput(data.date)||today(),dueDate:rfDateInput(data.due)||'',owed:amount,paid:0,status:'Bill',transactionType:'INVOICE',notes:data.description||'Imported from pasted email',lineItems:data.description?[{description:data.description,quantity:1,unitPrice:amount,total:amount}]:[]});
 if(!save()){db.payments=before;return}render();alert('Invoice saved. '+(match.profile?'Existing customer matched.':'New customer created.'));
}
function rfStoreEmailSettings(sid){
 const st=store(sid);if(!st||window.rfReadOnly||!window.rfMailOwner)return;
 const bg=document.createElement('div');bg.className='modalbg show';bg.style.cssText='display:flex;z-index:9999';
 const panel=document.createElement('div');panel.className='modal';panel.style.cssText='width:min(700px,95vw);max-height:90vh;overflow:auto';
 const provider=document.createElement('select');for(const v of ['Gmail','Google Workspace','Microsoft 365','Outlook / Hotmail','IONOS','Other IMAP/SMTP'])provider.add(new Option(v,v));provider.value=st.rfEmailProvider||'IONOS';
 const h=document.createElement('h2');h.textContent='Email setup — '+st.name;
 const hint=document.createElement('p');hint.className='muted';hint.textContent='Choose the shared sending email or this company’s private email. This does not change Google Voice or the incoming-bills inbox.';
 const address=document.createElement('input');address.type='email';address.placeholder='company@example.com';address.value=st.rfEmailAddress||'';


 const routing=document.createElement('textarea');routing.rows=3;routing.placeholder='Other company names used in bill subjects, one per line';routing.value=st.rfEmailRouting||'';

 const add=(label,control)=>{const l=document.createElement('label');l.style.cssText='display:block;margin:12px 0 5px;font-weight:600';l.textContent=label;panel.append(l,control)};
 panel.append(h,hint);const mailMode=document.createElement('select');mailMode.add(new Option('Use shared email','SHARED'));mailMode.add(new Option('Use this company’s own email','STORE'));mailMode.value=st.rfEmailMode==='SHARED'?'SHARED':st.rfEmailMode==='STORE'||st.rfEmailAddress?'STORE':'SHARED';add('Email account',mailMode);
 const emailWrap=document.createElement('div');emailWrap.style.cssText='padding:12px;background:#f1f6fb;border-radius:8px';const mailLink=document.createElement('input');mailLink.type='url';mailLink.placeholder='Paste the signed-in email account link';mailLink.value=rfSavedMailLink(sid);const mailOpen=document.createElement('button');mailOpen.type='button';mailOpen.className='light';mailOpen.textContent='Open email account';mailOpen.onclick=()=>window.open(rfNormalizeMailLink(mailLink.value,provider.value)||rfMailHome(provider.value),'_blank','noopener');const ml=document.createElement('label');ml.textContent='Email account link';const mp=document.createElement('label');mp.textContent='Email provider';const ma=document.createElement('label');ma.textContent='Sender email (for direct sending without opening another site)';const mn=document.createElement('p');mn.textContent='Switch to the intended email in the provider first, then copy its account URL. Click Open email account to test the pasted link before saving. Gmail uses the /u/ account number, not the optional direct sender address. Outlook and IONOS use their signed-in session.';emailWrap.append(rfVerifiedSenderPicker(address,mailLink),ma,address);const fallback=document.createElement('details');const fallbackLabel=document.createElement('summary');fallbackLabel.textContent='Alternative: open an email account link';fallback.append(fallbackLabel,mp,provider,ml,mailLink,mailOpen,mn);emailWrap.append(fallback);panel.append(emailWrap);const sharedSetup=document.createElement('button');sharedSetup.type='button';sharedSetup.className='light';sharedSetup.textContent='Set up shared email';sharedSetup.onclick=()=>rfSharedEmailSetup();panel.append(sharedSetup);const showEmail=()=>{emailWrap.hidden=mailMode.value!=='STORE';sharedSetup.hidden=mailMode.value!=='SHARED'};mailMode.onchange=showEmail;showEmail();

 const aliases=document.createElement('details');const aliasSummary=document.createElement('summary');aliasSummary.textContent='Optional incoming-bill matching names';aliases.append(aliasSummary,routing);panel.append(aliases);
 const saveBtn=document.createElement('button');saveBtn.type='button';saveBtn.className='primary';saveBtn.textContent='Save email settings';saveBtn.style.cssText='position:relative;z-index:2;pointer-events:auto;min-height:44px;margin:12px 8px 0 0';
 const feedback=document.createElement('p');feedback.setAttribute('role','status');feedback.style.cssText='margin-top:10px;font-weight:600;white-space:pre-wrap';
 saveBtn.addEventListener('click',async()=>{
   feedback.textContent='Saving email settings…';
   const email=address.value.trim().replace(/^mailto:/i,'').trim();
   if(email&&!address.checkValidity()){feedback.textContent='Please enter a valid company email address.';address.focus();return}
   const original=store(sid);if(!original){feedback.textContent='Company not found. Close this window and reopen it.';return}
   const mailOwn=mailMode.value==='STORE',cleanMailLink=mailOwn&&mailLink.value.trim()?rfNormalizeMailLink(mailLink.value,provider.value):'';if(mailOwn&&mailLink.value.trim()&&!cleanMailLink){feedback.textContent='Use a valid address from the selected email provider.';return}
 if(mailOwn&&!cleanMailLink){if(!email){feedback.textContent='Paste an email account link, or enter a verified direct sender.';return}try{const result=await rfMailRequest({action:'status'});if(!result.connected||!result.senders?.some(x=>x.email.toLowerCase()===email.toLowerCase())){feedback.textContent='This address is not yet verified for direct delivery. Connect its account link or verify the sender first.';return}}catch{feedback.textContent='Could not verify direct delivery. Try again or paste the account link.';return}}
 const keys=['rfEmailProvider','rfEmailAddress','rfEmailRouting','rfEmailMode'];
   const previous=keys.map(k=>original[k]);
   const values=[provider.value,email,routing.value.trim(),mailMode.value];
   keys.forEach((k,i)=>original[k]=values[i]);
   try{
     if(!save()){keys.forEach((k,i)=>original[k]=previous[i]);feedback.textContent='Could not save. Check the error message and try again.';return}
     try{if(mailOwn)localStorage.setItem('rf.mail.link.v1.'+sid,cleanMailLink);else localStorage.removeItem('rf.mail.link.v1.'+sid);}catch{feedback.textContent='Company preferences saved, but browser account-link storage is unavailable.';return;}
     feedback.textContent='Email settings saved.';
     saveBtn.textContent='Saved';
     setTimeout(()=>{if(bg.isConnected){bg.remove();render()}},700);
   }catch(e){keys.forEach((k,i)=>original[k]=previous[i]);feedback.textContent='Save failed: '+(e?.message||String(e))}
 });
 panel.append(feedback);
 const close=document.createElement('button');close.className='light';close.textContent='Cancel';close.onclick=()=>bg.remove();panel.append(saveBtn,close);bg.append(panel);document.body.append(bg);
}
function rfStoreVoiceSettings(sid){
 const st=store(sid);if(!st||window.rfReadOnly||!window.rfMailOwner)return;
 const bg=document.createElement('div');bg.className='modalbg show';bg.style.cssText='display:flex;z-index:9999';
 const panel=document.createElement('div');panel.className='modal';panel.style.cssText='width:min(700px,95vw);max-height:90vh;overflow:auto';

 const h=document.createElement('h2');h.textContent='Google Voice — '+st.name;panel.append(h);
 const add=(label,control)=>{const l=document.createElement('label');l.textContent=label;panel.append(l,control)};
 const voiceMode=document.createElement('select');voiceMode.add(new Option('Use shared Google Voice','SHARED'));voiceMode.add(new Option('Use this company’s own Google Voice','STORE'));voiceMode.value=st.rfVoiceMode==='STORE'?'STORE':'SHARED';add('Google Voice account',voiceMode);
 const voiceWrap=document.createElement('div');voiceWrap.style.cssText='padding:12px;background:#f1f6fb;border-radius:8px';const voiceNumber=document.createElement('input');voiceNumber.type='tel';voiceNumber.placeholder='Company Google Voice number';voiceNumber.value=st.rfVoiceNumber||'';const voiceLink=document.createElement('input');voiceLink.type='url';voiceLink.placeholder='https://voice.google.com/u/…/settings';let oldSlot='';try{oldSlot=localStorage.getItem('rf.storeVoice.slot.v1.'+sid)||'';}catch{}if(/^\d{1,3}$/.test(oldSlot))voiceLink.value='https://voice.google.com/u/'+oldSlot+'/settings';const vnote=document.createElement('p');vnote.textContent='Sign into the company’s Google Voice account, verify its number, and copy its settings URL into the field. This browser remembers the account. On another computer, verify the Google sign-in once.';const openVoice=document.createElement('button');openVoice.type='button';openVoice.className='light';openVoice.textContent='Open Google Voice settings';openVoice.onclick=()=>window.open('https://voice.google.com/settings','_blank','noopener');const vl=document.createElement('label');vl.textContent='Company’s sending number';const ll=document.createElement('label');ll.textContent='Voice settings link';voiceWrap.append(vl,voiceNumber,ll,voiceLink,openVoice,vnote);panel.append(voiceWrap);const updateVoice=()=>voiceWrap.hidden=voiceMode.value!=='STORE';voiceMode.onchange=updateVoice;updateVoice();

 const saveBtn=document.createElement('button');saveBtn.className='primary';saveBtn.textContent='Save Google Voice';saveBtn.onclick=()=>{const separate=voiceMode.value==='STORE',own=separate?rfVoiceRecipient(voiceNumber.value):'',slot=separate?rfSlot(voiceLink.value.trim()):'';if(separate&&(!own||!slot))return alert('Enter the correct Voice number and settings link.');if(separate&&!confirm('Use the Google Voice account showing '+own+' for '+st.name+'?'))return;const old=[st.rfVoiceMode,st.rfVoiceNumber];st.rfVoiceMode=voiceMode.value;st.rfVoiceNumber=own;if(!save()){[st.rfVoiceMode,st.rfVoiceNumber]=old;return}try{if(separate)localStorage.setItem('rf.storeVoice.slot.v1.'+sid,slot);else localStorage.removeItem('rf.storeVoice.slot.v1.'+sid)}catch{return alert('Saved, but browser account storage is unavailable.')}bg.remove();render()};
 const close=document.createElement('button');close.className='light';close.textContent='Cancel';close.onclick=()=>bg.remove();panel.append(saveBtn,close);bg.append(panel);document.body.append(bg);
}
function rfBillingApiPath(obj,field){
 if(!field)return obj;const parts=String(field).split('.');if(parts.length>20||parts.some(k=>!k||['__proto__','prototype','constructor'].includes(k)))return undefined;
 for(const k of parts){if(obj===null||typeof obj!=='object'||!Object.prototype.hasOwnProperty.call(obj,k))return undefined;obj=obj[k]}return obj;
}
function rfBillingApiMap(payload,config){
 const rows=rfBillingApiPath(payload,config.list);if(!Array.isArray(rows))throw Error('The records path must point to a JSON array (leave blank for an array response).');
 const names=['customer','customerId','recordId','amount','paid','balance','date','status','currency'],scalar=v=>v==null?'':typeof v==='number'||typeof v==='string'||typeof v==='boolean'?String(v).slice(0,300):'';
 const out=rows.slice(0,500).map(r=>Object.fromEntries(names.map(k=>[k,scalar(rfBillingApiPath(r,config.fields[k]||'__missing__'))])));
 return {count:rows.length,rows:out};
}
function rfBillingApiURL(raw){
 let u;try{u=new URL(String(raw||'').trim())}catch{return null}
 if(u.protocol!=='https:'||u.username||u.password||u.hash||!u.hostname||[...u.searchParams.keys()].some(k=>/key|token|secret|password|auth|credential|signature/i.test(k)))return null;
 return u.href;
}
function rfBillingApiSetup(preferred=''){
 if(window.rfReadOnly||!window.rfMailOwner)return;
 if(!db.stores.length)return alert('Add a client first.');
 const d=document.createElement('dialog');d.style.cssText='width:min(880px,95vw);max-height:90vh;overflow:auto;padding:20px;border:1px solid #c8d7e1;border-radius:12px;color:#163958';
 const el=(tag,text='')=>{const e=document.createElement(tag);e.textContent=text;return e},btn=(text,fn)=>{const b=el('button',text);b.type='button';b.className='light';b.onclick=fn;return b};
 const title=el('h2','Read-only billing API connections'),intro=el('p','Choose a client and type of records. Enter an HTTPS JSON endpoint and map its returned fields. This is a read-only preview; it does not change bills, payments, balances or the external billing software.');
 d.append(title,intro);const field=(label,type='text',placeholder='')=>{const l=el('label',label),e=el('input');e.type=type;e.placeholder=placeholder;e.style.cssText='width:100%;box-sizing:border-box;padding:8px';l.style.cssText='display:block;margin:8px 0';l.append(e);d.append(l);return e},select=(label,opts)=>{const l=el('label',label),e=el('select');for(const [value,name] of opts)e.add(new Option(name,value));l.style.cssText='display:block;margin:8px 0';l.append(e);d.append(l);return e};
 const company=select('Client',db.stores.map(s=>[s.id,s.name]));if(preferred&&store(preferred))company.value=preferred;
 const kind=select('Records to read',[['invoices','Invoices'],['payments','Payments'],['balances','Customer balances']]);
 const provider=field('Billing software name','text','Example: DonorFuse, QuickBooks, or custom');
 const endpoint=field('HTTPS read-only JSON endpoint','url','https://billing.example.com/api/invoices');
 const auth=select('Authentication',[['Bearer','Bearer token'],['X-API-Key','X-API-Key'],['None','No key']]);
 const key=field('Read-only API key (not saved)','password','Enter only a read-only token');key.autocomplete='off';
 const list=field('Records list path','text','Example: data.items (blank for an array)');
 const fields={},labels={customer:'Customer name',customerId:'Customer ID',recordId:'Invoice or payment ID',amount:'Original amount',paid:'Paid amount',balance:'Open balance',date:'Date',status:'Status',currency:'Currency'};
 const mapping=el('details');mapping.open=true;mapping.append(el('summary','Field names in your API response'));
 for(const [k,label] of Object.entries(labels)){const l=el('label',label),input=el('input');input.type='text';input.placeholder=k;input.style.cssText='width:100%;box-sizing:border-box;padding:7px';l.style.cssText='display:block;margin:6px 0';l.append(input);mapping.append(l);fields[k]=input}
 d.append(mapping);const status=el('p'),out=el('div');status.setAttribute('role','status');out.style.cssText='overflow:auto;max-height:46vh';
 let controller=null,seq=0;const config=()=>({provider:provider.value.trim().slice(0,100),url:rfBillingApiURL(endpoint.value),auth:auth.value,list:list.value.trim().slice(0,160),fields:Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value.trim().slice(0,160)]))});
 const reset=()=>{seq++;controller?.abort();controller=null;key.value='';out.replaceChildren();const v=store(company.value)?.rfBillingApiConnections?.[kind.value]||{};provider.value=v.provider||'';endpoint.value=v.url||'';auth.value=v.auth||'Bearer';list.value=v.list||'';for(const [k,e] of Object.entries(fields))e.value=v.fields?.[k]||'';status.textContent=v.url?'Saved settings. Enter the read-only key to test.':'Add a new read-only connection.';};
 company.onchange=kind.onchange=reset;
 const saveConfig=btn('Save connection settings',()=>{if(window.rfReadOnly||!window.rfMailOwner)return;const st=store(company.value),c=config();if(!st||!c.url||!c.provider){status.textContent='Enter a supported HTTPS endpoint and billing software name.';return}if(!c.fields.customer&&!c.fields.customerId){status.textContent='Map a customer name or ID first.';return}const old=st.rfBillingApiConnections;st.rfBillingApiConnections={...(old||{}),[kind.value]:c};if(!save()){st.rfBillingApiConnections=old;status.textContent='Settings were not saved.';return}status.textContent='Connection settings saved for this client. No key or billing records were saved.';});
 const test=btn('Test read-only connection',async()=>{if(controller||window.rfReadOnly||!window.rfMailOwner)return;const c=config(),token=key.value.trim();if(!c.url){status.textContent='Enter a valid HTTPS endpoint without credentials in its URL.';return}if(c.auth!=='None'&&!token){status.textContent='Enter the read-only API key.';return}if(!confirm('Send a read-only GET request to '+new URL(c.url).origin+' for '+store(company.value)?.name+'?'))return;
 const request=controller=new AbortController(),id=++seq,timer=setTimeout(()=>request.abort(),25000);out.replaceChildren();status.textContent='Reading records…';try{const headers={Accept:'application/json'};if(c.auth==='Bearer')headers.Authorization='Bearer '+token;else if(c.auth==='X-API-Key')headers['X-API-Key']=token;
 const res=await fetch(c.url,{method:'GET',headers,credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:request.signal});if(!res.ok)throw Error('API returned HTTP '+res.status);const text=await res.text();if(text.length>5000000)throw Error('Response too large. Use a smaller page of API records.');const payload=JSON.parse(text),mapped=rfBillingApiMap(payload,c);if(id!==seq||!d.open)return;
 const table=el('table'),thead=el('thead'),head=el('tr');for(const label of Object.values(labels))head.append(el('th',label));thead.append(head);table.append(thead);const tbody=el('tbody');for(const r of mapped.rows){const tr=el('tr');for(const k of Object.keys(labels))tr.append(el('td',r[k]));tbody.append(tr)}table.append(tbody);out.append(table);
 status.textContent='Read '+mapped.count+' records; displaying '+mapped.rows.length+'. Only this response was read. No records were saved or changed. Check the mapping before importing or syncing.';}catch(e){if(id===seq)status.textContent=e instanceof TypeError?'The provider blocked browser API access (CORS or network error). A private server-side integration may be required.':e.message||'Could not read records.'}finally{clearTimeout(timer);if(controller===request)controller=null}});
 const clear=btn('Remove saved connection',()=>{const st=store(company.value);if(!st||!st.rfBillingApiConnections?.[kind.value]||!confirm('Remove these saved connection settings? Existing records will not change.'))return;const old=st.rfBillingApiConnections;st.rfBillingApiConnections={...old};delete st.rfBillingApiConnections[kind.value];if(!save()){st.rfBillingApiConnections=old;return}reset()});
 const close=btn('Close',()=>d.close());d.append(saveConfig,test,clear,close,status,out);d.onclose=()=>{seq++;controller?.abort();key.value='';d.remove()};document.body.append(d);d.showModal();reset();
}
function rfViewConnections(){
 setHeader('Client Connections','Email, shared Google Voice and client portals.','');
 const rows=db.stores.flatMap(st=>(st.rfConnections||[]).map((c,i)=>({st,c,i})));
 return '<section class="card"><h2>Company email</h2><p>Set up one shared email, or choose a private sending email for each company.</p><div class="tools"><button class="primary" onclick="switchPage(\'email\')">Email settings</button><button class="light" onclick="rfSharedEmailSetup()">Set up shared email</button></div></section>'+
 '<section class="card"><h2>Google Voice by company</h2><p>Shared default: '+rfLine+'. Set a separate number for any company that needs it.</p>'+db.stores.map(st=>'<div class="tools"><b>'+esc(st.name)+'</b><span>'+esc(rfVoiceExpected(st.id)||'Not set')+'</span><button class="light mini" onclick="rfStoreVoiceSettings(\''+esc(st.id)+'\')">Voice settings</button></div>').join('')+'<div class="tools"><button class="primary" onclick="window.rfSetupVoice()">'+(rfVoiceBase()?'Change Voice account':'Set up Google Voice')+'</button>'+(rfVoiceBase()?'<button class="light" onclick="window.rfConfirmVoiceCall()">Open Google Voice</button>':'')+'</div></section>'+
 '<section class="card"><h2>Billing API connections</h2><p>Set up separate read-only endpoints for each client’s invoices, payments or balances. Test and map records without changing them.</p><button class="primary" onclick="rfBillingApiSetup()">Add / manage billing API connections</button></section>'+
 '<details class="card"><summary>Client portals and integrations</summary><p>Portal links do not automatically synchronize.</p><div class="tools"><select id="rfConnectionStore">'+db.stores.map(st=>'<option value="'+esc(st.id)+'">'+esc(st.name)+'</option>').join('')+'</select><button class="light" onclick="rfEditConnection()">Add portal</button><button class="light" onclick="rfConnectionsStoreSetup()">Store billing settings</button></div>'+
 rows.map(({st,c,i})=>'<div class="tools"><span>'+esc(st.name)+' · '+esc(c.label||c.provider||'Portal')+'</span><button class="light mini" onclick="rfOpenConnection(\''+esc(st.id)+'\','+i+')">Open</button><button class="light mini" onclick="rfEditConnection(\''+esc(st.id)+'\','+i+')">Edit</button></div>').join('')+'</details>'+
 '<details class="card"><summary>Manual imports and advanced tools</summary><div class="tools"><button class="light" onclick="rfBulkImportAccounts()">Import customer CSV</button><button class="light" onclick="rfImportEmailInvoice()">Import invoice text</button>'+ (window.rfMailOwner?'<button class="light" onclick="rfOfficePhone()">Twilio connection (optional)</button>':'') +'</div></details>';
}
function rfConnectionsStoreSetup(){
 const sid=document.getElementById('rfConnectionStore')?.value||db.stores[0]?.id;
 if(!sid){alert('Add a store first.');return}
 rfClientSetup(sid);
}
function rfCompanyCommunicationSettings(){window.rfSetupVoice()}
function rfEditConnection(sid,index){
 if(window.rfReadOnly)return;
 sid=sid||document.getElementById('rfConnectionStore')?.value;
 const st=store(sid);if(!st){alert('Choose a client store first.');return}
 const old=Number.isInteger(index)?(st.rfConnections||[])[index]:null;
 const provider=prompt('Business system ('+rfProviders.join(', ')+'):',old?.provider||'DonorFuse');if(provider===null)return;
 const label=prompt('Connection name:',old?.label||'Client payment portal');if(label===null)return;
 const url=prompt('Official HTTPS portal URL (no passwords, keys or card information):',old?.url||(provider.trim().toLowerCase()==='donorfuse'?'https://app.donorfuse.com/home/dashboard':''));if(url===null)return;
 const safe=rfSafeLink(url);if(!safe){alert('Enter a valid HTTPS portal URL.');return}
 const before=JSON.parse(JSON.stringify(db));
 st.rfConnections=st.rfConnections||[];
 const entry={provider:provider.trim().slice(0,100),label:label.trim().slice(0,100),url:safe};
 if(old)st.rfConnections[index]=entry;else st.rfConnections.push(entry);
 if(!save()){db=before;return}render();
}
function rfOpenConnection(sid,index){
 const st=store(sid),c=(st?.rfConnections||[])[index],url=rfSafeLink(c?.url);
 if(!url){alert('This connection does not have a valid HTTPS URL.');return}
 window.open(url,'_blank','noopener,noreferrer');
}
function rfDeleteConnection(sid,index){
 if(window.rfReadOnly||!confirm('Remove this connection?'))return;
 const before=JSON.parse(JSON.stringify(db)),st=store(sid);
 if(!st?.rfConnections?.[index])return;
 st.rfConnections.splice(index,1);
 if(!save()){db=before;return}render();
}

function rfRenderWorkerWorkspace(){
 const nav=document.getElementById('nav');nav.innerHTML='';
 const hdr=document.getElementById('pageTitle'),sub=document.getElementById('subtitle');
 hdr.textContent='Account Updates';sub.textContent='Your assigned accounts · View only';
 document.getElementById('topactions').innerHTML='';
 const groups=accountGroups(db.payments);
 const records=[...groups.values()].map(rr=>{
   const p=rr[0];return {p,rr,balance:accountBalance(rr),latest:rr.reduce((a,x)=>String(x.date||x.invoiceDate||'')>String(a.date||a.invoiceDate||'')?x:a,p)};
 });
 const app=document.getElementById('app');
 app.innerHTML='<div class="card"><h2>Accounts & Updates</h2><p class="muted">See every account in your assigned stores. Changes are read-only.</p><div class="duo"><input id="rfWorkerSearch" placeholder="Search account, customer or invoice" aria-label="Search accounts"><button class="light" id="rfWorkerReload">Refresh updates</button></div><div id="rfWorkerList"></div></div><div id="rfWorkerDetails"></div>';
 document.getElementById('rfWorkerSearch').addEventListener('input',e=>rfWorkerRows(records,e.target.value));
 document.getElementById('rfWorkerReload').onclick=rfViewerRefresh;
 rfWorkerRows(records,'');
}
function rfWorkerRows(records,q){
 const term=String(q||'').trim().toLowerCase();
 const rows=records.filter(({p,rr})=>[p.customer,p.account,stName(p.storeId),...rr.map(x=>x.invoice)].some(v=>String(v||'').toLowerCase().includes(term)));
 const target=document.getElementById('rfWorkerList');if(!target)return;
 target.innerHTML='<div class="tablewrap"><table><thead><tr><th>Account</th><th>Store</th><th>Invoices</th><th class="r">Open Balance</th><th>Follow-up</th><th></th></tr></thead><tbody>'+rows.map(({p,rr,balance})=>'<tr><td><b>'+esc(p.customer)+'</b><div class="small muted">'+esc(p.account||'')+'</div></td><td>'+esc(stName(p.storeId))+'</td><td>'+rr.length+'</td><td class="r">'+money(balance)+'</td><td>'+esc(rr.map(x=>x.nextCall).filter(Boolean).sort()[0]||'—')+'</td><td><button class="light mini" data-rf-account="'+esc(p.id)+'">View details</button></td></tr>').join('')+'</tbody></table></div>'+(!rows.length?'<p>No matching accounts.</p>':'');
 target.querySelectorAll('[data-rf-account]').forEach(b=>b.onclick=()=>rfWorkerDetails(b.dataset.rfAccount));
}
function rfWorkerDetails(id){
 const rr=accountRows(id),p=rr[0],el=document.getElementById('rfWorkerDetails');if(!p||!el)return;
 const fields=[['Account',p.account],['Phone',p.phone],['Other phone',p.phone2],['Email',p.email],['Address',p.address],['Notes',p.accountNotes],['Next follow-up',rr.map(x=>x.nextCall).filter(Boolean).sort()[0]]]; 
 el.innerHTML='<div class="card"><h2>'+esc(p.customer)+'</h2><p class="muted">'+esc(stName(p.storeId))+' · Read-only account details</p><div class="grid2">'+fields.filter(x=>x[1]).map(([k,v])=>'<div><b>'+esc(k)+':</b> '+esc(v)+'</div>').join('')+'</div><h3>Invoices and activity</h3><div class="tablewrap"><table><thead><tr><th>Invoice</th><th>Date</th><th>Due</th><th>Amount</th><th>Paid</th><th>Status</th><th>Notes / Last call</th></tr></thead><tbody>'+rr.map(x=>'<tr><td>'+esc(rfInvoiceLabel(x))+'</td><td>'+esc(x.invoiceDate||x.date||'—')+'</td><td>'+esc(x.dueDate||'—')+'</td><td>'+money(x.owed)+'</td><td>'+money(x.paid)+'</td><td>'+esc(x.status||'')+'</td><td>'+esc([x.notes,x.lastCall,x.callNotes].filter(Boolean).join(' · '))+'</td></tr>').join('')+'</tbody></table></div></div>';
 el.scrollIntoView({behavior:'smooth',block:'start'});
}

// Original Remitford: viewer mode keeps account information visible but prevents editing.
function rfViewerHideActions(scope){
  if(!window.rfReadOnly)return;
  const root=scope||document;
  const actionWords=/^(?:\+\s*)?(?:add|new|edit|delete|remove|save|import|upload|merge|split|settle|record|create|update|change|manage|send|call|text|email|whatsapp|pay|process|apply|approve|reject|void|restore|clear|reset|backup|download backup|software update|settings|commission|collect|transfer|make payment|add bill|add action|add note|add customer|add store)/i;
  for(const el of root.querySelectorAll('button,input[type="submit"],input[type="file"],[role="button"]')){
    const label=(el.textContent||el.value||el.getAttribute('aria-label')||'').trim();
    const action=el.getAttribute('onclick')||'';
    if(el.matches('input[type="file"]')||actionWords.test(label)||/\b(?:edit|delete|remove|save|import|upload|merge|split|send|record|manage|settle|create|add|approve|reject|void|restore)\w*\s*\(/i.test(action))el.hidden=true;
  }
  for(const el of document.querySelectorAll('#topactions button,#modalSave'))el.hidden=true;
}
function rfApplyViewerMode(){
  const root=document.getElementById('app');
  if(!root)return;
  const denied=/^(?:add|new|edit|delete|remove|save|import|upload|merge|split|settle|record|create|update|change|manage|send|call|text|email|whatsapp|pay|process|apply|approve|reject|void|restore|clear|reset|backup|download backup|software update|settings|commission|collect|transfer)/i;
  const allow=/^(?:view|open|show|details|history|close|back|search|filter|all|today|next|previous|refresh|print)$/i;
  for(const btn of root.querySelectorAll('button,[role="button"],input[type="submit"],input[type="file"]')){
    const label=(btn.textContent||btn.value||btn.getAttribute('aria-label')||'').trim();
    const action=(btn.getAttribute('onclick')||'');
    if(btn.matches('input[type="file"]')||denied.test(label)||/\b(?:edit|delete|remove|save|import|upload|merge|split|send|record|manage|settle|create|add|approve|reject|void|restore)\w*\s*\(/i.test(action)){
      if(!allow.test(label))btn.hidden=true;
    }
  }
  rfViewerHideActions(document);
  if(!document.getElementById('rfViewerBanner')){
    const bar=document.createElement('div');bar.id='rfViewerBanner';bar.className='card';
    bar.innerHTML='<strong>Read-only access</strong> — View your authorized accounts, payments, notes and updates. <button type="button" id="rfViewerRefresh">Refresh updates</button>';
    root.prepend(bar);
    bar.querySelector('#rfViewerRefresh').onclick=rfViewerRefresh;
  }
}
function rfViewerRefresh(){
  if(!window.rfReadOnly)return;
  try{db=load();render()}catch(e){alert('Could not refresh: '+e.message)}
}
if(window.rfReadOnly){
  document.addEventListener('click',e=>{
    const el=e.target.closest('button,a,[role="button"]');if(!el)return;
    if(el.id==='rfViewerRefresh')return;
    const action=el.getAttribute('onclick')||'';
    if(/\b(?:edit|delete|remove|save|import|upload|merge|split|send|record|manage|settle|create|add|approve|reject|void|restore)\w*\s*\(/i.test(action)){
      e.preventDefault();e.stopImmediatePropagation();
    }
  },true);
  new MutationObserver(()=>rfViewerHideActions(document)).observe(document.body,{childList:true,subtree:true});
  rfViewerHideActions(document);
  setInterval(()=>{if(!document.hidden&&!document.querySelector('.modalbg[style*="flex"]'))rfViewerRefresh()},60000);
}


/* Remitford streamlined daily workspace — no changes to account storage or access. */
function rfMailHome(provider){
 const p=String(provider||'').toLowerCase();return /gmail|google/.test(p)?'https://mail.google.com/mail/':p.includes('microsoft')?'https://outlook.office.com/mail/':/outlook|hotmail/.test(p)?'https://outlook.live.com/mail/':p.includes('ionos')?'https://mail.ionos.com/':'';
}
function rfNormalizeMailLink(raw,provider){
 const home=rfMailHome(provider),v=String(raw||'').trim(),host=home.split('/')[2];
 if(!home||!v.startsWith('https://'+host+'/')||/[\s\\]/.test(v))return '';
 if(host==='mail.google.com'){const slot=v.match(/^https:\/\/mail\.google\.com\/mail\/u\/(\d{1,3})(?:[\/?#]|$)/)?.[1];return slot!==undefined?'https://mail.google.com/mail/u/'+slot+'/':''}
 return home;
}
function rfSavedMailLink(sid){try{return localStorage.getItem('rf.mail.link.v1.'+sid)||''}catch{return ''}}
function rfSharedMail(){try{const v=JSON.parse(localStorage.getItem('rf.mail.shared.v1')||'{}');return {provider:v.provider||'',email:v.email||'',url:rfNormalizeMailLink(v.url,v.provider)}}catch{return {provider:'',email:'',url:''}}}
function rfVerifiedSenderPicker(address,link){
 const pane=document.createElement('div');pane.style.cssText='padding:12px;background:#eaf5f6;border-radius:8px;margin:10px 0';const label=document.createElement('label');label.textContent='Send directly from a verified email';const list=document.createElement('select');list.add(new Option('Checking verified senders…',''));list.disabled=true;const note=document.createElement('p');note.setAttribute('role','status');const refresh=document.createElement('button');refresh.type='button';refresh.className='light';refresh.textContent='Refresh verified senders';const help=document.createElement('a');help.href='https://help.brevo.com/hc/en-us/articles/208836149-Create-a-new-sender-From-name-and-From-email';help.target='_blank';help.rel='noopener noreferrer';help.textContent='How to verify a new sender';const open=document.createElement('a');open.href='https://app.brevo.com/';open.target='_blank';open.rel='noopener noreferrer';open.textContent='Open Brevo';const row=document.createElement('div');row.className='tools';row.append(refresh,open,help);
 const load=async()=>{list.disabled=true;list.replaceChildren(new Option('Checking verified senders…',''));note.textContent='';try{const result=await rfMailRequest({action:'status'});list.replaceChildren(new Option('Choose verified sender',''));if(!result.connected){note.textContent=result.message||'Direct sending is not connected. Set up Brevo before sending.';return}for(const item of result.senders||[])list.add(new Option(item.email,item.email));list.value=(result.senders||[]).find(x=>x.email.toLowerCase()===address.value.trim().toLowerCase())?.email||'';note.textContent=list.options.length>1?'Choose the email you want to send from. No Gmail login or mailbox link needed.':'No verified sender yet. Open Brevo and add the sending address.';list.disabled=list.options.length<2}catch{list.replaceChildren(new Option('Unable to check senders',''));note.textContent='Unable to check direct email right now. Press Refresh to try again.'}};
 list.onchange=()=>{if(list.value){address.value=list.value;link.value='';note.textContent='Selected '+list.value+' for direct delivery. Save this setting.'}};refresh.onclick=load;pane.append(label,list,note,row);load();return pane;
}
function rfSharedEmailSetup(){
 if(window.rfReadOnly||!window.rfMailOwner)return;
 const d=document.createElement('dialog');d.style.cssText='width:min(560px,90vw);padding:22px;border:1px solid #afc4d8;border-radius:14px';
 const box=rfSharedMail(),h=document.createElement('h2');h.textContent='Shared email account';
 const info=document.createElement('p');info.textContent='Paste the address of your signed-in email account once. Remitford will open prepared messages in that account. No Brevo setup is needed.';
 const link=document.createElement('input');link.type='url';link.placeholder='Paste your email account link';link.value=box.url||'';link.style.cssText='width:100%;box-sizing:border-box;padding:10px';
 const status=document.createElement('p');status.setAttribute('role','status');
 const identify=()=>{const v=link.value.trim();for(const p of ['Gmail','Microsoft 365','Outlook / Hotmail','IONOS']){const url=rfNormalizeMailLink(v,p);if(url)return {provider:p,url}}return null};
 const open=document.createElement('button');open.type='button';open.className='light';open.textContent='Test email account';open.onclick=()=>{const x=identify();if(!x){status.textContent='Paste a valid signed-in Gmail, Outlook or IONOS account link.';return}window.open(x.url,'_blank','noopener,noreferrer');status.textContent='Confirm that the account opened is your intended sender.'};
 const saveButton=document.createElement('button');saveButton.type='button';saveButton.className='primary';saveButton.textContent='Save shared email';saveButton.onclick=()=>{const x=identify();if(!x){status.textContent='Paste a valid email account link. For Gmail, copy the address including /mail/u/ and the account number.';return}try{localStorage.setItem('rf.mail.shared.v1',JSON.stringify({...x,email:''}));d.close();render()}catch{status.textContent='Browser storage unavailable.'}};
 const close=document.createElement('button');close.type='button';close.className='light';close.textContent='Cancel';close.onclick=()=>d.close();
 d.append(h,info,link,open,saveButton,close,status);d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();
}
function rfMailbox(st){
 const provider=st?.rfEmailProvider||st?.rfEmail?.provider||'',email=String(st?.rfEmailAddress||st?.rfEmail?.address||'').trim();
 const shared=st?.rfEmailMode==='SHARED'||(!st?.rfEmailMode&&!email);
 if(shared)return {...rfSharedMail(),shared:true};
 const saved=rfNormalizeMailLink(rfSavedMailLink(st?.id),provider);
 return {email,provider,url:saved,shared:false};
}
function rfOpenMailbox(st){
 if(window.rfReadOnly)return;
 const box=rfMailbox(st);
 if(!box.url){if(box.shared)rfSharedEmailSetup();else rfStoreEmailSettings(st.id);return}
 window.open(box.url,'_blank','noopener,noreferrer');
}
function rfDraftTarget(st){
 const box=rfMailbox(st),p=String(box.provider).toLowerCase();
 if(/google|gmail/.test(p))return 'Gmail';
 if(/microsoft/.test(p))return 'Microsoft 365';
 if(/outlook|hotmail/.test(p))return 'Outlook';
 if(/ionos/.test(p))return 'IONOS';
 return 'Mail app';
}
function rfDraftURL(target,to,subject,body,from,mailLink){
 const enc=encodeURIComponent;
 const args='to='+enc(to)+'&subject='+enc(subject)+'&body='+enc(body);
 if(target==='Gmail'){const link=rfNormalizeMailLink(mailLink,'Gmail');if(!link)throw Error('Save the correct Gmail account link first.');return link+'?view=cm&fs=1&to='+enc(to)+'&su='+enc(subject)+'&body='+enc(body)}
 if(target==='Microsoft 365'||target==='Outlook')return 'https://'+(target==='Outlook'?'outlook.live.com':'outlook.office.com')+'/mail/deeplink/compose?'+args+(from?'&login_hint='+enc(from):'');
 if(target==='IONOS')return 'https://mail.ionos.com/';
 return 'mailto:'+enc(to).replace('%40','@')+'?subject='+enc(subject)+'&body='+enc(body.replace(/\r?\n/g,'\r\n'));
}
function rfLaunchDraft(target,st,to,subject,body,note){
 if(window.rfReadOnly||!window.rfMailOwner)return;
 to=to.trim();
 if(!/^[^\s@,;<>]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(to)||/[\r\n]/.test(subject)){note.textContent='Enter one email address and a single-line subject.';return}
 const from=rfMailbox(st).email;
 const url=rfDraftURL(target,to,subject,body,from,rfMailbox(st).url);
 note.textContent='Check the From address'+(from?' ('+from+')':'')+' and click Send in your mailbox. Nothing was sent by Remitford.';
 if(target==='Mail app')window.location.href=url;
 else window.open(url,'_blank','noopener,noreferrer');
}
async function rfMailRequest(data){
 if(!window.rfMailService)throw Error('Refresh Remitford to load direct email.');
 return window.rfMailService(data);
}
async function rfSendDirect(from,to,subject,body,button,note){
 if(!from){note.textContent='Choose a verified sending email address.';return false}
 if(!to.trim()||!subject.trim()||!body.trim()){note.textContent='Complete the recipient, subject and message.';return false}
 button.disabled=true;button.textContent='Sending…';note.textContent='Contacting the email delivery service…';
 try{
  const result=await rfMailRequest({action:'send',from,to:to.trim(),subject,body});
  if(!result?.accepted)throw Error('No send confirmation received.');
  button.textContent='Sent to mail service';note.textContent='Accepted for delivery to '+to.trim()+'. Delivery to the recipient inbox is not yet confirmed.';return true;
 }catch(e){button.disabled=false;button.textContent='Send email';note.textContent=e.message;return false}
}
function rfOpenEmailDraft(to,subject,body,sid){
 if(window.rfReadOnly)return;
 if(!window.rfMailOwner){alert('The office owner must enable direct sending for workers.');return}
 rfComposeCompany(sid,to,subject,body);
}
function rfEmailCenter(){
 if(window.rfReadOnly)return;
 setHeader('Outgoing email','Send statements or manage company addresses.',`<button class="light" onclick="switchPage('connections')">Back to Client Connections</button>`);
 const app=document.getElementById('app');
 app.innerHTML='<section class="card rf-email-center"><h2>Company addresses</h2><p class="muted">Incoming bills go to the shared inbox in Client Connections.</p><div id="rfMailboxes" class="rf-mailboxes"></div></section><section class="card"><h2>Email a customer</h2><input id="rfQuickSearch" placeholder="Search for a customer, invoice or phone number" aria-label="Search customers" style="width:100%;max-width:650px;padding:12px"><div id="rfEmailResults"></div></section>';
 const host=document.getElementById('rfMailboxes');for(const st of db.stores){
  const box=rfMailbox(st),card=document.createElement('div');card.className='rf-mailbox-card';
  const title=document.createElement('h3');title.textContent=st.name;
  const info=document.createElement('p');info.className='muted rf-mail-mark';info.textContent=(box.shared?'Shared email':'Company email')+(box.email?' · '+box.email:'');
  const status=document.createElement('small');status.textContent=box.url?'Email account connected in this browser':box.email?'Checking verified direct sender…':'Email account not connected';if(box.email)rfMailRequest({action:'status'}).then(result=>{status.textContent=result.connected&&result.senders?.some(x=>x.email.toLowerCase()===box.email.toLowerCase())?'Verified direct sender'+(box.url?' · Browser link also saved':''):box.url?'Browser email link saved · Direct sender unverified':'Direct sender is not verified';}).catch(()=>{status.textContent=box.url?'Browser email link saved':'Unable to check direct sender';});
  const buttons=document.createElement('div');buttons.className='tools';
  const read=document.createElement('button');read.className='primary';read.textContent='Email setup';read.onclick=()=>rfStoreEmailSettings(st.id);
  const write=document.createElement('button');write.className='light';write.textContent='New email';write.onclick=()=>rfComposeCompany(st.id);
  const setup=document.createElement('button');setup.className='light';setup.textContent='';setup.hidden=true;
  buttons.append(read);card.append(title,info,status,buttons);host.append(card);
 }
 if(!db.stores.length){host.textContent='Add a client company first.'}
 const input=document.getElementById('rfQuickSearch'),out=document.getElementById('rfEmailResults');
 input.oninput=()=>{
  const q=input.value.trim().toLowerCase();out.replaceChildren();if(!q)return;
  for(const rr of [...accountGroups(db.payments).values()].filter(rows=>rows.some(p=>[p.customer,p.account,p.invoice,p.phone,p.email,stName(p.storeId)].some(v=>String(v||'').toLowerCase().includes(q)))).slice(0,30)){
   const p=rr[0],row=document.createElement('div');row.className='rf-email-result';
   const label=document.createElement('span');label.textContent=(p.customer||'Account')+' · '+stName(p.storeId);
   const b=document.createElement('button');b.className='primary mini';b.textContent='Email';b.onclick=()=>rfDraftMessage(p.id,'email');row.append(label,b);for(const mode of ['statement','invoice']){const btn=document.createElement('button');btn.className='light mini';btn.textContent=mode==='statement'?'Statement':'Invoice';btn.onclick=()=>rfComposeCompany(p.storeId,accountContactEmail(rr),'','',p.id,mode);row.append(btn)}out.append(row);
  }
  if(!out.children.length)out.textContent='No matching customer.';
 };
}
function rfMailPlan(st,name,to,amount,number,desc,due,id){
 if(!window.rfMailOwner||window.rfReadOnly||!st||st.rfClientMode==='CONNECTED')throw Error('Only manual stores can create bills here.');
 name=name.trim();number=number.trim();to=to.trim();
 if(!nameNorm(name)||!number||number.length>80||name.length>160)throw Error('Enter a customer and an invoice number.');
 if(!/^\$?(?:\d{1,9}|\d{1,3}(?:,\d{3}){1,2})(?:\.\d{1,2})?$/.test(amount.trim()))throw Error('Enter one positive amount with up to two decimal places.');
 const owed=Number(amount.replace(/[$,]/g,''));if(!(owed>0))throw Error('Enter an amount above zero.');
 const rows=db.payments.filter(r=>String(r.storeId)===String(st.id));
 if(rows.some(r=>r.id===id||String(r.invoice||'').trim().toLowerCase()===number.toLowerCase()))throw Error('Invoice already exists. Choose the existing invoice to send it again.');
 const groups=[...accountGroups(rows).values()];
 const byName=groups.filter(g=>g.some(r=>nameNorm(r.customer)===nameNorm(name)));
 const emails=g=>g.flatMap(r=>[r.email,r.owner1Email,r.owner2Email]).filter(Boolean).map(x=>x.trim().toLowerCase());
 const byEmail=to?groups.filter(g=>emails(g).includes(to.toLowerCase())):[];
 if(byName.length>1||byEmail.some(g=>g!==byName[0])||(byName.length&&to&&emails(byName[0]).length&&!byEmail.length))throw Error('Name and email do not uniquely match. Check the account first.');
 const rr=byName[0]||[],p=rr[0],profile={};
 if(p){rfCheckMailRows(rr);for(const k of 'customer account contact owner1 owner2 owner1Phone owner1OtherPhone owner1Email owner1WhatsApp owner1Address owner2Phone owner2OtherPhone owner2Email owner2WhatsApp owner2Address phone phone2 whatsapp email address mergeKey'.split(' '))profile[k]=p[k]||''}
 else Object.assign(profile,{customer:name,email:to,account:''});
 return {existing:p?.id,row:{...profile,id,storeId:st.id,invoice:number,invoiceDate:today(),dueDate:due,owed,paid:0,status:'Bill',transactionType:'INVOICE',notes:'Created from outgoing email',lineItems:[{description:desc.trim()||'Invoice amount',quantity:1,unitPrice:owed,total:owed}]}};
}
function rfCheckMailRows(rr){
 if(rr.some(x=>x.workflow?.hold||['Disputed','Do Not Contact'].includes(x.smart?.flag))||smartTimeline(rr).slice(0,5).some(x=>/disput|wrong amount|incorrect|not mine|טעות|נישט ריכטיג/i.test(x.note||'')))throw Error('Account on hold or possible dispute. Review before contacting.');
}
function rfBookMail(plan){
 const st=store(plan.row.storeId),r=plan.row;
 if(db.payments.some(x=>x.id===r.id&&x.storeId===r.storeId))return;
 if(!st?.rfAutoEmailBills)throw Error('Automatic invoices are off. No bill saved.');
 const check=rfMailPlan(st,r.customer,plan.to,String(r.owed),r.invoice,r.lineItems[0].description,r.dueDate,r.id);
 if(plan.existing!==check.existing)throw Error('Account changed. Check the ledger before adding the invoice.');
 db.payments.push(r);if(!save()){db.payments=db.payments.filter(x=>x!==r);throw Error('Bill not saved. Check the ledger before retrying.')}
}
function rfPdfPack(pages){
 let data='%PDF-1.4\n',offsets=[0];function obj(x){offsets.push(data.length);data+=offsets.length-1+' 0 obj\n'+x+'\nendobj\n'}
 obj('<< /Type /Catalog /Pages 2 0 R >>');
 obj('<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(i*3+3)+' 0 R').join(' ')+'] >>');
 pages.forEach((jpg,i)=>{
 const n=3*i+3,cmd='q 612 0 0 792 0 0 cm /Sheet Do Q\n';
 obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Sheet '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>');
 obj('<< /Type /XObject /Subtype /Image /Width 1275 /Height 1650 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n'+jpg+'\nendstream');
 obj('<< /Length '+cmd.length+' >>\nstream\n'+cmd+'endstream');
 });
 const start=data.length;data+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF';
 return btoa(data);
}
async function rfLetter(st,rr,statement,asImages=false){
 const items=accountInvoices(rr),p=rr[0],first=items[0],total=statement?accountBalance(rr):first.balance;
 const c=document.createElement('canvas');c.width=1275;c.height=1650;
 const g=c.getContext('2d'),pages=[],blue='#14365b',aqua='#036a75',gray='#465e75',white='#ffffff';
 let logo=null,y;
 if(/^data:image\/(png|jpe?g|webp);base64,|^https:\/\//i.test(st.logo||'')){
 try{const im=new Image();im.crossOrigin='anonymous';im.referrerPolicy='no-referrer';im.src=st.logo;await Promise.race([im.decode(),new Promise((_,reject)=>setTimeout(reject,3500))]);if(im.naturalWidth)logo=im}catch{}}
 function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function txt(v,x,y,w,size=24,color=blue,bold=false,right=false){g.fillStyle=color;g.font=(bold?'bold ':'')+size+'px Arial';g.textAlign=right?'right':'left';g.fillText(String(v||''),x,y,w)}
 const title=statement?'Statement':'Invoice';
 const headers=statement?['Invoice','Date','Due','Billed','Paid','Adjusted','Balance']:['Description','Qty','Unit price','Amount'];
 const xs=statement?[84,302,482,778,911,1048,1187]:[84,792,975,1187];
 const widths=statement?[204,165,162,118,125,125,130]:[598,100,170,198];
 function line(vals,head=false){vals.forEach((v,i)=>txt(v,xs[i],y,widths[i],head?21:23,head?white:blue,head,i>=(statement?3:1)))}
 function begin(){
 rect(0,0,1275,1650,white);rect(0,0,1275,18,aqua);
 if(logo){let z=Math.min(210/logo.width,104/logo.height);g.drawImage(logo,76,53,logo.width*z,logo.height*z)}
 txt(st.name,logo?306:76,106,logo?460:695,38,blue,true);txt([st.phone,rfMailbox(st).email].filter(Boolean).join('   /   '),logo?306:76,148,logo?460:670,21,gray);
 txt(title,1197,109,409,58,blue,true,true);txt(statement?'As of '+today():rfImportedRef(first)?'Issued '+(first.invoiceDate||'—'):'#'+first.invoice,1197,158,410,26,aqua,true,true);
 rect(76,199,1121,2,'#bed0df');txt('BILL TO',76,263,300,20,aqua,true);txt(p.customer,76,312,675,35,blue,true);txt(p.address,76,351,680,22,gray);txt(p.account?'Account '+p.account:'',76,390,655,22,gray);
 rect(783,235,414,153,'#eaf5f6');txt('BALANCE DUE',1157,282,353,20,aqua,true,true);txt(money(total),1157,349,353,48,blue,true,true);
 txt(statement?'Account activity':'Issued '+(first.invoiceDate||'—')+'      Due '+(first.dueDate||'—'),76,462,1100,28,blue,true);
 rect(76,493,1121,61,blue);y=533;line(headers,true);y=596;
 }
 function finish(){rect(76,1500,1121,2,'#bed0df');txt('Please contact us with any questions about this '+title.toLowerCase()+'.',76,1557,924,22,gray);txt('Page '+(pages.length+1),1197,1557,170,22,gray,false,true);pages.push(atob(c.toDataURL('image/jpeg',.92).split(',')[1]))}
 function row(vals){if(y>1410){finish();begin()}line(vals);rect(76,y+19,1121,1,'#dce5ec');y+=58}
 begin();
 if(statement)for(const i of items)row([rfInvoiceLabel(i),i.invoiceDate||'—',i.dueDate||'—',money(i.original),money(i.paid),money(i.settlementReduction),money(i.original<0?i.original:i.balance)]);
 else {
 const lines=rr.find(x=>x.lineItems?.length)?.lineItems||[];
 if(!lines.length)row(['Item details unavailable in source email','','','']);
 for(const x of lines){let d=String(x.description||'Item').match(/.{1,48}(?:\s|$)|.{1,48}/gu)||['Item'];row([d.shift(),String(x.quantity),money(x.unitPrice),money(x.total)]);for(const v of d)row([v])}
 }
 if(y>1220){finish();begin()}
 y+=24;
 for(const [label,key] of [['Billed including credits','original'],['Payments','paid'],['Adjustments','settlementReduction']]){
 const v=items.reduce((sum,x)=>sum+Math.round(num(x[key])*100),0)/100;if(v||key==='original'){txt(label,720,y,284,22,gray);txt(money(v),1187,y,182,24,blue,true,true);y+=43}}
 rect(700,y-25,497,75,'#eaf5f6');txt('Balance due',720,y+23,234,27,aqua,true);txt(money(total),1187,y+23,240,30,aqua,true,true);
 finish();if(asImages)return {images:pages.map((jpg,i)=>({name:title+'-page-'+(i+1)+'.jpg',content:btoa(jpg)}))};return {name:title+'-'+(statement?today():(rfImportedRef(first)?(first.invoiceDate||today())+'-'+Math.round(first.original*100):String(first.invoice)).replace(/[^a-z0-9_-]/gi,'_').slice(0,50))+'.pdf',content:rfPdfPack(pages)}
}

window.rfComposeCompany=function(sid,to='',subject='',body='',customerId='',kind='none',selectedBillId='',simpleAccount=false){
 if(window.rfReadOnly||!window.rfMailOwner)return alert('Email is available to the office owner only.');
 const d=document.createElement('dialog');d.className='rf-billing-mail';
 d.innerHTML='<style>.rf-billing-mail{box-sizing:border-box;width:min(680px,96vw);max-height:92vh;overflow:auto;padding:22px;border:0;border-radius:16px;color:#153756;background:white;box-shadow:0 15px 70px #1235}.rf-billing-mail::backdrop{background:#08254588}.rf-billing-mail label{display:block;font-size:13px;font-weight:600;margin:9px 0}.rf-billing-mail :is(input:not([type=checkbox]),textarea,select){width:100%;box-sizing:border-box;padding:9px;border:1px solid #bdcfde;border-radius:7px;font:15px Arial;color:#173955;background:#fff}.rf-billing-mail [hidden]{display:none!important}.rf-billing-mail .duo{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px}.rf-billing-mail button{margin:4px 5px 4px 0;padding:10px;border-radius:8px;cursor:pointer}.rf-billing-mail .hint{background:#edf6fc;padding:12px;font-size:14px;line-height:1.5;border-radius:8px}.rf-billing-mail h2{margin:0}.rf-billing-mail input[type=checkbox]{width:18px;height:18px;vertical-align:middle}</style>'+
 '<button id="exit" style="float:right">Close</button><h2>Email</h2><div class="duo"><label>Company<select id="company"></select></label><label>Document<select id="kind"><option value="none">Email only</option><option value="statement">Statement PDF</option><option value="invoice">Existing invoice PDF</option><option value="new">New invoice PDF</option></select></label></div>'+
 '<label class="hint" id="autoBox"><input id="auto" type="checkbox"> Auto-create invoices for this company <span id="state"></span></label><label id="langBox" hidden>Language<select id="mailLanguage"><option value="en">English</option><option value="yi">American Yiddish · אידיש</option></select></label>'+
 '<label id="pick">Customer<select id="customer"></select></label><label id="invs">Invoice<select id="inv"></select></label>'+
 '<div id="newdata"><div class="duo"><label>Customer name<input id="name" maxlength="160" dir="auto"></label><label>New charge ($)<input id="amount" inputmode="decimal"></label></div><div class="duo"><label>Invoice number<input id="number" maxlength="80"></label><label>Due date (optional)<input type="date" id="due"></label></div><label>Description<input id="desc" maxlength="300"></label></div>'+
 '<label>To<input type="email" id="to"></label><label>Subject<input id="subject" dir="auto"></label><label>Message<textarea rows="5" id="body" dir="auto"></textarea></label>'+
 '<div class="hint" id="summary"></div><div id="docs"><button id="pdf">View / print PDF</button><button id="download">Download PDF</button><button id="share" hidden>Share with PDF</button></div>'+
 '<div class="duo"><label>Sending account<select id="target"></select></label><label id="directBox" hidden>Verified sender<select id="direct"></select></label></div>'+
 '<button class="primary" id="draft" style="background:white;color:#173955">Open draft</button><button id="copy">Copy message</button><button class="primary" id="send" hidden>Send directly</button><p id="note" role="status"></p><button id="confirmSent" class="primary" hidden>I sent it — save invoice</button><button id="cancelSent" hidden>Cancel pending invoice</button>';
 const $=id=>d.querySelector('#'+id),val=id=>$(id).value,show=(id,on)=>$(id).hidden=!on,note=t=>$('note').textContent=t;
 const company=$('company'),type=$('kind'),auto=$('auto'),customer=$('customer'),inv=$('inv');
 let current=()=>store(company.value),group=()=>accountRows(customer.value),id=uid(),pending=null,busy=false,accepted=false,senders=[];
 for(const st of db.stores)company.add(new Option(st.name,st.id));
 if(!company.options.length)return alert('Add a company first.');
 if(sid)company.value=sid;else if(db.stores.length>1)company.add(new Option('Choose company','',true,true),0);if(simpleAccount){company.disabled=true;show('autoBox',false);show('langBox',true);d.querySelector('h2').textContent='Email · '+(accountRows(customerId)[0]?.customer||'Customer');}
 for(const t of ['Mail app','Gmail','Microsoft 365','Outlook','IONOS'])$('target').add(new Option(t,t));
 $('number').value='INV-'+id.toUpperCase();$('to').value=to;$('subject').value=subject;$('body').value=body;type.value=kind;
 function configure(){
 const st=current();auto.checked=!simpleAccount&&!!st?.rfAutoEmailBills&&st.rfClientMode!=='CONNECTED';auto.disabled=simpleAccount||!st||st.rfClientMode==='CONNECTED';
 $('state').textContent=auto.disabled?(st?'· Connected store, read only':'· Choose a company'):auto.checked?'· ON':'· OFF';
 $('target').value=rfDraftTarget(st);$('target').disabled=true;customer.replaceChildren(new Option('Choose customer',''));
 for(const g of accountGroups(db.payments.filter(x=>x.storeId===company.value)).values())customer.add(new Option(g[0].customer+' · '+(g[0].account||accountContactEmail(g)||''),g[0].id));
 if(customerId){const r=accountRows(customerId);if(r[0]?.storeId===company.value)customer.value=r[0].id}
 const box=rfMailbox(st);$('direct').value=senders.find(x=>x.email.toLowerCase()===box.email.toLowerCase())?.email||'';show('directBox',!!$('direct').value);$('direct').disabled=true;show('send',!!$('direct').value);show('draft',!!box.url&&!$('direct').value);
 loadBills();display();
 }
 function loadBills(){inv.replaceChildren(new Option('Choose invoice',''));const rr=group();if(!rr.length)return;
 if(!val('to'))$('to').value=accountContactEmail(rr)||'';
 if(!val('name'))$('name').value=rr[0].customer;
 for(const i of accountInvoices(rr))if(i.original>=0){inv.add(new Option(rfInvoiceLabel(i)+' · '+money(i.balance)+' due',i.rows[0].id));if(selectedBillId&&i.rows.some(r=>r.id===selectedBillId))inv.value=i.rows[0].id;}
 }
 function plan(){
 const st=current();if(!st)throw Error('Choose a company.');if(simpleAccount)return null;
 if(auto.checked&&['none','new'].includes(type.value)&&(val('amount').trim()||type.value==='new')){
 const p=rfMailPlan(st,val('name'),val('to'),val('amount'),val('number'),val('desc'),val('due'),id);p.to=val('to').trim();return p}
 if(type.value==='new'&&!auto.checked)rfMailPlan(st,val('name'),val('to'),val('amount'),val('number'),val('desc'),val('due'),id);
 return null
 }
 function source(){
 const st=current(),rr=group();if(!st)throw Error('Choose a company.');
 if(rr.length)rfCheckMailRows(rr);
 if(type.value==='none')return [];
 if(type.value==='new'&&simpleAccount)throw Error('Use Add Bill separately; this email cannot create a charge.');
 if(type.value==='new')return [rfMailPlan(st,val('name'),val('to'),val('amount'),val('number'),val('desc'),val('due'),id).row];
 if(!rr.length||rr[0].storeId!==st.id)throw Error('Select the customer first.');
 if(type.value==='statement')return rr;
 const bill=accountInvoices(rr).find(x=>x.rows.some(r=>r.id===inv.value));if(!bill)throw Error('Select an invoice.');return bill.rows
 }
 function display(){
 const mode=type.value,existing=['invoice','statement'].includes(mode);
 show('pick',existing&&!simpleAccount);show('invs',mode==='invoice');show('newdata',!simpleAccount&&(mode==='new'||(!existing&&auto.checked)));show('docs',mode!=='none');
 $('draft').textContent=mode==='none'?'Open email':'Download PDF + open email';
 $('send').textContent=mode==='none'?'Send directly':'Send with PDF';
 $('kind').querySelector('[value=new]').disabled=simpleAccount||current()?.rfClientMode==='CONNECTED';
 try{
 const p=plan();source();
 $('summary').textContent=(existing?'Resend only. No new charge.':p?(p.existing?'Existing account · ':'New account · ')+p.row.customer+' · '+money(p.row.owed)+' will be recorded after sending.':mode==='new'?'PDF only. Auto is off. No invoice will be saved.':auto.checked?'Enter a name and new charge above, or use separate Customer: and Amount: lines. Leave the amount empty for no charge.':'No new charge.')+(mode==='none'?'':' Direct send attaches the PDF. A webmail draft requires manual attachment.');
 }catch(e){$('summary').textContent=e.message}
 }
 function fill(){
 if(simpleAccount&&type.value==='none'){const d=rfSmartContactDraft(group(),'email',val('mailLanguage'));$('subject').value=d.subject;$('body').value=d.body;return}
 try{const rr=source();if(!rr.length)return;const statement=type.value==='statement',label=statement?'Account statement':rfInvoiceDocumentRef(accountInvoices(rr)[0]);
 $('subject').value=label+' — '+current().name;
 $('body').value=simpleAccount&&val('mailLanguage')==='yi'?'א גוטן '+rr[0].customer+',\n\n דא איז אייער '+(statement?'סטעיטמענט':'ביל')+' פון '+current().name+'. אייער באלאנס איז '+money(accountBalance(rr))+'. פאר סיי וועלכע פראגעס, ביטע פארבינדט זיך מיט אונז.\n\nא דאנק,\n'+current().name:'Hello '+rr[0].customer+',\n\nPlease find your '+label.toLowerCase()+' attached. The balance due is '+money(accountBalance(rr))+'. Please let us know if you have any questions.\n\nThank you,\n'+current().name}catch{}
 }
 company.onchange=()=>{customerId='';selectedBillId='';for(const x of ['name','amount','to','subject','body','desc','due'])$(x).value='';type.value='none';configure()};
 auto.onchange=()=>{const st=current();if(!st||auto.disabled)return;const old=st.rfAutoEmailBills;st.rfAutoEmailBills=auto.checked;if(!save()){st.rfAutoEmailBills=old;auto.checked=!!old}
 $('state').textContent=auto.checked?'· ON':'· OFF';display()};
 customer.onchange=()=>{selectedBillId='';$('to').value='';$('name').value='';loadBills();fill();display()};
 inv.onchange=()=>{selectedBillId=inv.value;if(!inv.value){$('subject').value='';$('body').value=''}fill();display()};type.onchange=()=>{if(type.value==='new'){$('subject').value='';$('body').value=''}if(type.value==='none'){$('amount').value='';if(simpleAccount)fill();else{$('subject').value=subject;$('body').value=body}}else fill();display()};$('mailLanguage').onchange=()=>{fill();display()};
 $('body').onchange=()=>{if(type.value!=='none'||!auto.checked)return;
 const lines=val('body').split(/\r?\n/),extract=re=>lines.map(x=>x.match(re)?.[1]).filter(Boolean);
 const names=extract(/^\s*(?:customer|name)\s*:\s*(.+)$/i),amounts=extract(/^\s*(?:amount|new charge)\s*:\s*(.+)$/i);
 if(names.length===1&&amounts.length===1&&!val('amount')&&!/^(?:re:|fw:|fwd:)/i.test(val('subject'))){$('name').value=names[0].trim();$('amount').value=amounts[0].trim();display()}};
 for(const key of ['name','amount','number','due','desc'])$(key).onchange=()=>{if(type.value==='new')fill();display()};
 d.oninput=()=>{if(!pending)display()};
 function lock(on){for(const el of d.querySelectorAll('input,textarea,select,button'))if(!['exit','confirmSent','cancelSent','pdf','download','copy'].includes(el.id))el.disabled=on;
 if(!on){auto.disabled=simpleAccount||!current()||current().rfClientMode==='CONNECTED';$('target').disabled=true;$('direct').disabled=true;if(simpleAccount)company.disabled=true}}
 function close(){if(busy||pending&&!confirm('Close without saving the pending invoice?'))return;d.remove();if(accepted)render()}
 $('exit').onclick=close;d.oncancel=e=>{e.preventDefault();close()};
 function finalize(){
 try{rfBookMail(pending);accepted=true;pending=null;show('confirmSent',false);show('cancelSent',false);note('Invoice saved. Close to refresh your accounts.');$('summary').textContent='Invoice saved once.'}
 catch(e){note('Do not resend. '+e.message);show('confirmSent',true);$('confirmSent').textContent='Retry saving only'}
 }
 $('confirmSent').onclick=()=>{if(pending)finalize()};
 $('cancelSent').onclick=()=>{pending=null;lock(false);show('confirmSent',false);show('cancelSent',false);note('No invoice recorded.')};
 $('copy').onclick=async()=>{note(await rfCopyTextArea($('body'))?'Message copied.':'Select the text and press Ctrl+C.')};
 async function run(action){
 if(busy||window.rfReadOnly||!window.rfMailOwner)return;
 const preview=['pdf','download'].includes(action);if(!preview&&(pending||accepted))return;
 busy=true;lock(true);let win;
 try{
 const st=current(),rr=source(),p=preview?null:plan(),addr=val('to').trim(),sub=val('subject'),msg=val('body'),target=val('target');let recipientCheck=null;
 if(!preview){
 if(!addr||!$('to').checkValidity()||!/^[^\s@,;<>]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(addr)||!sub.trim()||!msg.trim())throw Error('Complete To, Subject and Message.');
 const selected=p?(p.existing?accountRows(p.existing):[]):group();recipientCheck=rfMailRecipientCheck(selected,[...accountGroups(db.payments.filter(x=>x.storeId===st.id)).values()],addr);if(recipientCheck.status==='other-account')throw Error('The To address is saved on a different customer account. Correct the recipient before sending this customer’s message or document.');if(recipientCheck.status==='alternate'&&!confirm('This address is not saved for '+selected[0].customer+'. Confirm that '+addr+' is authorized to receive this customer’s information. This email will not automatically count toward commission.'))return;if(recipientCheck.status==='ambiguous'&&!selected.length&&!confirm('This email address belongs to multiple accounts. Confirm the recipient. No customer activity will be recorded automatically.'))return;
 if(action==='send'&&(!rfMailbox(st).email||rfMailbox(st).email.toLowerCase()!==val('direct').toLowerCase()))throw Error('Choose the verified sender for this store.');if(action==='send'&&!val('direct'))throw Error('Choose the verified sender first.');
 if(!p&&action==='send'&&!confirm('Send '+(type.value==='none'?'email':type.value+' PDF')+' from '+val('direct')+' to '+addr+' for '+st.name+'?'))return; if(p&&!confirm((p.existing?'Add invoice to ':'Create account and invoice for ')+p.row.customer+' · '+money(p.row.owed)+' at '+st.name+' after sending?'))return;
 }
 if(action==='draft'&&!rfMailbox(st).url)throw Error('Set up the shared or company webmail account link in Client Connections first.');if(action==='pdf'||action==='draft'&&target!=='Mail app'){win=window.open('about:blank','_blank');if(!win)throw Error('Allow pop-ups for Remitford and try again.');win.opener=null}
 const pdf=rr.length&&type.value!=='none'?await rfLetter(st,rr,type.value==='statement'):null;
 if(pdf&&action!=='send'){
 const file=new File([Uint8Array.from(atob(pdf.content),x=>x.charCodeAt(0))],pdf.name,{type:'application/pdf'});
 if(action==='share'){await navigator.share({files:[file],title:sub,text:msg})}
 else {const url=URL.createObjectURL(file);setTimeout(()=>URL.revokeObjectURL(url),180000);
 if(action==='pdf'){win.location.replace(url);return}
 const link=document.createElement('a');link.href=url;link.download=pdf.name;link.click();if(action==='download')return}
 }
 if(action==='send'){
 note('Sending…');const result=await rfMailRequest({action:'send',from:val('direct'),to:addr,subject:sub,body:msg,...(pdf?{pdf}:{})});
 if(!result?.accepted)throw Error('Send not confirmed. Check your mail service before retrying.');
 accepted=true;note('Email accepted for delivery.');const ev={id:result.messageId||uid(),type:'Outgoing email',date:new Date().toISOString(),status:'Accepted',to:addr,commissionExcluded:recipientCheck?.status==='alternate'||recipientCheck?.status==='ambiguous',recipientReview:recipientCheck?.status==='alternate'?'Alternate recipient confirmed by operator':undefined,text:sub+'\n'+msg+(pdf?'\n'+pdf.name:'')};if(p){p.row.rfEvents=[ev];pending=p;finalize()}else{const anchor=type.value==='new'?null:recipientCheck?.anchor;if(anchor&&!rfRecordEvent(anchor,ev))note('Email accepted. History not saved. Do not resend.')}return
 }
 if(action==='draft'){const box=rfMailbox(st);const url=rfDraftURL(target,addr,sub,msg,box.email,box.url);if(win)win.location.replace(url);else window.location.href=url}
 note((target==='IONOS'&&action==='draft'?'IONOS opened: use Copy message, then paste into the correct mailbox. ':action==='share'?'Check the recipient in your mail app. ':pdf?'Attach '+pdf.name+' in the draft. ':'')+'Check the From account'+(rfMailbox(st).email?' ('+rfMailbox(st).email+')':'')+' before clicking Send. If it is wrong, change the saved email account link.'+(p?' Then return here and confirm sending.':''));
 if(p){pending=p;show('confirmSent',true);show('cancelSent',true)}
 }catch(e){if(win&&!win.closed)win.close();note(e.message||'Unable to prepare email.')}
 finally{busy=false;if(!pending&&!accepted)lock(false)}
 }
 for(const k of ['draft','send','download','share','pdf'])$(k).onclick=()=>run(k);
 show('share',!!navigator.canShare?.({files:[new File(['test'],'test.pdf',{type:'application/pdf'})]}));
 configure();if(kind!=='none')fill();document.body.append(d);d.showModal();
 rfMailRequest({action:'status'}).then(x=>{if(!x.connected||!x.senders?.length){note(rfMailbox(current()).url?'Open the prepared email in the saved account, then click Send there.':'Direct sending is unavailable. Set up the sending account in Email settings.');return;}senders=x.senders;$('direct').add(new Option('Choose sender',''));for(const item of senders)$('direct').add(new Option(item.email,item.email));$('direct').value=senders.find(x=>x.email.toLowerCase()===rfMailbox(current()).email.toLowerCase())?.email||'';show('directBox',!!$('direct').value);$('send').parentNode.insertBefore($('send'),$('draft'));show('send',!!$('direct').value);$('direct').disabled=true;show('draft',!!rfMailbox(current()).url&&!$('direct').value);if($('direct').value)note('Direct email ready. Click Send to deliver from the verified account.');}).catch(()=>{});
};

function rfNumber(v){let s=String(v||'').replace(/\s*(?:ext\.?|x|#)\s*\d+\s*$/i,'').replace(/\D/g,'');return s.length===10?'+1'+s:s.length===11&&s.startsWith('1')?'+'+s:''}
function rfLines(rr){return [...new Set(rr.flatMap(r=>['phone','phone2','owner1Phone','owner2Phone','owner1OtherPhone','owner2OtherPhone'].map(k=>rfNumber(r[k])).concat((r.extraContacts||[]).flatMap(c=>[rfNumber(c.phone),rfNumber(c.phone2)]))).filter(Boolean))]}
function rfRecordEvent(p,ev){
 if(!p||!window.rfMailOwner||window.rfReadOnly)return false;
 const old=p.rfEvents||[];
 p.rfEvents=[ev,...old.filter(x=>x.id!==ev.id)];
 if(!save()){p.rfEvents=old;return false}return true
}
function rfOfficePhone(id='',phone='',message='',sid=''){
 if(window.rfReadOnly)return alert('Calling is not available in read-only mode.');
 const p=id?accountRows(id)[0]:null;if(!window.rfMailOwner)return window.rfOpenGoogleVoiceCall(phone||p?.phone||'',sid||p?.storeId,id);
 if(!phone&&p)phone=p.phone||'';
 if(!window.rfMailOwner||window.rfReadOnly)return alert('Only the owner can use connected communications.');
 const groups=[...accountGroups(db.payments).values()];
 const d=document.createElement('dialog');d.className='rf-mail-dialog';d.style.cssText='width:min(920px,96vw);max-height:92vh;overflow:auto;padding:20px';
 d.innerHTML='<style>.rf-comms{display:grid;grid-template-columns:1fr 1fr;gap:18px}.rf-comms input[type=checkbox]{width:auto;margin-right:7px}.rf-comms button{margin:4px 3px 4px 0}.rf-comms article{padding:12px;border-bottom:1px solid #d9e3ef;overflow-wrap:anywhere;white-space:pre-wrap}.rf-comms small{display:block;color:#546981}.rf-comms details{margin:10px 0}.rf-comms summary{cursor:pointer;font-weight:600}@media(max-width:720px){.rf-comms{grid-template-columns:1fr}}</style><button id="exit" class="light" style="float:right">Close</button><h2>Communications</h2><p id="cap" class="hint">Checking Twilio trial…</p><button class="light mini" id="recheck">Check connection</button><button class="light mini" id="fallback">Open Google Voice instead</button><div class="rf-comms"><section><label>Find customer<input id="search" type="search" placeholder="Name or phone"></label><select id="who" aria-label="Account"></select><label>Customer number<select id="number"></select></label><label>Your callback number<input id="agent" type="tel" placeholder="Your own phone"></label><small>Twilio calls you first. Answer to connect to the customer. Both legs may incur charges.</small><details><summary>Recording &amp; AI</summary><label><input id="record" type="checkbox">All parties already consented to recording this call</label><label><input id="ai" type="checkbox">Transcribe and summarize using OpenAI after the call</label><small>Additional charges may apply. Keep this panel open through processing.</small></details><button class="primary" id="dial">Call with Twilio</button><button id="stop" class="red" hidden>End call</button><hr><label>Text service<select id="provider"><option>Twilio</option><option>Telnyx</option></select></label><textarea id="text" dir="auto" rows="4" placeholder="English or אידיש" maxlength="1500"></textarea><details><summary>Add picture</summary><input id="media" placeholder="Public HTTPS image URL"><small>Use only non-confidential images.</small></details><label><input type="checkbox" id="consent">Eligible first-party message with recipient opt-in and approved sender. No third-party collections.</label><button class="primary" id="sms">Send text</button><button class="light" id="email">Email</button><button class="light" id="statement">Statement</button><button class="light" id="invoice">Invoice</button><p id="out" role="status"></p></section><section><h3>Customer history</h3><label><input type="checkbox" id="sync">Refresh Twilio history every minute while open</label><button id="refresh" class="light">Refresh history</button><small id="histStatus"></small><div id="history"></div></section></div>';
 const $=k=>d.querySelector('#'+k),v=k=>$(k).value,status=t=>$('out').textContent=t;
 const rows=()=>accountRows(v('who')),client=()=>rows()[0];
 let calls=null,remote=[],busy=false,active=false,timer,checking=false,voiceReady=false,smsReady=false;
 function options(){
 const q=v('search').trim().toLowerCase(),target=rfNumber(phone);
 $('who').replaceChildren(new Option('Choose account',''));
 for(const g of groups)if(!q||[g[0].customer,...rfLines(g)].join(' ').toLowerCase().includes(q))$('who').add(new Option(stName(g[0].storeId)+' · '+g[0].customer,g[0].id));
 const matches=groups.filter(g=>id?g.some(r=>r.id===id):target&&(!sid||g[0].storeId===sid)&&rfLines(g).includes(target));
 if(matches.length===1&&!q)$('who').value=matches[0][0].id;
 if(q&&$('who').options.length===2)$('who').selectedIndex=1;
 change()
 }
 function change(){
 remote=[];const nums=rfLines(rows());$('number').replaceChildren(...nums.map(n=>new Option(n,n)));
 if(nums.includes(rfNumber(phone)))$('number').value=rfNumber(phone);else if(phone&&id&&rows().some(r=>r.id===id))$('number').selectedIndex=-1;
 $('text').value=id&&rows().some(r=>r.id===id)?message:'';$('media').value='';
 for(const k of ['consent','record','ai'])$(k).checked=false;
 status('');$('histStatus').textContent='';draw();if($('sync').checked)refresh()
 }
 function draw(){
 const all=new Map(remote.map(e=>[e.id,e]));
 for(const r of rows())for(const e of r.rfEvents||[])all.set(e.id,{...e,status:all.get(e.id)?.status||e.status});
 const host=$('history');host.replaceChildren();
 for(const event of [...all.values()].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))){
 const el=document.createElement('article'),h=document.createElement('b'),meta=document.createElement('small');
 h.textContent=event.type+' · '+event.status;meta.textContent=new Date(event.date).toLocaleString()+'  '+(event.to||'');
 el.append(h,meta,document.createTextNode(event.text||''));
 if(event.summary)el.append(document.createTextNode('\nAI summary · '+event.summary));
 if(event.transcript){const detail=document.createElement('details');detail.innerHTML='<summary>Transcript</summary>';detail.append(document.createTextNode(event.transcript));el.append(detail)}
 if(event.type==='Twilio call'&&!event.summary){const b=document.createElement('button');b.className='light mini';b.textContent=event.ai?'Update & summarize':'Update call';b.onclick=()=>check(event);el.append(b)}
 host.append(el)}
 if(!all.size)host.textContent='No saved conversations for this account.'
 }
 async function refresh(){
 const n=v('number'),p=client();if(!p||!n)return;
 if(groups.filter(g=>rfLines(g).includes(n)).length!==1){$('histStatus').textContent='Shared number. Automatic matching paused.';return}
 try{const x=await rfMailRequest({action:'history',to:n});if(client()!==p||n!==v('number'))return;
 remote=x.events;$('histStatus').textContent='Updated '+new Date().toLocaleTimeString();draw()
 }catch(e){$('histStatus').textContent=e.message}
 }
 async function check(event){
 if(checking)return;checking=true;
 try{const p=rows().find(r=>r.rfEvents?.some(x=>x.id===event.id));if(!p)return;
 const q={sid:event.id,to:event.to},r=await rfMailRequest({action:'callStatus',...q});
 let updated={...event,status:r.status,text:r.answered?r.duration+' seconds':'Agent leg · '+r.status};
 if(!['in-progress','queued','ringing','initiated'].includes(r.status)){
 if(calls?.id===event.id){active=false;clearInterval(timer);$('stop').hidden=true;freeze(false)}
 if(event.ai&&r.answered&&r.status==='completed'&&!event.summary){status('Processing recording…');try{Object.assign(updated,await rfMailRequest({action:'analyzeCall',...q,consent:true}));status('Summary saved. Verify before relying on it.')}catch(e){status(e.message+' Use Update & summarize to retry.')}}
 }
 if(updated.status!==event.status||updated.text!==event.text||updated.summary!==event.summary)rfRecordEvent(p,updated);
 if(calls?.id===event.id)calls=updated;draw()
 }catch(e){status(e.message)}finally{checking=false}
 }
 function freeze(yes){for(const k of ['search','who','number','provider','agent'])$(k).disabled=yes;$('dial').disabled=yes||!voiceReady;$('sms').disabled=yes||!smsReady;}
 async function contact(call){
 if(busy||active)return;if(call&&!voiceReady||!call&&!smsReady)return status('Verify the Twilio trial connection first.');
 try{
 const p=client(),to=v('number'),agent=rfNumber(v('agent'));if(!p||!to)throw Error('Select a customer with a saved US number.');rfCheckMailRows(rows());
 const record=$('record').checked,ai=$('ai').checked;
 if(call&&(!agent||agent===to))throw Error('Enter your own callback number.');
 if(call&&ai&&!record)throw Error('AI needs a recording with prior consent.');
 if(!call&&(!$('consent').checked||!v('text').trim()))throw Error('Enter text and confirm sender eligibility and opt-in.');
 if(!confirm((call?'Call ':'Send to ')+p.customer+' · '+to+' for '+stName(p.storeId)+'? Provider charges may apply.'))return;
 busy=true;freeze(true);status('Contacting provider…');
 const result=await rfMailRequest(call?{action:'call',agent,to,record,consent:record}:{action:'text',provider:v('provider'),to,body:v('text'),media:v('media'),firstParty:true,consent:true});
 const ev={date:new Date().toISOString(),id:result.id,to,status:result.status,type:call?'Twilio call':v('provider')+' text',text:call?'Calling your phone':v('text'),ai:call&&ai,record:call&&record};
 const saved=rfRecordEvent(p,ev);draw();status((call?'Answer your callback.':'Submitted · '+result.status)+(saved?'':' History save failed. Do not resend.'));
 if(call){active=true;calls=ev;$('stop').hidden=false;timer=setInterval(()=>check(calls),9000);sessionStorage.setItem('rfAgentPhone',agent)}
 else{$('text').value='';$('consent').checked=false;$('media').value=''}
 }catch(e){status(e.message)}finally{busy=false;freeze(active)}
 }
 $('stop').onclick=async()=>{try{await rfMailRequest({action:'hangup',sid:calls.id});status('End requested.');await check(calls)}catch(e){status(e.message)}};
 $('who').onchange=change;$('number').onchange=()=>{remote=[];$('consent').checked=false;draw();refresh()};$('search').oninput=options;
 $('sms').onclick=()=>contact(false);$('dial').onclick=()=>contact(true);
 $('agent').value=sessionStorage.getItem('rfAgentPhone')||'';
 for(const k of ['email','statement','invoice'])$(k).onclick=()=>{const p=client();if(!p)return status('Select a customer.');rfComposeCompany(p.storeId,accountContactEmail(rows()),'','',p.id,k==='email'?'none':k)};
 $('refresh').onclick=refresh;$('sync').checked=localStorage.rfPhoneSync==='1';$('sync').onchange=()=>{localStorage.rfPhoneSync=$('sync').checked?'1':'0';if($('sync').checked)refresh()};
 const interval=setInterval(()=>{if(!d.isConnected){clearInterval(interval);clearInterval(timer)}else if($('sync').checked)refresh()},60000);
 function exit(){if(busy||active&&!confirm('The call will continue. Automatic updates will stop until you update this call from history. Close?'))return;clearInterval(interval);clearInterval(timer);d.remove()}
 $('exit').onclick=exit;d.oncancel=e=>{e.preventDefault();exit()};
 document.body.append(d);d.showModal();options();freeze(false);$('fallback').onclick=()=>{const who=client(),n=v('number')||phone;if(busy||active)return;exit();window.rfOpenGoogleVoiceCall(n,who?.storeId||sid,who?.id||id)};
 async function checkLine(){
 $('cap').textContent='Checking Twilio trial…';$('recheck').disabled=true;voiceReady=false;smsReady=false;freeze(active);
 try{const r=await rfMailRequest({action:'capabilities'}),caps=r.features;
 $('cap').textContent=r.info+(caps?' · '+r.line+' · Voice '+(caps.voice?'enabled':'unavailable')+' · SMS '+(caps.sms?'enabled':'unavailable')+' · MMS '+(caps.mms?'enabled':'unavailable'):'');
 voiceReady=!!(r.trial&&caps?.voice);smsReady=!!(r.trial&&caps?.sms);$('cap').style.color=(voiceReady||smsReady)?'#165b45':'#a32323';$('provider').value='Twilio';$('provider').options[1].disabled=true;$('fallback').hidden=voiceReady}
 catch(e){$('cap').textContent=e.message}finally{$('recheck').disabled=false;freeze(active)}
 }
 $('recheck').onclick=checkLine;checkLine()
}

let rfInboxRunning=false;
/* Flexible company routing: only exact normalized aliases, never guessed cross-store matches. */
function rfCompanyEmailRoute(subject,body){
 const clean=v=>String(v||'').toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
 const text=clean(String(subject||'')+' '+String(body||'').slice(0,1400));
 const hits=[];
 for(const st of db.stores){
  const aliases=[st.name,...String(st.rfEmailRouting||'').split(/\r?\n|,/)].map(clean).filter(x=>x.length>=4);
  if(aliases.some(a=>(' '+text+' ').includes(' '+a+' ')))hits.push(st);
 }
 return hits.length===1?hits[0]:null;
}
async function rfInboxPoll(host){
 if(!window.rfMailOwner||window.rfReadOnly||rfInboxRunning)return;
 rfInboxRunning=true;
 try{
 const {messages}=await rfMailRequest({action:'inbox'});
 if(host)host.replaceChildren();
 const address=v=>String(v||'').replace(/^.*<([^>]+)>.*$/,'$1').trim().toLowerCase();
 const groups=[...accountGroups(db.payments).values()];
 for(const m of messages){
 const sender=address(m.from),eligible=db.stores.filter(st=>st.rfIntake?.sender&&address(st.rfIntake.sender)===sender&&st.rfIntake.auto&&st.rfClientMode!=='CONNECTED');
 const seen=()=>db.payments.some(r=>r.rfInboundId===m.id||r.rfEvents?.some(e=>e.id===m.id));
 const matches=groups.filter(g=>g.some(r=>r.email&&address(r.email)===sender));
 let row=document.createElement('details'),head=document.createElement('summary'),note=document.createElement('p');
 head.textContent=m.from+' · '+m.subject;row.append(head,note);if(host)host.append(row);
 const read=async()=>await rfMailRequest({action:'readEmail',id:m.id});
 row.ontoggle=async()=>{if(!row.open||row.dataset.read)return;row.dataset.read='1';
 try{const mail=await read();const body=document.createElement('p');body.dir='auto';body.style.whiteSpace='pre-wrap';body.textContent=mail.text||'No plain text. Attachments: '+mail.attachments;row.append(body);
 const sel=document.createElement('select');sel.add(new Option('Assign company',''));for(const st of db.stores)if(st.rfClientMode!=='CONNECTED')sel.add(new Option(st.name,st.id));row.append(sel);
 const b=document.createElement('button');b.className='light';b.textContent='Extract bills with AI';row.append(b);
 b.onclick=async()=>{if(!sel.value)return note.textContent='Select a manual store.';const st=store(sel.value);if(!confirm('Send this email and supported attachments to OpenAI for extraction?'))return;
 b.disabled=true;try{const result=await rfMailRequest({action:'extract',id:m.id});note.textContent='Review extracted invoices · '+result.bills.length;
 for(const bill of result.bills){const btn=document.createElement('button');btn.className='light';btn.textContent=st.name+' · '+bill.customer+' · #'+bill.invoice+' · $'+bill.amount;
 btn.onclick=()=>{try{if(confirm('Verify source and add this invoice?\n'+JSON.stringify(bill,null,2))){rfAddInbound(st,bill,m.id);btn.disabled=true;note.textContent='Invoice saved.'}}catch(e){note.textContent=e.message}};row.append(btn)}
 }catch(e){note.textContent=e.message}finally{b.disabled=false}}}catch(e){note.textContent=e.message}};
 if(seen()){note.textContent='Already linked';continue}
 try{
 if(eligible.length===1){
 const st=eligible[0],mail=await read(),lines=mail.text.trim().split(/\r?\n/),data={};
 if(mail.attachments||lines.length>12||!lines.every(l=>{const a=l.match(/^(Customer|Invoice|Amount|Date|Due|Email|Description|Code):\s*(.+)$/i);if(!a||Object.hasOwn(data,a[1].toLowerCase()))return false;data[a[1].toLowerCase()]=a[2].trim();return true})||!st.rfIntake.code||data.code!==st.rfIntake.code)throw Error('Review required. Use the exact bill format and company code for automatic import.');
 rfAddInbound(st,data,m.id);note.textContent='Automatically imported.'
 }else if(!eligible.length&&matches.length===1&&store(matches[0][0].storeId)?.rfIntake?.sync){
 const mail=await read();if(rfRecordEvent(matches[0][0],{id:m.id,date:m.date,type:'Incoming email',status:'Received',text:m.subject+'\n'+mail.text.slice(0,6000)}))note.textContent='Linked to customer.'
 }else if(!eligible.length){
 const mail=await read();
 const company=rfCompanyEmailRoute(m.subject,mail.text||'');
 const candidates=company?matches.filter(g=>g[0].storeId===company.id):[];
 if(company&&candidates.length===1&&company.rfIntake?.sync){
  if(rfRecordEvent(candidates[0][0],{id:m.id,date:m.date,type:'Incoming email',status:'Received',text:m.subject+'\n'+(mail.text||'').slice(0,6000)}))note.textContent='Linked to '+company.name+' customer.';
 }else note.textContent=company?'Company recognized: '+company.name+' · customer needs review.':'Unassigned · company and customer need review.';
 }else note.textContent='Unassigned · review sender and company.'
 }catch(e){note.textContent=e.message}
 }
 if(host&&!messages.length)host.textContent='No incoming emails yet.'
 }catch(e){if(host)host.textContent=e.message}finally{rfInboxRunning=false}
}
function rfAddInbound(st,bill,messageId){
 if(!bill.customer||!bill.invoice||!bill.amount||!rfDateInput(bill.date)||bill.due&&!rfDateInput(bill.due))throw Error('Check customer, invoice number, amount and dates.');
 const p=rfMailPlan(st,String(bill.customer),String(bill.email||''),String(bill.amount),String(bill.invoice),String(bill.description||''),bill.due||'',uid());
 Object.assign(p.row,{invoiceDate:bill.date,rfInboundId:messageId,notes:'Imported from received invoice'});
 db.payments.push(p.row);if(!save()){db.payments=db.payments.filter(x=>x!==p.row);throw Error('Not saved. Refresh and check history.')}
}
function rfOfficeInbox(){
 if(!window.rfMailOwner||window.rfReadOnly)return;
 const d=document.createElement('dialog');d.className='rf-mail-dialog';d.innerHTML='<button class="light" style="float:right">Close</button><h2>Incoming email</h2><p>This inbox currently uses Resend, NOT Gmail. Gmail automatic import requires a separate secure Google authorization. Company aliases can be set in Email Settings; ambiguous messages stay unassigned.</p><details><summary>Automatic intake by company</summary><select></select><label><input type="checkbox" style="width:auto"> Match email by unique customer address</label><label><input type="checkbox" style="width:auto"> Import structured bills automatically</label><label>Trusted client email<input type="email"></label><p></p><pre style="white-space:pre-wrap"></pre><button class="primary">Save settings</button></details><hr><div>Checking inbox…</div>';
 const [close,saveBtn]=d.querySelectorAll('button'),sel=d.querySelector('select'),[sync,auto,email]=d.querySelectorAll('input'),host=d.querySelector('div');
 for(const s of db.stores)sel.add(new Option(s.name,s.id));let code;
 sel.onchange=()=>{const s=store(sel.value);if(!s)return;const c=s.rfIntake||{};sync.checked=!!c.sync;auto.disabled=s.rfClientMode==='CONNECTED';auto.checked=!!c.auto&&!auto.disabled;email.value=c.sender||'';code=c.code||crypto.randomUUID();d.querySelector('pre').textContent='After saving, give this format only to the trusted sender.\nCustomer: Sample Company\nInvoice: 123\nAmount: 125.00\nDate: '+today()+'\nCode: '+code+'\nOptional lines — Due, Email, Description. Attachments require review.'};
 saveBtn.onclick=()=>{const s=store(sel.value);if(!s)return;if(auto.checked&&(!email.value||!email.reportValidity()))return alert('Enter the approved sender.');const old=s.rfIntake;s.rfIntake={sync:sync.checked,auto:auto.checked,sender:email.value.trim(),code};if(!save()){s.rfIntake=old;return}d.querySelector('details p').textContent='Settings saved.'};
 sel.onchange();close.onclick=()=>d.remove();d.onclose=()=>d.remove();document.body.append(d);d.showModal();rfInboxPoll(host)
}
if(window.rfMailOwner&&!window.rfReadOnly)setInterval(()=>{if(db.stores.some(s=>s.rfIntake?.auto||s.rfIntake?.sync))rfInboxPoll()},120000);
window.rfCompanyEmailSettings=function(){if(!window.rfReadOnly)switchPage('connections')};
function rfInstallSimpleWorkspace(){
 if(window.rfReadOnly)return;
 const previousRender=render;
 render=function(){if(page==='email'&&!window.rfReadOnly){navRender();rfEmailCenter();return}previousRender();};
 render();
}

function rfGFields(m){
 const body=String(m.body||'').split(/^\s*(?:>|On .+ wrote:|---+\s*Original Message)/im)[0];
 const text=(m.subject||'')+'\n'+body;
 const date=v=>{
  const us=v?.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return us?[us[3],us[1].padStart(2,'0'),us[2].padStart(2,'0')].join('-'):v||'';
 };
 return {
  customer:text.match(/\b(?:customer(?: name)?|bill to)[ \t]*:[ \t]*([^\n\r|;]+)/i)?.[1]?.trim()||'',
  invoice:text.match(/\binvoice[ \t]*(?:number|no\.?|#|:)[ \t]*[:#]?[ \t]*([\w.-]*\d[\w.-]*)/i)?.[1]||'',
  amount:text.match(/\b(?:amount due|balance due|total|amount)[ \t]*:?[ \t]*\$?([\d,.]+)/i)?.[1]||'',
  date:date(text.match(/^(?:invoice )?date[ \t]*:?[ \t]*([\d\/-]+)/im)?.[1]),
  due:date(text.match(/^due(?: date)?[ \t]*:?[ \t]*([\d\/-]+)/im)?.[1]),
  description:m.subject||''
 };
}
function rfGMatch(item,groups){
 const m=item.msg, fields=rfGFields(m);
 const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const clean=s=>norm(String(s||'').replace(/\S+@\S+/g,' '));
 const subject=clean(m.subject),top=clean(String(m.body||'').split(/\r?\n/).filter(x=>x.trim()).slice(0,3).join(' '));
 const has=(words,value)=>norm(value).length>=3&&(' '+words+' ').includes(' '+norm(value)+' ');
 const stores=db.stores.filter(s=>[s.name,s.legal,...String(s.rfEmailRouting||'').split(/[,\n]/)].some(v=>v&&!v.includes('@')&&(has(subject,v)||has(top,v))));
 const st=stores.length===1?stores[0]:null;
 const saved=db.payments.find(p=>p.rfInboundId==='gmail-'+m.id);
 const assigned=item.assigned||saved?.id;
 let matches=[];
 if(assigned)matches=groups.filter(g=>g.some(p=>String(p.id)===String(assigned)));
 else if(st){
  const own=groups.filter(g=>g.some(p=>String(p.storeId)===String(st.id)));
  const byName=own.filter(g=>g.some(p=>fields.customer?norm(p.customer)&&norm(p.customer)===norm(fields.customer):has(subject,p.customer)||has(top,p.customer)));
  const byInvoice=own.filter(g=>g.some(p=>fields.invoice&&String(p.invoice||'').trim().toLowerCase()===fields.invoice.toLowerCase()));
  matches=fields.customer&&!byName.length?[]:[...new Set([...byName,...byInvoice])];
 }
 const p=matches.length===1?matches[0][0]:null;
 return {p,st:p?db.stores.find(s=>s.id===p.storeId):st,fields,imported:!!saved};
}
// Retired duplicate Gmail pairing UI. Billing mail is collected by the dedicated Apps Script importer.

// Private Voice history. Source records never change the billing ledger.
function rfVNumber(v){
 let s=String(v??'').trim().replace(/^tel:/i,'').replace(/\s*(?:ext\.?|x|#)\s*\d+$/i,'');
 if(!/^\+?[\d\s().-]+$/.test(s))return '';
 let d=s.replace(/\D/g,'');
 if(!s.startsWith('+')){
  if(d.length===10)d='1'+d;
  if(!/^1\d{10}$/.test(d))return '';
 }
 if(d.startsWith('1')&&d.length!==11)return '';
 return /^[1-9]\d{7,14}$/.test(d)?'+'+d:'';
}
function rfVNumbers(s){
 const found=new Set();
 for(const part of String(s||'').split(/[\n,;\/|]/)){
  const n=rfVNumber(part);
  if(n)found.add(n);
  else for(const hit of part.match(/(?:\+?1[ .-]?)?\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4}(?!\d)/g)||[]){
   if(!part.includes('+')&&!/\d{12,}/.test(part)&&rfVNumber(hit))found.add(rfVNumber(hit));
  }
 }
 return [...found];
}
function rfVIndex(groups){
 const lookup=new Map(),byId=new Map();
 for(const g of groups)for(const p of g){
  byId.set(String(p.id),g);
  for(const val of [p.phone,p.phone2,p.owner1Phone,p.owner2Phone,p.owner1OtherPhone,p.owner2OtherPhone,p.owner1WhatsApp,p.owner2WhatsApp,p.whatsapp,p.kvm?.cell,p.kvm?.home]){
   for(const num of rfVNumbers(val)){
    if(!lookup.has(num))lookup.set(num,new Set());
    lookup.get(num).add(g);
   }
  }
 }
 return {byId,lookup,resolve(e){
  if(e.assigned)return byId.get(String(e.assigned));
  const g=lookup.get(e.phone);
  return g?.size===1?[...g][0]:null;
 }};
}
function rfVNotification(item){
 const m=item.msg,from=String(m.from||'').trim().toLowerCase(),subject=String(m.subject||''),body=String(m.body||'');
 const address=from.match(/<([^\s<>]+)>$/)?.[1]||from;
 const gateway=address.match(/^[0-9]+\.(\d{8,15})\.[^@\s]+@txt\.voice\.google\.com$/);
 if(!gateway&&!/^(voice-noreply|googlevoice-noreply)@google\.com$/.test(address)&&!/@(?:txt|vm)\.voice\.google\.com$/.test(address))return null;
 const kind=gateway||/text message|sms/i.test(subject)?'Text received':/missed call/i.test(subject)?'Missed call':/voicemail/i.test(subject)?'Voicemail':null;
 if(!kind)return null;
 const fromSubject=rfVNumbers(subject.replace(/^.*?\bfrom\s+/i,''));
 const sender=gateway?rfVNumber('+'+gateway[1]):'';
 const phone=fromSubject.length>1||sender&&fromSubject.length&&sender!==fromSubject[0]?'':sender||fromSubject[0]||'';
 return {eid:'gmail:'+m.id,seq:item.seq,assigned:item.assigned,at_ms:Number(m.time),phone,kind,detail:body||subject,source:'Gmail notice',thread:m.thread};
}
async function rfVExport(html,filename,own){
 const template=document.createElement('template');
 template.innerHTML=html;
 const doc=template.content,root=filename.split('/').pop(),out=[];
 const date=el=>Date.parse(el?.getAttribute('title')||el?.getAttribute('datetime')||'');
 const tel=el=>rfVNumber(el?.getAttribute('href')||el?.textContent);
 const messages=[...doc.querySelectorAll('.message')];
 const counts=new Map();
 async function put(at_ms,phone,kind,detail){
  if(!Number.isFinite(at_ms)||at_ms<946684800000||at_ms>Date.now()+86400000)return;
  const seed=JSON.stringify([at_ms,phone||root,kind,detail]);
  const count=counts.get(seed)||0;counts.set(seed,count+1);
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(seed+'#'+count));
  const eid='export:'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  out.push({eid,at_ms,phone,kind,detail:detail.slice(0,5000),source:'Google export'});
 }
 if(messages.length){
  const rows=messages.map(x=>{
   const n=tel(x.querySelector('.sender .tel,.sender a[href^="tel:"],a.tel'));
   const me=x.querySelector('.sender .fn,.fn')?.textContent.trim()==='Me'||!!(n&&n===own);
   const body=x.querySelector('q,.message-text,.content')?.textContent.trim()||'';
   return {n,me,time:date(x.querySelector('.dt,.published,time')),body:body||(x.querySelector('img,video,audio')?'[Attachment in export]':'')};
  });
  const peers=[...new Set(rows.filter(r=>!r.me&&r.n).map(r=>r.n))];
  const fileNumber=rfVNumber(root.split(/\s+-\s+Text\s+-/i)[0]);
  const to=peers.length===1?peers[0]:!peers.length&&fileNumber!==own?fileNumber:'';
  for(const r of rows)if(r.body)await put(r.time,r.me?to:r.n,r.me?'Text sent':r.n?'Text received':'Text direction unknown',r.body);
 }else{
  const name=root+' '+(doc.querySelector('title')?.textContent||'');
  const kind=/\b(?:missed|unanswered)\b/i.test(name)?'Missed call':/\bvoicemail\b/i.test(name)?'Voicemail':/\b(?:placed|outgoing|dialed)\b/i.test(name)?'Outgoing call':/\b(?:received|incoming)\b/i.test(name)?'Incoming call':'';
  if(kind){
   const nums=[...new Set([...doc.querySelectorAll('a.tel,a[href^="tel:"]')].map(tel).filter(n=>n&&n!==own))];
   const phone=nums.length===1?nums[0]:'';
   const info=[doc.querySelector('.duration')?.textContent,doc.querySelector('.transcript,.transcription')?.textContent].filter(Boolean).join(' · ');
   await put(date(doc.querySelector('.published,.dt,time')),phone,kind,info);
  }
 }
 return out;
}
// Extract only Voice HTML from the selected ZIP, never opening links or media.
async function* rfVFiles(files){
 const utf=new TextDecoder();let total=0;
 for(const file of files){
  if(/\.html?$/i.test(file.name)){
   if(file.size>12000000||(total+=file.size)>100000000)throw Error('Choose a smaller batch of HTML files.');
   yield [await file.text(),file.name];continue;
  }
  if(!/\.zip$/i.test(file.name))continue;
  const bad=()=>{throw Error('Use an ordinary Takeout ZIP or select the extracted Voice HTML files.')};
  const tail=new DataView(await file.slice(Math.max(0,file.size-65557)).arrayBuffer());
  let i=tail.byteLength-22;
  for(;i>=0&&tail.getUint32(i,true)!==0x06054b50;i--){}
  if(i<0)bad();
  const base=tail.getUint32(i+16,true),len=tail.getUint32(i+12,true);
  if(len>16000000||base+len>file.size)bad();
  const cd=new DataView(await file.slice(base,base+len).arrayBuffer());
  for(let j=0;j<len;){
   if(cd.getUint32(j,true)!==0x02014b50)bad();
   const h=k=>cd.getUint16(j+k,true),d=k=>cd.getUint32(j+k,true);
   const name=utf.decode(new Uint8Array(cd.buffer,j+46,h(28)));
   const method=h(10),size=d(24),offset=d(42),packed=d(20),encrypted=h(8)&1;
   j+=46+h(28)+h(30)+h(32);
   if(!/(?:^|\/)(?:Voice|Google Voice|Calls)\//i.test(name)||!(/\.html?$/i.test(name)))continue;
   if(encrypted||![0,8].includes(method)||size>12000000||(total+=size)>100000000)bad();
   const local=new DataView(await file.slice(offset,offset+30).arrayBuffer());
   if(local.getUint32(0,true)!==0x04034b50)bad();
   const at=offset+30+local.getUint16(26,true)+local.getUint16(28,true);
   if(at+packed>base)bad();
   let stream=file.slice(at,at+packed).stream();
   if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'));
   const bytes=new Uint8Array(size);let pos=0;
   for await(const chunk of stream){if(pos+chunk.length>size)bad();bytes.set(chunk,pos);pos+=chunk.length}
   if(pos!==size)bad();
   yield [utf.decode(bytes),name];
  }
 }
}

(function(){
 if(!window.rfMailOwner||window.rfReadOnly||!window.rfVApi)return;
 const api=window.rfVApi;
 const el=id=>document.getElementById('rfV'+id);
 const emit=(name,obj)=>window.dispatchEvent(new CustomEvent('rf-voice-'+name,{detail:JSON.stringify(obj)}));
 let events=[],mail=[],paired={},filter=false,page=0,busy,used=0,lastError='';
 const control=(act,index)=>emit('control',{act,index});
 const nameOf=g=>[db.stores.find(s=>s.id===g[0].storeId)?.name,g[0].customer,g[0].account].filter(Boolean).join(' · ');
 function feedback(message){
  lastError=message;
  if(el('Feedback'))el('Feedback').textContent=message;
 }
 function status(){
  if(!el('Panel'))return;
  el('Status').textContent=(paired.active?'Live log on · account '+(Number(paired.index)+1):paired.installed?'Live log off':'Add-on not detected')+' · '+Math.floor(used/240000)+'% of 24 MB used';
  el('Start').textContent=paired.active?'Stop live log':'Start live log';
  el('Index').disabled=!!paired.active;
  if(paired.active)el('Index').value=paired.index;
  el('Get').hidden=!!paired.installed;
 }
 window.addEventListener('rf-voice-status',e=>{paired=JSON.parse(e.detail)||{};status()});
 function allRows(){
  const groups=[...accountGroups(db.payments).values()],idx=rfVIndex(groups);
  const rows=events.concat(mail).map(e=>({...e,g:idx.resolve(e)})).sort((a,b)=>b.at_ms-a.at_ms);
  // Keep source records intact. Pair a matching web submission with one exported text only.
  const exported=new Map(),key=r=>JSON.stringify([r.phone,r.detail.trim().replace(/\s+/g,' ')]);
  for(const r of rows)if(r.phone&&r.kind==='Text sent'&&r.source==='Google export'){
   const k=key(r);if(!exported.has(k))exported.set(k,[]);exported.get(k).push(r);
  }
  const result=rows.filter(r=>{
   if(r.kind!=='Text submitted'||!r.phone)return true;
   const matches=exported.get(key(r))?.filter(x=>!x.seen&&x.g===r.g&&Math.abs(x.at_ms-r.at_ms)<30000);
   if(matches?.length!==1)return true;
   matches[0].seen=true;return false;
  });
  return {rows:result,idx,groups};
 }
 function entry(r,full){
  const d=document.createElement('details');d.style.cssText='padding:11px 0;border-bottom:1px solid #e3ebf2;overflow-wrap:anywhere';
  const label=full?(r.g?nameOf(r.g):'Needs review')+' · ':'';
  d.innerHTML='<summary style="cursor:pointer">'+esc(label+r.kind+' · '+(r.phone||'Unknown number')+' · '+new Date(r.at_ms).toLocaleString())+'</summary>'+
   '<small>'+esc(r.source)+(r.kind==='Text submitted'?' · Delivery unverified':'')+'</small>'+
   '<div dir="auto" style="margin:9px 0;white-space:pre-wrap;overflow-wrap:anywhere">'+esc(r.detail)+'</div>';
  if(r.source==='Gmail notice'&&/^[a-f0-9]{6,40}$/.test(r.thread)){
   const a=document.createElement('a');a.href='https://mail.google.com/mail/u/0/#all/'+r.thread;a.textContent='Gmail original';a.target='_blank';a.rel='noopener noreferrer';d.append(a,' ');
  }
  if(full){
   const b=document.createElement('button');b.className='light mini';b.textContent=r.g?'Change match':'Assign customer';d.append(b);
   b.onclick=()=>{
    b.remove();
    const form=document.createElement('div');form.className='tools';
    form.innerHTML='<input type="search" placeholder="Find customer" aria-label="Find customer"><select aria-label="Assign to customer" style="max-width:100%"></select><button class="primary">Save match</button>';
    d.append(form);
    const [search,pick,save]=form.children;
    const groups=[...accountGroups(db.payments).values()],candidates=rfVIndex(groups).lookup.get(r.phone);
    const labels=groups.map(g=>({g,name:nameOf(g)})).sort((a,b)=>Number(!!candidates?.has(b.g))-Number(!!candidates?.has(a.g)));
    search.oninput=()=>{
     pick.replaceChildren(new Option('Choose customer',''));
     for(const {g,name} of labels)if(name.toLowerCase().includes(search.value.toLowerCase()))pick.add(new Option((candidates?.has(g)?'Same number · ':'')+name,g[0].id));
    };
    search.oninput();search.focus();
    save.onclick=async()=>{
     if(!pick.value)return;
     save.disabled=true;
     try{
      const notice=r.source==='Gmail notice';
      await (notice?window.rfGApi:api)('assign',{seq:r.seq,row:pick.value});
      (notice?mail:events).find(x=>x.eid===r.eid).assigned=pick.value;
      if(notice)window.rfGAssigned?.(r.seq,pick.value);
      paint(true);
     }catch(e){feedback(e.message);save.disabled=false}
    };
   };
  }
  return d;
 }
 function paint(force=false){
  const panel=el('Panel'),history=el('History');
  if(!panel&&!history)return;
  const {rows,idx}=allRows();
  if(history){
   const g=idx.byId.get(history.dataset.row),hits=rows.filter(r=>g&&g===r.g);
   const title=history.querySelector('summary');
   title.textContent='Google Voice · '+hits.length+(hits.length?' · '+hits[0].kind+' · '+new Date(hits[0].at_ms).toLocaleDateString():'');
   const list=history.querySelector('div');
   if(force||!list.querySelector('details[open]')){
    list.replaceChildren();
    if(!hits.length)list.textContent=lastError||'No matched activity. Choose Client Connections to connect Voice or review unmatched numbers.';
    let count=0;
    const more=document.createElement('button');more.textContent='Show more';more.className='light';
    more.onclick=()=>{more.remove();for(const r of hits.slice(count,count+25))list.append(entry(r,false));count+=25;if(count<hits.length)list.append(more)};
    more.onclick();
   }
  }
  if(!panel)return;
  status();feedback(lastError);
  el('All').textContent='All activity ('+rows.length+')';
  el('Review').textContent='Needs review ('+rows.filter(r=>!r.g).length+')';
  el('Review').disabled=filter;el('All').disabled=!filter;
  const list=el('List');
  if(!force&&list.querySelector('details[open]'))return;
  const q=el('Search').value.trim().toLowerCase(),digits=q.replace(/\D/g,'');
  const shown=rows.filter(r=>(!filter||!r.g)&&(!q||r.kind.toLowerCase().includes(q)||(r.g&&nameOf(r.g).toLowerCase().includes(q))||(digits&&r.phone.includes(digits))));
  if(page*20>=shown.length)page=0;
  list.replaceChildren();
  if(!shown.length)list.textContent=filter?'No items need review.':'No matching calls or texts.';
  for(const r of shown.slice(page*20,page*20+20))list.append(entry(r,true));
  for(const [label,n] of [['Previous',-1],['Next',1]])if(page+n>=0&&(page+n)*20<shown.length){
   const b=document.createElement('button');b.className='light';b.textContent=label;b.onclick=()=>{page+=n;paint(true)};list.append(b);
  }
 }
 async function sync(){
  if(busy){await busy;return sync()}
  busy=(async()=>{
   let result;
   do{
    result=await api('list',{after:events.at(-1)?.seq||0});
    used=result.used;events.push(...result.items);
   }while(result.items.length===250);
   paint();
  })();
  try{await busy}catch(e){feedback('Voice history unavailable. '+e.message)}finally{busy=null}
 }
 async function importHistory(){
  const files=[...el('Upload').files],progress=el('Progress'),upload=el('Upload');
  const own=rfVNumber(el('Own').value);
  if(el('Own').value&&!own){progress.textContent='Enter a valid Voice number or leave it blank.';return}
  let skipped=0,added=0,total=0;
  upload.disabled=true;
  try{
   const incoming=[];
   progress.textContent='Reading history locally…';
   for await(const [html,name] of rfVFiles(files)){
    const rows=await rfVExport(html,name,own);
    if(!rows.length)skipped++;
    for(const r of rows)incoming.push(r);
    if(incoming.length>50000)throw Error('Choose a smaller group of files.');
   }
   const seen=new Set(events.map(e=>e.eid)),fresh=incoming.filter(e=>!seen.has(e.eid)&&seen.add(e.eid));
   if(!fresh.length){progress.textContent=incoming.length?'These records are already here.':'No supported Voice records found. Choose the Voice ZIP or extracted HTML files.';return}
   const idx=rfVIndex([...accountGroups(db.payments).values()]);
   const matches=fresh.filter(r=>idx.resolve(r)).length;
   if(!confirm('Save '+fresh.length+' new calls and texts in your private Remitford history? '+matches+' match a customer. '+(fresh.length-matches)+' need review. Only import your business history.')){progress.textContent='Import cancelled.';return}
   for(let i=0;i<fresh.length;i+=50){
    const chunk=fresh.slice(i,i+50);
    const r=await api('append',{events:chunk});added+=r.added;total+=chunk.length;
    progress.textContent='Checked '+total+' of '+fresh.length+'…';
   }
   progress.textContent='Added '+added+' records. '+skipped+' files had no supported activity.';
  }catch(e){progress.textContent='Added '+added+' records. '+e.message}
  finally{upload.value='';upload.disabled=false;sync()}
 }
 window.rfVMailList=items=>{mail=items.map(rfVNotification).filter(Boolean);paint()};
 window.rfVOpen=()=>{
  const p=el('Panel');
  if(p&&!p.dataset.ready){
   p.dataset.ready='1';
   for(let i=0;i<10;i++)el('Index').add(new Option('Google account '+(i+1)+' (/u/'+i+'/)',String(i)));
   const store=db.stores.find(s=>String(s.id)===document.getElementById('rfPhoneStore')?.value);
   el('Index').value=rfSlot(rfVoiceBase());el('Own').value=rfLine;
   el('Start').onclick=()=>{
    if(paired.active)return control('stop');
    if(!paired.installed){el('Setup').open=true;feedback('Download and load the Chrome add-on first, then refresh both tabs.');return}
    if(confirm('Log calls and submitted message text from all Google Voice tabs in this account slot to your owner history while this Remitford tab stays open? Use only your business account.')){
     feedback('');control('start',el('Index').value);
    }
   };
   el('Mail').onclick=()=>document.getElementById('rfGPanel')?.scrollIntoView({behavior:'smooth'});
   el('Settings').onclick=()=>window.rfSetupVoice();
   el('Upload').onchange=importHistory;
   el('Refresh').onclick=()=>{feedback('');control('status');sync();window.rfGOpen?.()};
   el('All').onclick=()=>{filter=false;page=0;paint(true)};
   el('Review').onclick=()=>{filter=true;page=0;paint(true)};
   el('Search').oninput=()=>{page=0;paint(true)};
   control('status');
  }
  sync();
 };
 window.rfVSection=()=>{setTimeout(window.rfVOpen,0);return "<div id=\"rfVPanel\" style=\"margin-top:16px;border-top:1px solid #dfebf6;padding-top:16px\">\n<div class=\"tools\"><strong>Calls &amp; texts</strong> <span id=\"rfVStatus\" role=\"status\">Checking connection…</span></div>\n<div class=\"tools\"><a id=\"rfVGet\" class=\"light\" download=\"Remitford-Voice.zip\" href=\"data:application/zip;base64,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\">Download Chrome add-on</a>\n<select id=\"rfVIndex\" aria-label=\"Voice account in this browser\" style=\"width:auto\"></select>\n<button class=\"primary\" id=\"rfVStart\">Start live log</button>\n<button class=\"light\" id=\"rfVRefresh\">Refresh</button></div>\n<details id=\"rfVSetup\"><summary>Setup and privacy</summary>\n<ol><li>Download and extract the add-on. Open <b>chrome://extensions</b> in Chrome, enable Developer mode and choose <b>Load unpacked</b>. Select the folder with manifest.json. Refresh both tabs.</li>\n<li>Choose your work account and press <b>Start live log</b>. Keep this Remitford tab open. Only use the selected Voice account slot for work. Stop the log before switching Google accounts.</li>\n<li>The add-on logs manual text submissions and visible active calls. Submission does not prove delivery. Unrecognized screens, brief calls and activity on other devices can be missed. No audio is captured.</li></ol>\n<p>For incoming texts, missed calls and voicemail, enable email notifications in Google Voice settings. Connect the same Gmail inbox under Email. Use a dedicated office inbox because Gmail import copies new inbox mail. Voice notices appear here.</p>\n<button class=\"light\" id=\"rfVSettings\">Voice settings</button> <button class=\"light\" id=\"rfVMail\">Email setup</button></details>\n<details style=\"margin:12px 0\"><summary>Import history from Google Voice</summary>\n<p>In <a href=\"https://takeout.google.com/settings/takeout/custom/voice\" target=\"_blank\" rel=\"noopener noreferrer\">Google Takeout</a>, export only Voice. Select the ZIP or the extracted call and text HTML files. Times, numbers and message text are read here. Only confirmed activity imports go to your owner inbox. No audio or pictures.</p>\n<label>Your Voice number <input type=\"tel\" id=\"rfVOwn\" placeholder=\"Optional, helps identify your texts\"></label>\n<input id=\"rfVUpload\" type=\"file\" multiple accept=\".html,.htm,.zip\"><div id=\"rfVProgress\" role=\"status\"></div></details>\n<div class=\"tools\"><button class=\"light\" id=\"rfVAll\">All activity</button><button class=\"light\" id=\"rfVReview\">Needs review</button>\n<input type=\"search\" id=\"rfVSearch\" placeholder=\"Customer, company or phone\" aria-label=\"Find voice activity\" style=\"max-width:260px\"></div>\n<p role=\"status\" id=\"rfVFeedback\" style=\"color:#8b3c0d\"></p><div id=\"rfVList\"></div></div>"};
 window.rfVHistory=p=>{setTimeout(window.rfVOpen,0);return '<details id="rfVHistory" style="padding:12px 18px" data-row="'+esc(p.id)+'"><summary>Google Voice</summary><div></div></details>'};
 window.addEventListener('rf-voice-event',async e=>{
  const r=JSON.parse(e.detail);
  if(!r||!/^web:[a-f0-9-]{36}$/.test(r.eid)||!['Outgoing call','Incoming call','Call in progress','Text submitted'].includes(r.kind)||Math.abs(Date.now()-r.at_ms)>120000||document.body.classList.contains('rf-cloud-locked'))return;
  const data={eid:r.eid,kind:r.kind,phone:rfVNumber(r.phone),at_ms:r.at_ms,detail:String(r.detail||'').slice(0,5000),source:'Chrome'};
  try{
   await api('append',{events:[data]});
   emit('saved',{eid:r.eid,ok:true});sync();
  }catch(err){
   emit('saved',{eid:r.eid,ok:false});feedback('Could not save Voice activity. '+err.message);
   alert('Remitford could not save this Voice event. '+err.message);
  }
 });
 document.body.setAttribute('data-rf-owner-voice','');
 setInterval(()=>{if(!document.hidden&&(el('Panel')||el('History'))){control('status');sync()}},60000);
})();

rfInstallSimpleWorkspace();

window.rfCloudAppReady=true;

/* Separate, transient, owner-only view. Never merge external rows into db. */
function rfReadFeed(){
 function parseCSV(text){const out=[];let row=[],field='',quoted=false;for(let i=0;i<text.length;i++){const ch=text[i];if(ch==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted}else if(ch===','&&!quoted){row.push(field);field=''}else if((ch==='\n'||ch==='\r')&&!quoted){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(x=>String(x).trim()))out.push(row);row=[];field=''}else field+=ch}if(quoted)throw Error('Unclosed CSV quote');row.push(field);if(row.some(x=>String(x).trim()))out.push(row);return out}
 function donorRows(list){
  const result=[];
  for(const c of list){
   if(!c||typeof c!=='object'||Array.isArray(c))throw Error('Unrecognized record');
   const get=(obj,...keys)=>{for(const k of keys){const a=obj[k];if(['string','number'].includes(typeof a)&&String(a).trim())return String(a).trim()}return ''};
   const name=get(c,'Donor','donorName','donor_name','donor','customer_name','customerName','name','customer','id','invoice_number','invoice','DonorFuse donor')||get(c.donor||c.customer||{},'name','fullName');
   if(!name)throw Error('Missing donor or customer name. Check the column headings.');
   const groups=[['Pledge',c.pledges],['Payment',c.payments],['Invoice',c.invoices]];
   function add(v,kind){
    if(!v||typeof v!=='object')throw Error('Unrecognized transaction');
    const id=get(v,'Payment','Pledge','paymentId','pledgeId','invoice_number','invoiceNumber','invoice','number')||(v!==c?get(v,'id'):'');
    const balance=get(v,'Balance','balance','Open balance','openBalance','amount_due','open_balance');
    const amount=get(v,'Payment amount','Amount','Pledge amount','amount','paymentAmount','pledgeAmount');
    const paid=get(v,'Paid','paid','amountPaid');
    const title=[name,get(c,'DonorFuse donor','donorId'),get(v,'Campaign','campaign'),get(v,'Kind','kind')||kind,id,amount&&'Amount '+amount,paid&&'Paid '+paid,balance&&'Balance '+balance,get(v,'Date','date')].filter(Boolean).join(' · ');
    result.push({c,i:v===c?null:v,title});
   }
   const n=result.length;
   for(const [kind,items] of groups)if(Array.isArray(items))for(const item of items)add(item,kind);
   if(result.length===n)add(c,c.Payment||c.paymentId?'Payment':c.Pledge||c.pledgeId?'Pledge':c.invoice||c.invoice_number||c.invoiceNumber?'Invoice':'');
  }
  return result;
 }
 function fromCSV(raw){
  const lines=parseCSV(raw.replace(/^\uFEFF/,''));
  if(lines.length<2)throw Error('No donor records found.');
  const headers=lines.shift().map(x=>x.trim());
  if(new Set(headers).size!==headers.length||headers.some(x=>!x))throw Error('Use unique, nonempty CSV headings.');
  return donorRows(lines.map(line=>{
   if(line.length!==headers.length)throw Error('CSV column counts differ. Check the export.');
   return Object.fromEntries(headers.map((h,j)=>[h,line[j]]));
  }));
 }

 if(!window.rfMailOwner||window.rfReadOnly)return;
 const d=document.createElement('dialog');
 d.style.cssText='width:min(940px,95vw);max-height:90vh;border:0;border-radius:16px;padding:24px;color:#123459';
 d.innerHTML='<button style="float:right" class="light" id="closeFeed">Close</button><h2>External accounts · Read only</h2><p>No changes are saved to either system. For API access, use a read-only key and an address confirmed by your provider.</p><section><label>Company<select></select></label><label>Donors, pledges or invoices endpoint<input type="url" autocomplete="off" placeholder="https://…"></label><label>Authentication<select><option>Bearer</option><option>X-API-Key</option></select></label><label>Read-only API key<input type="password" autocomplete="off"></label><p>Requires a browser-accessible JSON feed allowing requests from this site. Use a complete list of customers with invoices or individual invoice rows.</p><button class="primary">Connect</button></section><article hidden><strong></strong> <button class="light">Refresh now</button> <button class="light">Pause hourly refresh</button> <button class="light">Disconnect</button><input type="search" placeholder="Search customers or invoices"></article><p role="status"></p><div style="overflow:auto;max-height:48vh"></div>';
 const [company,auth]=d.querySelectorAll('select'),[url,key,search]=d.querySelectorAll('input'),[close,connect,refresh,pause,stop]=d.querySelectorAll('button');
 const form=d.querySelector('section'),top=d.querySelector('article'),status=d.querySelector('[role=status]'),out=d.querySelector('div');
 const file=node(form,'input','');file.type='file';file.accept='.csv';file.style.display='block';
 form.insertBefore(file,company.parentElement.nextSibling);
 file.before(node(form,'h3','DonorFuse · Open a CSV locally'),node(form,'p','Choose a Lines CSV with Donor and Payment columns. This preview stays in memory. No API key required.'));
 file.after(node(form,'h3','Or connect a compatible JSON API'));
 file.onchange=async()=>{
  const f=file.files[0];if(!f)return;
  clear();form.hidden=true;
  try{
   if(f.size>10*1024*1024)throw Error('Choose a CSV under 10 MB.');
   const data=await f.text();if(!d.open)return;
   rows=fromCSV(data);top.hidden=false;refresh.hidden=pause.hidden=true;
   top.querySelector('strong').textContent=company.selectedOptions[0].text+' · DonorFuse';
   status.textContent='Local file · '+f.name+' · No live connection';draw();
  }catch(e){form.hidden=false;status.textContent=e.message}
  finally{file.value=''}
 };
 db.stores.forEach(s=>company.add(new Option(s.name,s.id)));
 let rows=[],timer,request,last='',paused=false,endpoint,token='';
 function clear(){
  request?.abort();request=null;token=key.value=search.value=last=status.textContent='';rows=[];out.replaceChildren();top.hidden=true;form.hidden=false;paused=false;pause.textContent='Pause hourly refresh';refresh.hidden=pause.hidden=refresh.disabled=false;
 }
 function node(parent,tag,value){const e=document.createElement(tag);e.textContent=value??'';parent.append(e);return e}
 function draw(){
  out.replaceChildren();const q=search.value.toLowerCase();
  const matches=rows.filter(r=>r.title.toLowerCase().includes(q));
  node(out,'p',matches.length+' of '+rows.length+' records');
  for(const r of matches){
   const detail=node(out,'details','');detail.style.padding='10px';detail.style.borderBottom='1px solid #d8e4ef';
   node(detail,'summary',r.title).style.cursor='pointer';
   detail.ontoggle=()=>{if(!detail.open||detail.childElementCount>1)return;
    for(const x of [r.c,r.i])if(x)for(const [k,v] of Object.entries(x)){
     if(/key|password|token|secret|authorization/i.test(k)||v==null||['invoices','payments','pledges'].includes(k)&&r.i&&x===r.c)continue;
     if(typeof v==='object'){const box=node(detail,'details','');node(box,'summary',k);node(box,'pre',JSON.stringify(v,null,2)).style.whiteSpace='pre-wrap'}
     else node(detail,'p',k+' · '+v)
    }
   }
  }
 }
 async function read(){
  if(request||!token)return;
  const ctrl=request=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),25000);
  refresh.disabled=true;status.textContent='Reading records…';
  try{
   const headers={Accept:'application/json'};
   if(auth.value==='Bearer')headers.Authorization='Bearer '+token;else headers['X-API-Key']=token;
   const res=await fetch(endpoint,{method:'GET',headers,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:ctrl.signal});
   if(!res.ok)throw Error('API returned HTTP '+res.status);
   const body=await res.json();
   if(request!==ctrl)return;
   const data=body?.data??body, list=data?.donors??data?.pledges??data?.payments??data?.customers??data?.invoices??data?.results??data?.items??data;
   if(!Array.isArray(list)||body.error||body.success===false)throw Error('Expected a JSON customer or invoice list');
   rows=donorRows(list);last=new Date().toLocaleString();status.textContent='Last read '+last+' · Showing this response only. Additional pages are not loaded.';
   top.querySelector('strong').textContent=company.selectedOptions[0].text+' · '+endpoint.hostname;
   form.hidden=true;top.hidden=false;draw();
  }catch(e){if(request===ctrl){status.textContent=(e instanceof TypeError?'Could not read the feed. Check the endpoint and browser access (CORS).':e.message)+(last?' · Stale data from '+last:'');if(!last){token='';top.hidden=true;form.hidden=false}}}
  finally{clearTimeout(timeout);if(request===ctrl){request=null;refresh.disabled=false}}
 }
 connect.onclick=()=>{
  try{endpoint=new URL(url.value);if(!company.value||endpoint.protocol!=='https:'||endpoint.username||endpoint.password||endpoint.hash||!key.value.trim())throw Error()}
  catch{status.textContent='Choose a company, enter a trusted HTTPS URL and a read-only key.';return}
  if(!confirm('Send this key to '+endpoint.origin+' for '+company.selectedOptions[0].text+'?'))return;
  token=key.value.trim();key.value='';form.hidden=true;top.hidden=false;read();
 };
 refresh.onclick=read;search.oninput=draw;stop.onclick=()=>{clear();url.value=''};
 pause.onclick=()=>{paused=!paused;pause.textContent=paused?'Resume hourly refresh':'Pause hourly refresh'};
 close.onclick=()=>d.close();d.onclose=()=>{clearInterval(timer);clear();watch.disconnect();d.remove()};
 const watch=new MutationObserver(()=>{if(document.body.classList.contains('rf-cloud-locked'))d.close()});
 watch.observe(document.body,{attributes:true,attributeFilter:['class']});
 document.body.append(d);d.showModal();
 timer=setInterval(()=>{if(!paused&&token)read()},3600000);
}
