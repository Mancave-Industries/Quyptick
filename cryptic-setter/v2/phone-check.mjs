import {chromium,webkit,devices} from 'playwright';
import assert from 'node:assert/strict';
for(const [engine,device] of [[webkit,'iPhone 13'],[chromium,'Pixel 5']]){
 const browser=await engine.launch();
 try{
   const page=await browser.newPage({...devices[device],timezoneId:'Europe/London'});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.clock.setFixedTime(new Date('2027-01-01T10:00Z'));
   await page.addInitScript(()=>{
     localStorage.setItem('quyptick-view-mode','archive');
     localStorage.setItem('quyptick-puzzle-index','0');
     localStorage.setItem('quyptick-daily-tier','hard');
     localStorage.setItem('quyptick-league',JSON.stringify({hardUnlocked:true}));
   });
   await page.goto('http://127.0.0.1:8792/Quyptick/');
   await page.locator('#grid .fillable').first().waitFor();
   assert.equal(await page.locator('#daily-status').innerText(),'today');
   assert.equal(await page.locator('#tab-hard,#tier-tabs').count(),0);
   assert.equal(await page.evaluate(()=>state.puzzle._id),'q2-standard-2027-01-01');
   assert.equal(await page.evaluate(()=>state.puzzle._total),1);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
     [...document.querySelectorAll('.kbd-key,#sound-toggle')].every(e=>{
       const b=e.getBoundingClientRect();return b.x>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight+1;
     })));
   await page.locator('#sound-toggle').tap();
   await page.reload();
   await page.locator('#grid .fillable').first().waitFor();
   assert.equal(await page.locator('#sound-toggle').getAttribute('aria-checked'),'false');
   await page.locator('#sound-toggle').tap();
   await page.waitForFunction(()=>audioCtx?.state==='running');
   await page.locator('.kbd-key[data-key=x]').tap();
   await page.locator('#hint').tap();
   await page.locator('#more').tap();
   assert.match(await page.locator('#coach-ref').innerText(),/2\/3/);
   await page.locator('#return').tap();
   assert.equal(await page.locator('a.game-shed').getAttribute('href'),'https://mancaveindustries.store/Gameshed/');
   await page.clock.setFixedTime(new Date('2027-01-02T00:00:00Z'));
   await page.reload();
   await page.locator('#grid .fillable').first().waitFor();
   assert.equal(await page.evaluate(()=>state.puzzle._id),'q2-standard-2027-01-02');
   await page.locator('#menu-toggle').tap();
   assert.equal(await page.locator('#menu-puzzle-list button').count(),2);
   await page.locator('#menu-puzzle-list button').first().tap();
   await page.waitForFunction(()=>state.puzzle?._id==='q2-standard-2027-01-01');
   await page.locator('#archive-back-btn').tap();
   await page.waitForFunction(()=>state.puzzle?._id==='q2-standard-2027-01-02');
   assert.deepEqual(errors,[]);
   console.log(device,'emulation passed: layout, touch keyboard, sound preference, running AudioContext, hints, Game Shed URL');
 }finally{await browser.close()}
}
