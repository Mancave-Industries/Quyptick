import { readdirSync, cpSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { json, valid, mask } from './grid.mjs';
import { history, nextDay } from './release.mjs';
import { teach } from './mechanisms.mjs';
import { compatible, conflicts } from './bank.mjs';

export const digest = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
export const readBank = () => readdirSync(new URL('./reserve/',import.meta.url))
  .filter(n => n.endsWith('.json')).sort().flatMap(n => {
    const file = json('./reserve/'+n);
    assert(n===file.snapshot.id+'.json', 'reserve filename mismatch');
    return file;
  });
const reviewer = s => s.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
const key = s => s.normalize('NFKD').replace(/[^a-zA-Z]/g,'').toUpperCase();

// Launch puzzles have already passed the original compiler, grid,
// grading and exact-snapshot checks. New editorial batches must include
// a matching independent answer sheet and sign-off on the entire snapshot.
export function calendar(launch, extra=readBank()) {
  const prior = json('../../app/puzzles/daily.json').days;
  const manifest = json('../../app/puzzles/manifest.json').puzzles;
  const old = history(prior);
  const seen = new Set(manifest);
  assert.equal(seen.size,manifest.length);
  const clues = new Set(old.map(c=>key(c.clue)));
  const answers = new Set(), reviews = new Set();
  const past = old.slice();
  const puzzles = [...launch,...extra.map(s=>s.snapshot)];
  for(const [i,p] of puzzles.entries()){
    const date=nextDay('2027-01-01',i);
    assert.equal(p.id,'q2-standard-'+date,'duplicate date or hole in approved order');
    assert(!prior[date]&&!seen.has(p.id),'overwriting history');
    seen.add(p.id);
    assert(p.tier==='standard' && valid(p.entries),p.id+' grid');
    assert(new Set(p.entries.map(c=>c.device)).size>=5,'insufficient variety');
    const opening=p.entries.filter(c=>!c.bonus);
    assert(new Set(opening.map(c=>c.guide.technique)).size>=4,'repetitive opening clues');
    const approval=extra[i-launch.length];
    if(approval) {
      assert(approval.status==='approved'&&approval.approvedBy.trim()&&approval.blindBy.trim()
        &&reviewer(approval.approvedBy)!==reviewer(approval.blindBy)&&approval.checksum===digest(p),'unapproved or changed');
      assert.equal(approval.review.length,6);
    }
    const raw = p.entries.map(c=>({...c,day:date,tier:p.tier,surface:c.clue.replace(/ \(\d+\)$/,''),
      indicator:c.guide.indicator,definition:c.guide.definition,nudge:c.guide.hints.at(-1),
      material:approval?.review.find(r=>r.id===c.reviewId)?.material}));
    if (approval) {
      for (const [k,c] of raw.entries()) {
        const proof=teach(c);
        const r=approval.review.find(s=>s.id===c.reviewId);
        assert.equal(proof.explanation,r.proof,'wordplay '+c.reviewId);
        assert.deepEqual({...proof,explanation:c.guide.explanation},c.guide);
        assert(!past.some(o=>conflicts(c,o,date)),'recent overlap '+c.reviewId);
        assert(raw.slice(0,k).every(o=>compatible(c,o)),'internal overlap');
        assert(!c.guide.hints.some(h=>new RegExp('\\b'+c.answer+'\\b','i').test(h)),'answer in hint');
        if (c.device==='homophone' && c.answer.length===c.material.length) {
          assert([...mask(c,raw)].some((ch,j)=>ch!=='.'&&ch!==c.material[j]),'unchecked homophone');
        }
      }
    }
    past.push(...raw);
    for (const c of p.entries) {
      const {answer,clue,guide,reviewId}=c;
      assert(/^[A-Z]{3,11}$/.test(answer)&&clue.endsWith(' ('+answer.length+')'),clue);
      assert(!clues.has(key(clue))&&!answers.has(answer)&&!reviews.has(reviewId),'repeat '+reviewId);
      assert(guide.definition && guide.technique && guide.explanation && guide.hints.length>=3
        &&guide.hints.every(h=>h.trim()),'missing guidance '+reviewId);
      if(approval){
        const r=approval.review.find(s=>s.id===reviewId);
        assert(r&&r.clue===clue&&r.guess.trim() && r.reasoning.trim()&&r.crossGuess===answer
          &&r.mask===mask(c,p.entries)&&r.verdict==='pass', 'blind review '+reviewId);
        assert(!old.some(o=>o.answer===answer),'archive repeat '+reviewId);
      }
      clues.add(key(clue)); answers.add(answer); reviews.add(reviewId);
    }
  }
  return puzzles;
}

export function publish(puzzles,cutoff,output) {
  const app=fileURLToPath(new URL('../../app/',import.meta.url)),out=resolve(output);
  assert(relative(app,out).startsWith('..'+sep));
  assert(puzzles.some(p=>p.id==='q2-standard-'+cutoff),'No approved puzzle for '+cutoff);
  // Only release the exact reviewed bank. History remains in source for repeat
  // checks, but no legacy grid or index is copied to the public site.
  const signed=Object.values(json('signoffs.json'));
  assert(signed.every(s=>s.status==='approved' && s.approvedBy.trim()),'unsigned launch puzzle');
  assert.deepEqual(puzzles,calendar(signed.map(s=>s.snapshot)),'release differs from reviewed bank');
  const manifest={puzzles:[]}, days={};
  mkdirSync(out);
  mkdirSync(join(out,'puzzles'));
  cpSync(app,out,{recursive:true,filter:f=>f!==join(app,'puzzles') && !/^review(-data\.json|(-print)?\.html)$/.test(f.split(sep).pop())});
  const put=(name,data)=>writeFileSync(join(out,name+'.json'),JSON.stringify(data,null,2)+'\n');
  const live=puzzles.filter(p=>p.id.slice(-10)<=cutoff);
  for(const p of puzzles) {
    if(p.id.slice(-10)<=cutoff) manifest.puzzles.push(p.id);
    days[p.id.slice(-10)]={standard:p.id};
    put('puzzles/'+p.id,p);
  }
  put('puzzles/manifest',manifest);
  put('puzzles/daily',{days});
  history(days,id=>JSON.parse(readFileSync(join(out,'puzzles',id+'.json'))),puzzles.map(p=>p.id));
  const receipt={day:cutoff,puzzle:days[cutoff].standard,revision:process.env.GITHUB_SHA||'local',
    archive:manifest.puzzles.length,preloaded:puzzles.length,reserve:puzzles.length-live.length,through:puzzles.at(-1).id.slice(-10)};
  put('release',receipt);
  console.log(receipt);
  return receipt;
}
