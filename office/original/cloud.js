/* Compatibility transport for the original data model. No local records or server-side secrets. */
(() => {
  'use strict';
  const BASE='https://zitfopzligtwvzvljozb.supabase.co';
  const KEY='sb_publishable_3Y9FqriNx5qPdZpwyf6T9w_4XbyC6yW';
  let session=null;
  window.rfReadOnly=false;
  window.rfWorkerAccess=null;
  const memory=new Map();
  window.rfTransientStorage={getItem:k=>memory.has(k)?memory.get(k):null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)};
  const headers=()=>({'apikey':KEY,'Authorization':'Bearer '+session.access_token});
  async function request(path,{method='GET',body,raw=false}={}){
    const res=await fetch(BASE+path,{method,headers:{...headers(),...(body instanceof Blob?{'Content-Type':body.type||'application/octet-stream'}:{'Content-Type':'application/json'})},body:body instanceof Blob?body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
    if(!res.ok){let error=await res.json().catch(()=>({}));throw Error(error.message||error.msg||error.error||('HTTP '+res.status));}
    if(raw)return res.blob();if(res.status===204)return null;return res.json().catch(()=>null);
  }
  async function refresh(){
    if(!session)throw Error('Sign in required');
    if(session.expires_at>Date.now()/1000+90)return;
    const res=await fetch(BASE+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:session.refresh_token})});
    if(!res.ok)throw Error('Session expired; please sign in again.');
    session=await res.json();session.expires_at=Math.floor(Date.now()/1000)+session.expires_in;
  }
  function sync(path,body){
    if(!session||session.expires_at<=Date.now()/1000+5)throw Error('Session expired. Refresh or sign in again before saving.');
    const x=new XMLHttpRequest();x.open('POST',BASE+path,false);
    for(const [k,v] of Object.entries({...headers(),'Content-Type':'application/json'}))x.setRequestHeader(k,v);
    x.send(JSON.stringify(body));
    let data={};try{data=JSON.parse(x.responseText)}catch{}
    if(x.status<200||x.status>=300)throw Error(data.message||data.error||('Cloud request failed: '+x.status));
    return data;
  }
  window.rfCloudRecords=(method,data)=>{
    if(method==='GET')return sync('/rest/v1/rpc/remitford_original_read',{});
    try{const result=sync('/rest/v1/rpc/remitford_original_write',{p_revision:data.revision,p_data:data.data});window.rfCloudWriteFailed=false;return result}
    catch(error){window.rfCloudWriteFailed=true;throw error}
  };
  window.rfCloudSafeLink=value=>{try{const u=new URL(String(value));return ['https:','http:'].includes(u.protocol)?u.href:'#'}catch{return '#'}};
  window.rfVApi=async(op,data={})=>{await refresh();return request('/rest/v1/rpc/rf_voice_activity',{method:'POST',body:{op,data}})};
  window.rfGApi=async(op,data={})=>{await refresh();return request('/rest/v1/rpc/rf_gmail_sync',{method:'POST',body:{op,data}})};
  window.rfGTemplate=(key,inbox)=>'function verifyBillingInbox() { if (Session.getEffectiveUser().getEmail().toLowerCase() !== '+JSON.stringify(inbox)+') throw Error("Switch to the dedicated billing Gmail account first."); }\n'+"function startRemitford() {\n  verifyBillingInbox();\n  stopRemitford();\n  const props = PropertiesService.getScriptProperties();\n  if (!props.getProperty('since')) props.setProperty('since', String(Date.now()));\n  checkInbox();\n  ScriptApp.newTrigger('checkInbox').timeBased().everyMinutes(10).create();\n}\n\nfunction stopRemitford() {\n  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'checkInbox').forEach(t => ScriptApp.deleteTrigger(t));\n}\n\nfunction checkInbox() {\n  verifyBillingInbox();\n  const lock = LockService.getScriptLock();\n  if (!lock.tryLock(1000)) return;\n  try {\n    const props = PropertiesService.getScriptProperties();\n    const start = Number(props.getProperty('since'));\n    if (!start) throw Error('Run startRemitford first');\n    const end = Date.now();\n    const query = 'in:inbox after:' + Math.floor((start-60000)/1000) + ' before:' + (Math.ceil(end/1000)+1);\n    const send = messages => {\n      const result = UrlFetchApp.fetch('ENDPOINT', {\n        method:'post', contentType:'application/json', headers:{apikey:'PUBLICKEY'},\n        payload:JSON.stringify({op:'receive',data:{key:'PAIRKEY', messages}}), muteHttpExceptions:true\n      });\n      if (result.getResponseCode() !== 200 || result.getContentText().trim() !== 'true')\n        throw Error('Remitford sync failed. Check connection and storage in Email.');\n    };\n    let batch = [];\n    for (let offset=0; ; offset+=30) {\n      const threads = GmailApp.search(query,offset,30);\n      for (const thread of threads) {\n        for (const m of thread.getMessages()) {\n          const time = m.getDate().getTime();\n          if (time < start || time >= end || !m.isInInbox() || m.isDraft()) continue;\n          const body = m.getPlainBody();\n          batch.push({id:m.getId(),thread:thread.getId(),time,from:m.getFrom().slice(0,300),\n            subject:m.getSubject().slice(0,500),body:body.slice(0,6000),more:body.length>6000,\n            files:m.getAttachments({includeInlineImages:false}).slice(0,12).map(f=>String(f.getName()).slice(0,100))});\n          if (batch.length===10) {send(batch);batch=[];}\n        }\n      }\n      if (threads.length<30) break;\n    }\n    send(batch);\n    props.setProperty('since',String(Math.max(start,end-600000)));\n  } finally { lock.releaseLock(); }\n}".replace('ENDPOINT',BASE+'/rest/v1/rpc/rf_gmail_sync').replace('PUBLICKEY',KEY).replace('PAIRKEY',key);
  window.rfMailService=async(data)=>{await refresh();return request('/functions/v1/remitford-direct-email',{method:'POST',body:data})};
  window.rfCloudRefresh=async()=>{await refresh();return request('/rest/v1/rpc/remitford_original_read',{method:'POST',body:{}})};
  window.rfCloudDocument=async (mode,fn)=>{
    await refresh();
    let action,args;
    const o={getAll:()=>{action='all'},get:id=>{action='get';args=id},put:item=>{action='put';args=item},delete:id=>{action='delete';args=id}};
    fn(o);
    const catalog='/rest/v1/remitford_original_files';
    const blobPath=p=>'/storage/v1/object/authenticated/remitford-documents/'+p.split('/').map(encodeURIComponent).join('/');
    const row=async id=>(await request(catalog+'?id=eq.'+encodeURIComponent(id)+'&select=*'))?.[0];
    const hydrate=async x=>({...x,key:x.doc_key,modified:Number(x.modified),date:x.created_at,blob:await request(blobPath(x.path),{raw:true})});
    if(action==='all')return Promise.all((await request(catalog+'?select=*')).map(hydrate));
    if(action==='get'){const x=await row(args);return x?hydrate(x):null}
    if(action==='put'){
      let x=args,prev=await row(x.id);if(prev){
        await request(catalog+'?id=eq.'+encodeURIComponent(x.id),{method:'PATCH',body:{name:x.name,notes:x.notes||''}});return x.id;
      }
      if(!(x.blob instanceof Blob)||x.blob.size>15*1024*1024)throw Error('Document is missing or larger than 15 MB');
      const store=[...db.stores].find(s=>s.docKey===x.key)||db.stores.find(s=>db.payments.some(p=>p.storeId===s.id&&p.docKey===x.key));
      if(!store)throw Error('Document does not belong to an approved store');
      const ids=await request('/rest/v1/rpc/remitford_original_store_ids',{method:'POST',body:{}});
      const id=ids[store.id];if(!id)throw Error('Store access is unavailable');
      const path=id+'/original/'+x.id;
      await request('/storage/v1/object/remitford-documents/'+path,{method:'POST',body:x.blob});
      try{await request(catalog,{method:'POST',body:{id:x.id,store_id:id,original_store_id:store.id,doc_key:x.key,name:x.name,size:x.blob.size,modified:x.modified||0,notes:x.notes||'',path}})}
      catch(e){throw Error('File upload accepted, but catalog save failed. Contact your administrator. '+e.message)}
      return x.id;
    }
    if(action==='delete'){
      const x=await row(args);if(!x)throw Error('Document unavailable');
      await request('/storage/v1/object/remitford-documents',{method:'DELETE',body:{prefixes:[x.path]}});
      await request(catalog+'?id=eq.'+encodeURIComponent(x.id),{method:'DELETE'});return;
    }
    throw Error('Unsupported document operation');
  };
  window.rfCloudManageUser=async (input)=>{await refresh();const ids=await request('/rest/v1/rpc/remitford_original_store_ids',{method:'POST',body:{}});return request('/rest/v1/rpc/remitford_manage_worker',{method:'POST',body:{p_email:input.email,p_name:input.name,p_active:input.active,p_store:ids[input.store],p_view:input.view,p_add:input.add,p_edit:input.edit,p_delete:input.delete}})};
  window.rfBillImportHistory=async()=>{
    if(!window.rfMailOwner){alert('Only the Remitford owner can view the billing inbox history.');return;}
    let overlay=document.getElementById('rfBillImportOverlay');
    if(!overlay){overlay=document.createElement('section');overlay.id='rfBillImportOverlay';overlay.style.cssText='position:fixed;inset:0;z-index:99999;background:#f4f7fb;color:#15263c;overflow:auto;padding:24px;font:14px Arial,sans-serif';document.body.append(overlay)}
    const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    overlay.innerHTML='<div style="max-width:1200px;margin:auto"><button id="rfBillClose" style="float:right;padding:10px 18px">Close</button><h1>Invoice Import History</h1><p>Billing inbox: collectpeak3221@gmail.com · Separate from Google Voice</p><button id="rfBillRefresh">Refresh</button> <select id="rfBillFilter"><option value="all">All emails</option><option value="imported">Imported</option><option value="review">Needs review</option><option value="ignored">Ignored</option><option value="duplicate">Duplicate</option><option value="error">Error</option></select><p id="rfBillSummary">Loading…</p><div id="rfBillResults"></div></div>';
    overlay.querySelector('#rfBillClose').onclick=()=>overlay.remove();
    let rows=[];
    function draw(){const f=overlay.querySelector('#rfBillFilter').value;const visible=rows.filter(x=>f==='all'||x.status===f);overlay.querySelector('#rfBillSummary').textContent=rows.length+' emails recorded · '+rows.filter(x=>x.status==='imported').length+' imported · '+rows.filter(x=>x.status==='ignored').length+' ignored · '+rows.filter(x=>x.status==='review').length+' need review';overlay.querySelector('#rfBillResults').innerHTML='<div style="overflow:auto;background:white;border-radius:12px;border:1px solid #dce5ee"><table style="width:100%;border-collapse:collapse;text-align:left"><thead><tr>'+['Received','Email subject / Sender','Status','Store / Customer','Invoice / Amount','Notes'].map(s=>'<th style="padding:12px;border-bottom:1px solid #ddd">'+s+'</th>').join('')+'</tr></thead><tbody>'+visible.map(x=>'<tr>'+[new Date(x.received_at||x.created_at).toLocaleString(),'<b>'+esc(x.subject)+'</b><div style="color:#667">'+esc(x.sender_address)+'</div>',esc(x.status),esc(x.store_name||x.company_name)+'<div>'+esc(x.matched_customer||x.customer_name)+'</div>',esc(x.saved_invoice_number||x.invoice_number|| (x.invoice_id?'Saved invoice':'—'))+'<div>'+(x.invoice_amount==null?'':'{try{await request('/auth/v1/logout',{method:'POST'})}catch{}session=null;memory.clear();location.reload()};
  document.addEventListener('DOMContentLoaded',()=>{
    const login=document.getElementById('rfWelcome'), form=document.getElementById('rfCloudForm'), status=document.getElementById('rfCloudStatus');
    login.hidden=false;
    form.onsubmit=async e=>{
      e.preventDefault();const button=form.querySelector('button');button.disabled=true;status.textContent='Signing in…';
      try{
        const res=await fetch(BASE+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({email:document.getElementById('rfCloudEmail').value.trim().toLowerCase(),password:document.getElementById('rfCloudPassword').value})});
        const token=await res.json();if(!res.ok)throw Error('Incorrect email or password');
        session=token;session.expires_at=Math.floor(Date.now()/1000)+Number(token.expires_in||3600);
        if(!await request('/rest/v1/rpc/remitford_email_status',{method:'POST',body:{}}))throw Error('Your employee access is inactive.');
        const user=await request('/auth/v1/user');
        const staff=(await request('/rest/v1/remitford_staff?user_id=eq.'+encodeURIComponent(user.id)+'&select=role,active'))?.[0];
        if(!staff?.active)throw Error('Your employee access is inactive.');
        const permissions=await request('/rest/v1/remitford_store_access?user_id=eq.'+encodeURIComponent(user.id)+'&select=store_id,can_view,can_add,can_edit,can_delete');
        window.rfMailOwner=staff.role==='owner';if(window.rfMailOwner)rfInstallBillHistoryButton();
        window.rfWorkerAccess=permissions;
        window.rfReadOnly=staff.role==='worker' && !permissions.some(p=>p.can_add||p.can_edit||p.can_delete);
        document.body.classList.toggle('rf-viewer',window.rfReadOnly);
        await request('/rest/v1/rpc/remitford_original_read',{method:'POST',body:{}});
        document.getElementById('rfCloudPassword').value='';
        const script=document.createElement('script');script.src='original-app.js?v=store-mail-1225d';script.onload=()=>{if(window.rfCloudAppReady){login.hidden=true;document.body.classList.remove('rf-cloud-locked')}else{status.textContent='The original office did not finish loading. Refresh this page and try again.';button.disabled=false}};script.onerror=()=>{status.textContent='Application failed to load.';button.disabled=false};document.body.append(script);
        setInterval(()=>refresh().catch(()=>{status.textContent='Session expired. Sign in again.';login.hidden=false;document.body.classList.add('rf-cloud-locked');button.disabled=true}),45000);
      }catch(err){session=null;status.textContent=err.message;button.disabled=false}
    };
  });
})();
+Number(x.invoice_amount).toLocaleString('en-US',{minimumFractionDigits:2}))+'</div>',esc(x.review_reason)].map(s=>'<td style="padding:12px;border-bottom:1px solid #e7edf3;vertical-align:top">'+s+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+(visible.length?'':'<p>No records in this filter.</p>')}
    async function load(){overlay.querySelector('#rfBillSummary').textContent='Loading…';try{await refresh();rows=await request('/rest/v1/rpc/remitford_bill_import_history',{method:'POST',body:{}});draw()}catch(e){overlay.querySelector('#rfBillSummary').textContent='Could not load import history: '+e.message}}
    overlay.querySelector('#rfBillRefresh').onclick=load;overlay.querySelector('#rfBillFilter').onchange=draw;await load();
  };
  function rfInstallBillHistoryButton(){if(!window.rfMailOwner||document.getElementById('rfBillHistoryButton'))return;const b=document.createElement('button');b.id='rfBillHistoryButton';b.type='button';b.textContent='Invoice Import History';b.style.cssText='position:fixed;bottom:18px;right:18px;z-index:9000;background:#173f73;color:white;border:0;border-radius:10px;padding:13px 18px;box-shadow:0 4px 18px #0003;cursor:pointer;font-weight:bold';b.onclick=()=>window.rfBillImportHistory();document.body.append(b)}
  window.rfCloudSignOut=async()=>{try{await request('/auth/v1/logout',{method:'POST'})}catch{}session=null;memory.clear();location.reload()};
  document.addEventListener('DOMContentLoaded',()=>{
    const login=document.getElementById('rfWelcome'), form=document.getElementById('rfCloudForm'), status=document.getElementById('rfCloudStatus');
    login.hidden=false;
    form.onsubmit=async e=>{
      e.preventDefault();const button=form.querySelector('button');button.disabled=true;status.textContent='Signing in…';
      try{
        const res=await fetch(BASE+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({email:document.getElementById('rfCloudEmail').value.trim().toLowerCase(),password:document.getElementById('rfCloudPassword').value})});
        const token=await res.json();if(!res.ok)throw Error('Incorrect email or password');
        session=token;session.expires_at=Math.floor(Date.now()/1000)+Number(token.expires_in||3600);
        if(!await request('/rest/v1/rpc/remitford_email_status',{method:'POST',body:{}}))throw Error('Your employee access is inactive.');
        const user=await request('/auth/v1/user');
        const staff=(await request('/rest/v1/remitford_staff?user_id=eq.'+encodeURIComponent(user.id)+'&select=role,active'))?.[0];
        if(!staff?.active)throw Error('Your employee access is inactive.');
        const permissions=await request('/rest/v1/remitford_store_access?user_id=eq.'+encodeURIComponent(user.id)+'&select=store_id,can_view,can_add,can_edit,can_delete');
        window.rfMailOwner=staff.role==='owner';
        window.rfWorkerAccess=permissions;
        window.rfReadOnly=staff.role==='worker' && !permissions.some(p=>p.can_add||p.can_edit||p.can_delete);
        document.body.classList.toggle('rf-viewer',window.rfReadOnly);
        await request('/rest/v1/rpc/remitford_original_read',{method:'POST',body:{}});
        document.getElementById('rfCloudPassword').value='';
        const script=document.createElement('script');script.src='original-app.js?v=store-mail-1225d';script.onload=()=>{if(window.rfCloudAppReady){login.hidden=true;document.body.classList.remove('rf-cloud-locked')}else{status.textContent='The original office did not finish loading. Refresh this page and try again.';button.disabled=false}};script.onerror=()=>{status.textContent='Application failed to load.';button.disabled=false};document.body.append(script);
        setInterval(()=>refresh().catch(()=>{status.textContent='Session expired. Sign in again.';login.hidden=false;document.body.classList.add('rf-cloud-locked');button.disabled=true}),45000);
      }catch(err){session=null;status.textContent=err.message;button.disabled=false}
    };
  });
})();
