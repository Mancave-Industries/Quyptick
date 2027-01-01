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
import {calendar,publish} from './publish.mjs';
if(process.argv[2]==='proof') console.log(JSON.stringify(proofs(ordered,start,solves)));
else {
 const release=stage(ordered,start,days,history(days),solves,json('signoffs.json'));
 const puzzles=calendar(release.puzzles);
 if(process.argv[2]==='export') publish(puzzles,process.argv[3],process.argv[4]);
 else console.log(puzzles.length+' signed daily puzzles through '+puzzles.at(-1).id.slice(-10));
}
