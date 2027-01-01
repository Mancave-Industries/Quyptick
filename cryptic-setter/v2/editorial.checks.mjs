import test from 'node:test';
import assert from 'node:assert/strict';
import { verify, teach, names } from './mechanisms.mjs';
import { parse, raw, json, compile, blind, valid, mask, read } from './grid.mjs';
import { grade, score, bank, result, reviewGrid, conflicts, balanced, near } from './bank.mjs';
import { select, history, stage, coverage, nextDay } from './release.mjs';
import { strategies, brief, drafts, intake, audition } from './setter.mjs';
import calendar from '../../app/calendar.js';
const records = bank(),
  grids = compile(records),
  replies = json('crossings.json');
const a = raw()[0],
  b = raw()[1],
  both = a.surface + ' and ' + b.surface;
const extras = [
  ['ART', 'centre', 'Skill at the heart of party', 'Skill', 'heart', 'party'],
  ['CT', 'edges', 'Case of cat gives scan', 'scan', 'Case', 'cat'],
  ['NOWHERE', 'split', 'At no place just this moment in this spot', 'At no place', '', 'NOW+HERE'],
  ['RI', 'abbreviation', 'State right one', 'State', '', 'right+one'],
  ['JELLYBEANS', 'spoonerism', 'Sweets in Spooner’s belly jeans', 'Sweets', 'Spooner', 'BELLY JEANS'],
  ['DANGERELBOW', 'combined', both, 'Risk', 'dug up', JSON.stringify([a, b])],
  [a.answer, 'allInOne', a.surface, a.surface, a.indicator, JSON.stringify([a])],
  [a.answer, 'semiLit', a.surface, a.definition, a.indicator, JSON.stringify([a])],
].map((x) => parse(x.concat('Check the indicated parts.').join('|'), 999, 'hard'));
for (const t of Object.keys(names)) {
  test(t + ' accepts a valid structure and rejects a broken one', () => {
    const c = [...raw(), ...extras].find((c) => c.device === t);
    assert(c && strategies[t]);
    assert(verify(c));
    assert.throws(() => verify({ ...c, definition: 'missing definition' }));
    if (!['cryptic', 'double'].includes(t)) assert.throws(() => verify({ ...c, answer: 'WRONG' }));
  });
}
test('negative examples fail regardless of scores', () => {
  const cases = [
    ['DANGER', { material: 'garden s' }],
    ['LOOT', { surface: 'Tool rising to plunder', indicator: 'rising', direction: 'across' }],
    ['COAST', { material: 'COST+A@0' }],
    ['CAT', { surface: 'Pet from even bits of craft', indicator: 'even' }],
    ['STEEL', { material: 'STYLE' }],
    ['STAR', { material: 'shooting action replay' }],
    ['EIGHT', { material: 'weight-1' }],
    ['FAIR', { material: 'Reasonable' }],
    ['EARTH', { indicator: 'Ground' }],
  ];
  for (const [word, bad] of cases)
    assert.throws(() => verify({ ...records.find((c) => c.answer === word), ...bad }), word);
  assert.throws(() =>
    verify({
      ...extras[3],
      surface: 'State bishop one',
      tier: 'standard',
      answer: 'BI',
      material: 'bishop+one',
    }),
  );
  assert.throws(() => score({ marks: [101] }));
  const review = json('review.json').DANGER,
    solve = json('solves.json')[0];
  for (const item of [
    grade({ ...a, clue: a.surface + ' (9)' }, review, solve),
    grade(a, { ...review, veto: 'ambiguous definition' }, solve),
    grade(a, review, { ...solve, guess: 'GARDEN' }),
    grade(a, review, solve, {}),
    grade(a, { ...review, marks: [20, 13, 15, 10, 10, 10, 5, 5, 5] }, solve),
  ])
    assert.equal(item.status, 'held');
});
test('mechanics do not overrule poor editorial quality', () => {
  assert(records.find((r) => r.answer === 'BARK').issues.includes('below 85'));
  assert.equal(records.find((r) => r.answer === 'STEAM').status, 'held');
  assert(records.some((c) => c.rating >= 95 && c.status === 'shortlisted'));
  assert(records.some((c) => c.rating < 90 && c.status === 'shortlisted'));
});
test('intake holds repeated and malformed drafts', () => {
  const l = read('desk.txt').split('\n')[0];
  assert.deepEqual(
    intake([l, l, 'bad']).map((x) => x.status),
    ['awaiting review', 'rejected', 'rejected'],
  );
  const demo = drafts(
    'STAR',
    ['Celebrity', 'Leading actor'],
    ['arts', 'rats', 'start'],
    ['first arrivals', 'singers taking a rest'],
  );
  assert(demo.length >= 10 && new Set(demo.map((x) => x.candidate?.device)).size >= 4);
  assert(brief('STAR').strategies.initials);
});
test('blind workers receive only player-facing details', async () => {
  const check = (r) => assert.deepEqual(Object.keys(r).sort(), ['clue', 'id', 'tier']);
  const [v] = await audition('DANGER', 'standard', {
    set: () => [read('desk.txt').split('\n')[0]],
    edit: () => json('review.json').DANGER,
    solve: (r) => {
      check(r);
      return json('solves.json')[0];
    },
    novice: (r) => {
      check(r);
      return { difficulty: 3 };
    },
  });
  assert.equal(v.status, 'shortlisted');
  assert.deepEqual(Object.keys(blind(a, '..N...')).sort(), ['clue', 'id', 'mask', 'tier']);
});
test('every guided entry has a reviewed letter path or an explicit non-mechanical judgement', () => {
  const { stats, series } = result();
  assert.equal(stats.grids, 10);
  assert.equal(stats.entries, 60);
  assert.equal(stats.mechanical, 44);
  assert(stats.min >= 85 && stats.score >= 88 && stats.minDevices >= 4);
  assert.equal(new Set(series.flatMap((g) => g.entries.map((e) => e.answer))).size, 60);
  for (const [k, g] of grids.entries())
    for (const [j, c] of g.entries()) {
      const q = series[k].entries[j];
      assert.equal(q.guide.hints.length, 4);
      assert(q.guide.hints.every(Boolean) && q.guide.explanation);
      assert.equal(q.guide.hints[3], c.nudge);
      assert.deepEqual(q.guide, teach(c));
      assert.equal(replies.find((r) => r.id === c.id).mask, mask(c, g));
      assert(!('rating' in q) && !('guess' in q));
    }
});
test('invalid overlaps, duplicated answers and stale reviews fail', () => {
  const bad = structuredClone(grids[0]);
  bad[0].row += 30;
  assert(!valid(bad));
  const overlap = structuredClone(grids[0]);
  overlap[0].answer = 'ZZZZ';
  assert(!valid(overlap));
  assert(!balanced(Array(6).fill(records[0])));
  assert.throws(() => compile(records, [Array(6).fill('DANGER')]));
  assert.throws(() => reviewGrid(grids[0], []));
  assert.throws(() =>
    reviewGrid(
      grids[0],
      replies.map((r) => ({ ...r, mask: '' })),
    ),
  );
  const wrong = structuredClone(grids[0]);
  wrong[2].issues.push('unreviewed');
  assert.throws(() => reviewGrid(wrong, replies));
});
test('rolling novelty and automatic selection', () => {
  const { days } = json('../../app/puzzles/daily.json');
  const h = history(days);
  assert.equal(h.length, 282);
  const then = { ...a, day: '2026-12-01' };
  assert(conflicts({ ...a, clue: 'Different clue' }, then, '2026-12-29'));
  assert(conflicts({ ...a, answer: 'OTHER', clue: 'Other text', material: 'new' }, then, '2026-12-02'));
  assert(near(a.clue, a.clue + '!'));
  assert(!conflicts({ ...a, clue: 'Different' }, then, '2027-11-01'));
  assert(valid(select(records, h, '2026-12-29')[0]));
});
test('calendar skips retired, misdated, hard and future grids even with a legacy unlock', () => {
  const days = {
    '2026-09-01': {standard:'puzzle-002'},
    '2027-01-01': {standard:'q2-standard-2027-01-01',hard:'three'},
    '2027-01-02': {hard:'three'},
    '2027-01-03': {standard:'q2-standard-2027-01-04'},
    '2027-01-04': {standard:'q2-standard-2027-01-04'},
  };
  assert.equal(nextDay('2026-12-31'), '2027-01-01');
  assert.equal(coverage(days, '2027-01-01'), 1);
  assert.equal(calendar.dailyChoice(days,'2026-12-31'),null);
  const today=calendar.dailyChoice(days,'2027-01-01','hard',true);
  assert.equal(today.id,days['2027-01-01'].standard);
  assert(!today.stale);
  const delayed=calendar.dailyChoice(days,'2027-01-03');
  assert(delayed.stale);
  assert.deepEqual(delayed.puzzles,[today.id]);
});
test('release needs explicit final approval and preserves historical IDs', () => {
  const before = { '2026-09-01': { standard: 'old' } },
    date = '2026-12-29',
    id = 'q2-standard-' + date;
  const snapshot = { id, tier: 'standard', entries: reviewGrid(grids[0], replies) };
  const approval = { [id]: { approvedBy: 'TEST FIXTURE ONLY', status: 'approved', snapshot } };
  assert.throws(() => stage(grids.slice(0, 1), date, before, [], replies, {}));
  const out = stage(grids.slice(0, 1), date, before, [], replies, approval);
  assert.equal(out.days[date].standard, id);
  assert.equal(out.days['2026-09-01'].standard, 'old');
  assert(!before[date]);
  assert.throws(() => stage(grids.slice(0, 1), date, out.days, [], replies, approval));
  snapshot.entries[0].clue = 'edited after review';
  assert.throws(() => stage(grids.slice(0, 1), date, before, [], replies, approval));
});
test('all ten proof copies pass scheduling in a disposable calendar with test signoffs only', async () => {
  const { proofs } = await import('./release.mjs');
  const day = '2026-12-29',
    days = json('../../app/puzzles/daily.json').days;
  const proof = proofs(grids, day, replies);
  assert.throws(() => stage(grids, day, days, history(days), replies, proof));
  for (const value of Object.values(proof)) {
    value.status = 'approved';
    value.approvedBy = 'TEST FIXTURE ONLY';
  }
  const staged = stage(grids, day, days, history(days), replies, proof);
  assert.equal(coverage(staged.days, day), 10);
  assert.equal(coverage(days, day), 0);
  assert.deepEqual(staged.days['2026-10-17'], days['2026-10-17']);
});
test('the calendar requires puzzle files and matching identifiers, tiers and entries', () => {
  const date = '2027-01-01',
    id = 'new',
    days = { [date]: { standard: id } };
  const p = { id, tier: 'standard', entries: Array(6).fill({}) };
  assert.equal(history(days, () => p, [id]).length, 6);
  for (const bad of [
    { ...p, entries: [] },
    { ...p, id: 'wrong' },
    { ...p, tier: 'hard' },
  ])
    assert.throws(() => history(days, () => bad, [id]));
  assert.throws(() => history(days, () => p, []));
  assert.throws(() => history({ ...days, '2027-01-02': days[date] }, () => p, [id]));
});
test('only bind a Hard draft to a Hard review and a Hard grid', () => {
  const l = read('desk.txt').split('\n')[0] + '|hard';
  const h = parse(l, 1);
  assert.equal(h.tier, 'hard');
  assert.equal(intake([l], 0, 'standard')[0].status, 'rejected');
  assert.equal(intake([l], 0, 'hard')[0].request.tier, 'hard');
  assert.throws(() => parse(l + '|extra', 1));
  assert.throws(() => compile(records.map((c) => (c.id === 1 ? { ...c, tier: 'hard' } : c))), /mixed tiers/);
  assert.throws(() => select(records, [], '2027-01-01', 1, 'hard'), /insufficient/);
});
test('editing, retiring, scheduling and proving publication are distinct', async () => {
  const { ledger } = await import('./ledger.mjs');
  const desk = ledger();
  assert.equal(desk.filter((e) => ['shortlisted', 'approved'].includes(e.reviewStatus)).length, 74);
  assert.equal(desk.filter((e) => e.reviewStatus === 'approved').length, 60);
  assert.equal(desk.filter((e) => e.reviewStatus === 'rejected').length, 5);
  assert(desk.every((e) => e.usageCount === 0 && e.provenance));
  const e = reviewGrid(grids[0], replies)[0],
    key = e.reviewId,
    day = '2026-12-30';
  const evidence = { batches: [], published: {}, retired: {} };
  const current = () => ledger({ entries: [grids[0][0]], calendar: [{ ...e, day }], evidence })[0];
  assert.equal(current().reviewStatus, 'scheduled');
  evidence.published[key] = { [day]: 'fixture only' };
  assert.equal(current().reviewStatus, 'published');
  assert.equal(current().lastUsed, day);
  evidence.retired[key] = 'obsolete sense';
  assert.equal(current().reviewStatus, 'retired');
  assert.equal(current().usageCount, 1);
});
test('invalid directional and substitution cues and spoiler hints fail', () => {
  assert.throws(() =>
    verify({
      ...records.find((c) => c.answer === 'LOOT'),
      surface: 'Tool westward to plunder',
      indicator: 'westward',
      direction: 'down',
    }),
  );
  assert.throws(() => verify({ ...records.find((c) => c.answer === 'HONEY'), material: 'money:M>H>G' }));
  assert.throws(() => teach({ ...a, nudge: 'The answer is DANGER.' }));
});
test('a retired record or a batch without provenance cannot enter a grid', () => {
  const life = json('lifecycle.json');
  life.retired['desk-2.0-1'] = 'obsolete sense';
  assert.throws(() => compile(bank(life)), /unavailable DANGER/);
  life.batches = [];
  assert(bank(life).every((c) => c.status === 'held'));
});
