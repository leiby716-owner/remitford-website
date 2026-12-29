'use strict';
const fs=require('node:fs'),cp=require('node:child_process'),crypto=require('node:crypto'),engine=require('../office/original/update-engine.js');
const root='office/original/',sourcePath=root+'original-app.js',manifestPath=root+'update-version.json';
const sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const git=(...args)=>cp.execFileSync('git',args,{encoding:'utf8',maxBuffer:5*1024*1024}).trim();
const source=fs.readFileSync(sourcePath,'utf8'),head=git('rev-parse','HEAD');
const mode=process.env.RF_MODE;
let next,summary;
if(mode==='update'){
 const p=engine.parse(process.env.RF_PACKAGE||'');
 if(!p.base||p.base!==sha(source))throw Error('Base version changed. Preview the patch again in Remitford.');
 next=engine.apply(source,p);summary=p.summary;
}else if(mode==='rollback'){
 const prior=JSON.parse(fs.readFileSync(manifestPath,'utf8')).previousCommit;
 if(!/^[0-9a-f]{40}$/.test(prior||''))throw Error('No previous installed software version is recorded.');
 cp.execFileSync('git',['merge-base','--is-ancestor',prior,'HEAD']);
 next=cp.execFileSync('git',['show',prior+':'+sourcePath],{encoding:'utf8',maxBuffer:5*1024*1024});
 if(next===source)throw Error('The previous software is already installed.');
 if(!next.includes('function viewUpdates()'))throw Error('Previous source is incompatible.');
 summary='Restore previous Office software version';
}else throw Error('Unsupported update mode.');
fs.writeFileSync(sourcePath,next);
cp.execFileSync(process.execPath,['--check',sourcePath],{stdio:'inherit'});
const version=sha(next).slice(0,16);
const cloud=root+'cloud.js',index=root+'index.html';
function change(path,pattern,newValue){const old=fs.readFileSync(path,'utf8'),next=old.replace(pattern,newValue);if(next===old)throw Error('Version reference is missing: '+path);fs.writeFileSync(path,next)}
change(cloud,/original-app\.js\?v=[^'"\s\`]+/g,'original-app.js?v='+version);
change(index,/cloud\.js\?v=[^'"\s\`]+/g,'cloud.js?v='+version);
fs.writeFileSync(manifestPath,JSON.stringify({format:'remitford-office-version-v1',summary,updated:new Date().toISOString(),sourceHash:sha(next),previousCommit:head},null,2)+'\n');
console.log('Office update validated. Source syntax checked. No application code executed.');
