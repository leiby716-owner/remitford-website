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
 const messages=GmailApp.search("in:anywhere -in:trash -in:spam newer_than:30d",0,50).flatMap(t=>t.getMessages());
 for(const m of messages){
   if(m.isDraft())continue;
   const attachments=m.getAttachments({includeInlineImages:false});
   const body=m.getPlainBody().slice(0,12000);
   const subject=m.getSubject();
   const company=(subject+"\n"+body).match(/(?:company|creditor|store)\s*[:\-]\s*([^\n\r]+)/i)?.[1]?.trim()||null;
   const customer=(subject+"\n"+body).match(/(?:customer|debtor|account name)\s*[:\-]\s*([^\n\r]+)/i)?.[1]?.trim()||null;
   const invoice=(subject+"\n"+body).match(/(?:invoice\s*(?:no\.?|number|#))\s*[:#\-]?\s*([A-Za-z0-9-]+)/i)?.[1]||null;
   const amountText=(subject+"\n"+body).match(/(?:amount|balance|total)\s*[:\-]?\s*\$?([\d,]+(?:\.\d{2})?)/i)?.[1];
   const payload={gmail_message_id:m.getId(),inbox_address:account,sender_address:m.getFrom(),subject,received_at:m.getDate().toISOString(),company_name:company,customer_name:customer,invoice_number:invoice,invoice_amount:amountText?Number(amountText.replace(/,/g,"")):null,attachment_metadata:attachments.map(a=>({name:a.getName(),mimeType:a.getContentType()}))};
   const response=UrlFetchApp.fetch(REMITFORD_INTAKE_URL,{method:"post",contentType:"application/json",headers:{"x-remitford-import-token":token},payload:JSON.stringify(payload),muteHttpExceptions:true});
   if(response.getResponseCode()>=300)throw Error("Bill import failed: HTTP "+response.getResponseCode());
 }
}
