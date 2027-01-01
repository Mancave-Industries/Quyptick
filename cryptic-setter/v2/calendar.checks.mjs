import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { json, read } from './grid.mjs';
import { calendar, readBank, publish } from './publish.mjs';
import { nextDay } from './release.mjs';
const signed=Object.values(json('signoffs.json')).map(e=>e.snapshot);
const reserve=readBank();
const bank=calendar(signed,reserve);
test('date-limited release preserves the entire legacy archive and adds exactly one grid per UK date',()=>{
 const tmp=mkdtempSync(join(tmpdir(),'quyptick-'));
 try{
 const old=json('../../app/puzzles/manifest.json').puzzles;
 for(const i of new Set([0,1,13,14,bank.length-1])){
   const day=nextDay('2027-01-01',i),out=join(tmp,day);
   const report=publish(bank,day,out);
   const load=f=>JSON.parse(readFileSync(join(out,'puzzles',f+'.json')));
   const {days}=load('daily'),ids=load('manifest').puzzles;
   assert.equal(report.reserve,bank.length-i-1);
   assert.equal(report.puzzle,days[day].standard);
   assert.deepEqual(ids,[...old,...bank.slice(0,i+1).map(p=>p.id)]);
   assert(Object.keys(days).every(k=>k<=day));
   for (const id of old) assert.equal(readFileSync(join(out,'puzzles',id+'.json'),'utf8'),read('../../app/puzzles/'+id+'.json'));
   for (const p of bank.slice(0,i+1)) assert.deepEqual(load(p.id),p);
   assert(!readdirSync(out).some(f=>f.startsWith('review')));
   assert.deepEqual(readdirSync(join(out,'puzzles')).filter(f=>f.startsWith('q2-')).sort(),bank.slice(0,i+1).map(p=>p.id+'.json'));
 }
 assert.throws(()=>publish(bank,nextDay('2027-01-01',bank.length),join(tmp,'overflow')),/No approved/);
 }finally{rmSync(tmp,{recursive:true,force:true})}
});
test('future approvals cannot have a gap, duplicate or unreviewed content',()=>{
 assert.throws(()=>calendar(signed,[...reserve,reserve[0]]),/duplicate/);
 assert.throws(()=>calendar(signed,reserve.slice(1)),/duplicate/);
 for (const mutate of [s=>s.status='draft',s=>s.snapshot.entries[0].clue='Edited (4)',s=>s.review[0].crossGuess='NO',s=>s.blindBy=s.approvedBy]) {
   const bad=structuredClone(reserve);mutate(bad[0]);assert.throws(()=>calendar(signed,bad));
 }
});
