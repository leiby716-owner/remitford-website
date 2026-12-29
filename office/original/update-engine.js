/* Remitford Office update package validation. No execution of package code. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.rfUpdateEngine=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const format='remitford-office-update-v1',max=60000;
function parse(raw){
 if(typeof raw!=='string'||raw.length>max)throw Error('Update must be under 60,000 characters. Ask for smaller patches.');
 let p;try{p=JSON.parse(raw)}catch{throw Error('Paste a valid JSON update package, not a raw script.')}
 if(!p||p.format!==format||!Array.isArray(p.changes)||p.changes.length<1||p.changes.length>40)throw Error('Not a Remitford Office update package.');
 if(typeof p.summary!=='string'||!p.summary.trim()||p.summary.length>160)throw Error('Include a short summary.');
 if(p.base!==undefined&&!/^[a-f0-9]{64}$/.test(p.base))throw Error('Invalid base version hash.');
 for(const c of p.changes){if(!c||typeof c.find!=='string'||!c.find.length||typeof c.replace!=='string'||c.find===c.replace)throw Error('Each change must have different find and replace text.');if(c.path&&c.path!=='office/original/original-app.js')throw Error('Only Office application changes are supported.')}
 return {format,summary:p.summary.trim(),...(p.base?{base:p.base}:{}),changes:p.changes.map(c=>({find:c.find,replace:c.replace}))};
}
function apply(source,p){
 if(typeof source!=='string'||!source.includes('function viewUpdates()'))throw Error('Current Office source is incompatible.');
 let result=source;
 for(let i=0;i<p.changes.length;i++){const c=p.changes[i],at=result.indexOf(c.find);if(at<0)throw Error('Change '+(i+1)+' does not match the current version. Request a new patch.');if(result.indexOf(c.find,at+1)>=0)throw Error('Change '+(i+1)+' is not unique. Request a more specific patch.');result=result.slice(0,at)+c.replace+result.slice(at+c.find.length);}
 if(result===source||!result.includes('function viewUpdates()')||result.length>3000000)throw Error('Update is empty, incompatible or too large.');
 return result;
}
return {format,max,parse,apply};
});
