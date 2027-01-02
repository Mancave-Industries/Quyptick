import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { json } from './grid.mjs';
import { calendar, readBank, publish } from './publish.mjs';
import { nextDay } from './release.mjs';
import vm from 'node:vm';
const dailyChoice=vm.runInNewContext(readFileSync(new URL('../../app/calendar.js',import.meta.url),'utf8')+';dailyChoice');
const signed=Object.values(json('signoffs.json')).map(e=>e.snapshot);
const reserve=readBank();
const bank=calendar(signed,reserve);
test('one preloaded reviewed release serves each date and preserves the archive',()=>{
 const tmp=mkdtempSync(join(tmpdir(),'quyptick-'));
 try{
 for(const i of bank.keys()){
   const day=nextDay('2027-01-01',i),out=join(tmp,day);
   const report=publish(bank,day,out);
   const load=f=>JSON.parse(readFileSync(join(out,'puzzles',f+'.json')));
   const {days}=load('daily'),ids=load('manifest').puzzles;
   assert.equal(report.reserve,bank.length-i-1);
   assert.equal(report.puzzle,days[day].standard);
   assert.deepEqual(ids,bank.slice(0,i+1).map(p=>p.id));
   const all=bank.map(p=>p.id);
   assert.equal(report.preloaded,all.length);
   assert.deepEqual(days,Object.fromEntries(all.map(id=>[id.slice(-10),{standard:id}])));
   assert.deepEqual(readdirSync(join(out,'puzzles')).sort(),['daily.json','manifest.json',...all.map(id=>id+'.json')].sort());
   for (const p of bank) assert.deepEqual(load(p.id),p);
   for(const [j,id] of all.entries()){
     const choice=dailyChoice(days,id.slice(-10));
     assert.equal(choice.id,id);
     assert.equal(choice.stale,false);
     assert.deepEqual([...choice.puzzles],all.slice(0,j+1));
   }
   assert.equal(dailyChoice(days,'2026-12-31'),null);
   assert.equal(dailyChoice(days,nextDay('2027-01-01',all.length)).stale,true);
   assert(!readdirSync(out).some(f=>f.startsWith('review')));
 }
 const changed=structuredClone(bank);
 changed[0].entries[0].clue='Changed after review (4)';
 assert.throws(()=>publish(changed,'2027-01-01',join(tmp,'edited')),/differs from reviewed/);
 assert.throws(()=>publish(bank,nextDay('2027-01-01',bank.length),join(tmp,'overflow')),/No approved/);
 }finally{rmSync(tmp,{recursive:true,force:true})}
});
test('future approvals cannot have a gap, duplicate or unreviewed content',()=>{
 assert.throws(()=>calendar(signed,[...reserve,reserve[0]]),/duplicate/);
 assert.throws(()=>calendar(signed,reserve.slice(1)),/duplicate/);
 for (const mutate of [s=>s.status='draft',s=>s.snapshot.entries[0].clue='Edited (4)',s=>s.review[0].crossGuess='NO',s=>s.blindBy=' '+s.approvedBy.toUpperCase()+' ']) {
   const bad=structuredClone(reserve);mutate(bad[0]);assert.throws(()=>calendar(signed,bad));
 }
});

test('players see at least four techniques before unlocking the bonus',()=>{
 const bad=structuredClone(signed);
 for(const c of bad[0].entries.slice(0,4)) c.guide.technique='Hidden word';
 assert.throws(()=>calendar(bad,reserve),/repetitive opening/);
});
