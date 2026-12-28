/** Remitford central Gmail inbox. Runs in the collectpeak3221@gmail.com Google account.
 * Set Script Properties REMITFORD_BILL_IMPORT_TOKEN to the SAME random 32+ character secret
 * configured in Supabase Edge Function secrets. Never put tokens in this source file.
 * Set a time-driven trigger for remitfordImportBills (every 5 minutes).
 */
const REMITFORD_INTAKE_URL="https://zitfopzligtwvzvljozb.supabase.co/functions/v1/remitford-bill-intake";
function remitfordImportBills(){
 const props=PropertiesService.getScriptProperties();
 const token=props.getProperty("REMITFORD_BILL_IMPORT_TOKEN");
 if(!token || token.length<32) throw Error("Configure the import token in Script Properties first.");
 const account=Session.getEffectiveUser().getEmail().toLowerCase();
 if(account!=="collectpeak3221@gmail.com")throw Error("Run only as collectpeak3221@gmail.com");
 const messages=[];
 const query="in:anywhere -in:trash -in:spam newer_than:30d";
 for(let offset=0;offset<1000;offset+=50){
   const threads=GmailApp.search(query,offset,50);
   if(!threads.length)break;
   for(const thread of threads)for(const message of thread.getMessages()){
     if(message.getDate().getTime()>=Date.now()-30*86400000)messages.push(message);
   }
   if(threads.length<50)break;
 }
 let examined=0,candidates=0,posted=0,review=0,duplicates=0;
 for(const m of messages){
   if(m.isDraft())continue;
   examined++;
   const attachments=m.getAttachments({includeInlineImages:false});
   const body=m.getPlainBody().slice(0,12000);
   const subject=m.getSubject();
   const company=(subject+"\n"+body).match(/(?:company|creditor|store)\s*[:\-]\s*([^\n\r]+)/i)?.[1]?.trim()||null;
   const customer=(subject+"\n"+body).match(/(?:customer|debtor|account name)\s*[:\-]\s*([^\n\r]+)/i)?.[1]?.trim()||null;
   const invoice=(subject+"\n"+body).match(/(?:invoice\s*(?:no\.?|number|#))\s*[:#\-]?\s*([A-Za-z0-9-]+)/i)?.[1]||null;
   const content=subject+"\n"+body;
   const documentAttachments=attachments.filter(a=>/\.(pdf|csv|xlsx?|docx?)$/i.test(a.getName()) || /application\/(pdf|vnd\.openxmlformats-officedocument|ms-excel)/i.test(a.getContentType()));
   const invoiceTerms=/\b(invoice|statement|bill(?:ing)?|balance due|amount due|payment due|outstanding balance|account receivable|total due|past due|remittance)\b/i;
   const financialFields=/(?:\$\s*[\d,]+(?:\.\d{2})?|\b(?:USD|total|balance|amount)\s*[:\-]?\s*[\d,]+(?:\.\d{2})?)/i;
   const obviousMarketing=/\b(unsubscribe|special offer|discount code|shop now|limited.time offer)\b/i.test(content);
   const lines=body.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
   const cents=s=>Math.round(Number(s.replace(/,/g,""))*100);
   const label=s=>s.trim().toLowerCase().replace(/[\s:;,.\-]+$/g,"");
   const summaryLabel=/^(?:sub[ -]?total|grand[ -]?total|invoice total|total(?: due| amount)?|balance(?: due)?|amount(?: due)?|outstanding balance|payment due)$/i;
   const adjustmentLabel=/^(?:payments?|paid|credits?|discounts?|deposit|refund|previous balance|prior balance|opening balance|balance forward|amount paid|less|adjustment)(?:\b|$)/i;
   const summaryRows=lines.map(line=>line.match(/^(.{2,120}?)\s*[:\-]?\s*\$?\s*([\d,]+(?:\.\d{2})?)\s*$/)).filter(m=>m&&summaryLabel.test(label(m[1])));
   const amountText=summaryRows.find(m=>!/^sub[ -]?total$/i.test(label(m[1])))?.[2]||null;
   const rawItemLines=lines.map(line=>line.match(/^(.{2,120}?)\s+(?:\$\s*)?([\d,]+\.\d{2})\s*$/)).filter(Boolean);
   const itemLines=rawItemLines.filter(m=>!summaryLabel.test(label(m[1]))&&!adjustmentLabel.test(label(m[1])));
   const hasAdjustment=lines.some(line=>adjustmentLabel.test(label(line))&&/\d[\d,]*(?:\.\d{2})?\s*$/.test(line));
   const itemTotal=itemLines.reduce((sum,match)=>sum+Math.round(Number(match[2].replace(/,/g,""))*100),0)/100;
   const summaryConflict=summaryRows.some(m=>cents(m[2])!==Math.round(itemTotal*100));
   const amountForImport=hasAdjustment || summaryConflict || (summaryRows.length>0&&!itemLines.length) ? null : (itemLines.length?itemTotal:(amountText?Number(amountText.replace(/,/g,"")):null));
   const plainItemInvoice=itemLines.length>=1 && itemTotal>0 && !obviousMarketing;
   const firstLine=lines[0]||"";
   const customerFromFirstLine=firstLine.match(/^([A-Za-z][A-Za-z .'-]{2,65}?)\s+(?=(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4})/)?.[1]?.trim()||null;
   const inferredCustomer=customer||(plainItemInvoice?customerFromFirstLine:null);
   const inferredCompany=company||(plainItemInvoice?subject.trim():null);
   const contactLine=lines.find(x=>inferredCustomer&&x.toLowerCase().includes(inferredCustomer.toLowerCase()))||"";
   const phoneMatches=[...contactLine.matchAll(/(?:\+?1[\s.-]?)?\(?([2-9]\d{2})\)?[\s.-]?([2-9]\d{2})[\s.-]?(\d{4})/g)].map(m=>m[1]+m[2]+m[3]);
   const contactEmail=(contactLine.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)||[])[0]||null;

   const looksLikeBill=Boolean(plainItemInvoice || invoice || (customer && amountText) || documentAttachments.length || (invoiceTerms.test(content) && financialFields.test(content) && !obviousMarketing));
   if(looksLikeBill)candidates++;
   const payload={classification:looksLikeBill?"invoice_candidate":(obviousMarketing?"advertisement":"other"),gmail_message_id:m.getId(),inbox_address:account,sender_address:m.getFrom(),subject,received_at:m.getDate().toISOString(),company_name:inferredCompany,customer_name:inferredCustomer,customer_phone:phoneMatches[0]||null,customer_phone2:phoneMatches[1]||null,customer_email:contactEmail,invoice_number:invoice,invoice_amount:amountForImport,email_body:body,line_items:itemLines.slice(0,200).map(m=>({description:m[1].trim(),quantity:1,unit_price:Number(m[2].replace(/,/g,"")),amount:Number(m[2].replace(/,/g,""))})),attachment_metadata:attachments.map(a=>({name:a.getName(),mimeType:a.getContentType()}))};
   const response=UrlFetchApp.fetch(REMITFORD_INTAKE_URL,{method:"post",contentType:"application/json",headers:{"x-remitford-import-token":token},payload:JSON.stringify(payload),muteHttpExceptions:true});
   if(response.getResponseCode()>=300)throw Error("Bill import failed: HTTP "+response.getResponseCode()+"; subject: "+subject);
   let result={};try{result=JSON.parse(response.getContentText());}catch(e){}
   if(result.status==="imported")posted++;
   else if(result.status==="duplicate")duplicates++;
   else if(looksLikeBill)review++;
   console.log("Email: "+subject+" => "+(result.status||"unknown")+(result.reason?" ("+result.reason+")":""));
 }
 console.log("Remitford scan complete: "+examined+" messages checked; "+candidates+" invoice candidates; "+posted+" imported; "+review+" pending review; "+duplicates+" duplicates.");
}