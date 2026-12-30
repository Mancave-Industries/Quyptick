import {json,compile,mask} from './grid.mjs';
import {bank,grade,vocab} from './bank.mjs';
import {history,proofs,stage} from './release.mjs';
import assert from 'node:assert/strict';
const evidence=json('launch-review.json');
const grids=compile(bank()), solves=json('crossings.json');
assert.deepEqual(grids.map(g=>g.map(e=>e.answer).join(' ')),evidence.originalResolved);
const extra=json('recovery.json').map(({entries})=>entries.map(c=>{
 const r=evidence.reviews[c.id];
 assert.equal(r.clue,c.clue);
 const rec=grade(c,{marks:r.marks},{id:c.id,guess:r.guess,confidence:r.confidence,difficulty:r.difficulty},{...vocab,...Object.fromEntries(evidence.standardWords.split(' ').map(w=>[w,'B']))});
 assert.deepEqual(rec.issues,[],c.answer+' '+rec.issues);
 assert.deepEqual(rec.guide,c.guide);
 solves.push({id:c.id,guess:r.crossGuess,mask:r.mask,confidence:r.crossConfidence,alternatives:[]});
 return rec;
}));
const ordered=evidence.order.map(n=>[...grids,...extra][n-1]);
assert.equal(new Set(ordered).size,14);
const start='2027-01-01',days=json('../../app/puzzles/daily.json').days;
const proposed=proofs(ordered,start,solves);
if(process.argv[2]==='proof') console.log(JSON.stringify(proposed));
else {
 const release=stage(ordered,start,days,history(days),solves,json('signoffs.json'));
 console.log(release.puzzles.length+' Standard puzzles staged in memory. Public calendar unchanged.');
}

// Export a dated rehearsal outside app/. Never ship future answers in the archive.
if (process.argv[2] === 'export') {
 const {mkdirSync,writeFileSync,cpSync}=await import('node:fs');
 const {join,resolve,relative}=await import('node:path');
 const {fileURLToPath}=await import('node:url');
 const app=fileURLToPath(new URL('../../app/',import.meta.url));
 const cutoff=process.argv[3],out=resolve(process.argv[4]);
 assert(relative(app,out).startsWith('..'+(await import('node:path')).sep));
 const release=stage(ordered,start,days,history(days),solves,json('signoffs.json'));
 assert(release.puzzles.some(p=>p.id.endsWith('-'+cutoff) && cutoff.length===10),'Choose a signed launch date');
 const manifest=json('../../app/puzzles/manifest.json');
 mkdirSync(out);
 cpSync(app,out,{recursive:true});
 const put=(name,data)=>writeFileSync(join(out,'puzzles',name+'.json'),JSON.stringify(data,null,2)+'\n');
 for(const p of release.puzzles){
   const date=p.id.slice(-10);
   if(date>cutoff) continue;
   assert(!manifest.puzzles.includes(p.id));
   manifest.puzzles.push(p.id);
   days[date]=release.days[date];
   put(p.id,p);
 }
 put('manifest',manifest);
 put('daily',{days});
 console.log('Rehearsal through '+cutoff+' exported to '+out);
}
