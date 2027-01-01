// CI-only test, using Chrome in a throwaway profile on the loopback origin.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const url='http://127.0.0.1:8792/Quyptick/';
const context=await chromium.launchPersistentContext('',{channel:'chrome',headless:false,
  viewport:null,timezoneId:'Europe/London'});
try{
 const page=context.pages()[0];
 await page.clock.setFixedTime(new Date('2027-01-01T10:00Z'));
 await page.goto(url);
 await page.locator('#grid .fillable').first().waitFor();
 assert.equal(await page.locator('#daily-status').innerText(),'today');
 assert.equal(await page.locator('#sound-toggle').getAttribute('aria-checked'),'true');
 const session=await context.newCDPSession(page);
 const {errors,data}=await session.send('Page.getAppManifest');
 assert(!errors.some(x=>x.critical));assert.equal(JSON.parse(data).display,'standalone');
 const checks=await session.send('Page.getInstallabilityErrors');
 assert.deepEqual(checks.installabilityErrors,[]);
 assert.equal(new URL(JSON.parse(data).id, new URL(url).origin).href, url); console.log('Chrome reports installable at '+url);
 const pwa=session;
 await pwa.send('PWA.install',{manifestId:url});
 try{
   await pwa.send('PWA.changeAppUserSettings',{manifestId:url,displayMode:'standalone'});
   // Installation may create its own tab. Attach only to the target returned by launch.
   const {targetId}=await pwa.send('PWA.launch',{manifestId:url});
   // Installed app windows may not be exposed in Playwright's page collection.
   // Use Chrome's target discovery and a flattened CDP session instead.
   // Persistent contexts may not expose Browser; the page session can still
   // discover targets and attach through the non-flattened CDP transport.
   let info;
   for(let i=0;i<100;i++){
     info=await pwa.send('Target.getTargetInfo',{targetId}).catch(()=>null);
     if(info?.targetInfo?.url?.startsWith(url))break;
     await new Promise(resolve=>setTimeout(resolve,200));
   }
   assert(info?.targetInfo?.url?.startsWith(url),'Launched PWA target not found');
   // PWA.launch can return a tab target rather than its renderer page.
   // Discover the renderer belonging to that tab before evaluating the DOM.
   const originalId=(await pwa.send('Target.getTargetInfo')).targetInfo.targetId;
   const {targetInfos}=await pwa.send('Target.getTargets');
   const renderer=targetInfos.find(t=>t.type==='page' && t.url.startsWith(url) && t.targetId!== originalId);
   const rendererId=info.targetInfo.type==='page'?targetId:renderer?.targetId;
   assert(rendererId,'Installed PWA renderer not found: '+JSON.stringify(targetInfos));
   const {sessionId}=await pwa.send('Target.attachToTarget',{targetId:rendererId,flatten:false});
   let seq=0;
   async function evaluate(expression){
     const id=++seq;
     let listener;
     const response=new Promise((resolve,reject)=>{
       const timer=setTimeout(()=>{pwa.off('Target.receivedMessageFromTarget',listener);reject(new Error('PWA evaluation timed out'))},5000);
       listener=event=>{
         if(event.sessionId!==sessionId)return;
         const message=JSON.parse(event.message);
         if(message.id!==id)return;
         clearTimeout(timer);pwa.off('Target.receivedMessageFromTarget',listener);
         if(message.error||message.result?.exceptionDetails)reject(new Error(JSON.stringify(message)));
         else resolve(message.result?.result?.value);
       };
       pwa.on('Target.receivedMessageFromTarget',listener);
     });
     await pwa.send('Target.sendMessageToTarget',{sessionId,message:JSON.stringify({id,method:'Runtime.evaluate',params:{expression,returnByValue:true}})});
     return response;
   }
   try{
     let ready=false;
     for(let i=0;i<60&&!ready;i++){
       ready=await evaluate("!!document.querySelector('#grid .fillable') && matchMedia('(display-mode: standalone)').matches");
       if(!ready)await new Promise(resolve=>setTimeout(resolve,200));
     }
     assert(ready,'Installed PWA did not render the grid in standalone mode');
   }finally{await pwa.send('Target.detachFromTarget',{sessionId}).catch(()=>{})}
   console.log('Standalone Chrome install and launch passed');
 }finally{await pwa.send('PWA.uninstall',{manifestId:url})}
}finally{await context.close()}
