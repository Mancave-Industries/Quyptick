// CI-only test, using Chrome in a throwaway profile on the loopback origin.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const url='http://127.0.0.1:8792/Quyptick/';
const context=await chromium.launchPersistentContext('',{channel:'chrome',headless:false,
  viewport:{width:390,height:844},timezoneId:'Europe/London'});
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
 console.log('Chrome reports installable');
 const pwa=context.browser()?await context.browser().newBrowserCDPSession():session;
 await pwa.send('PWA.install',{manifestId:url,installUrlOrBundleUrl:url});
 try{
   const opened=context.waitForEvent('page',{timeout:15000});
   await pwa.send('PWA.launch',{manifestId:url});
   const installed=await opened;
   await installed.locator('#grid .fillable').first().waitFor();
   assert(await installed.evaluate(()=>matchMedia('(display-mode: standalone)').matches));
   console.log('Standalone Chrome install and launch passed');
 }finally{await pwa.send('PWA.uninstall',{manifestId:url})}
}finally{await context.close()}
