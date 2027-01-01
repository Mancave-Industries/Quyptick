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
   const opened=context.waitForEvent('page',{timeout:15000});
   const {targetId}=await pwa.send('PWA.launch',{manifestId:url});
   const installed=await opened;
   await installed.locator('#grid .fillable').first().waitFor();
   const appSession=await context.newCDPSession(installed);
   assert.equal((await appSession.send('Target.getTargetInfo')).targetInfo.targetId,targetId);
   await installed.waitForFunction(()=>matchMedia('(display-mode: standalone)').matches,null,{timeout:10000});
   assert(await installed.evaluate(()=>matchMedia('(display-mode: standalone)').matches));
   console.log('Standalone Chrome install and launch passed');
 }finally{await pwa.send('PWA.uninstall',{manifestId:url})}
}finally{await context.close()}
