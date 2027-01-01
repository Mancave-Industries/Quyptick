import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { json, fit, mask, blind, compile } from './grid.mjs';
import { bank, balanced, compatible, conflicts, reviewGrid } from './bank.mjs';
export const targets = {
  anagram: 18,
  charade: 15,
  double: 12,
  hidden: 10,
  container: 10,
  homophone: 8,
  reversal: 7,
  deletion: 7,
  cryptic: 5,
  selection: 5,
  other: 3,
};
const group = (t) =>
  ['alternates', 'initials', 'finals', 'centre', 'edges'].includes(t)
    ? 'selection'
    : Object.hasOwn(targets, t)
      ? t
      : 'other';
export const nextDay = (day, k = 1) =>
  new Date(Date.parse(day + 'T00:00:00Z') + k * 86400000).toISOString().slice(0, 10);
export function coverage(days, day, tier = 'standard') {
  let n = 0;
  while (days[nextDay(day, n)]?.[tier]) n++;
  return n;
}
export function history(
  days,
  load = (id) => json('../../app/puzzles/' + id + '.json'),
  manifest = json('../../app/puzzles/manifest.json').puzzles,
) {
  const used = new Set();
  return Object.entries(days).flatMap(([day, tiers]) => {
    assert(nextDay(day, 0) === day, 'bad date');
    return Object.entries(tiers).flatMap(([tier, id]) => {
      assert(
        ['standard', 'hard'].includes(tier) && manifest.includes(id) && !used.has(id),
        'unknown or repeated schedule entry ' + id,
      );
      used.add(id);
      const p = load(id);
      assert(
        p.id === id && (p.tier || 'standard') === tier && p.entries?.length === 6,
        'missing puzzle, wrong tier or incomplete entries for ' + id,
      );
      return p.entries.map((e) => ({
        ...e,
        day,
        tier,
        indicator: e.guide?.indicator,
        definition: e.guide?.definition,
      }));
    });
  });
}
// Rank by editorial score and rolling device deficit. The compiler tests
// alternative sixes instead of forcing an inferior clue into a hole.
export function select(records, prior, start, count = 1, tier = 'standard', seed = 54) {
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const grids = [],
    past = prior.slice();
  for (let n = 0; n < count; n++) {
    const day = nextDay(start, n);
    const pool = records.filter(
      (c) => c.status === 'shortlisted' && c.tier === tier && !past.some((p) => conflicts(c, p, day)),
    );
    assert(pool.length >= 6, 'insufficient reviewed material');
    const rolling = past.filter((c) => c.day >= nextDay(day, -30) && c.day < day);
    const need = (c) =>
      (targets[group(c.device)] * (rolling.length + 6)) / 100 -
      rolling.filter((p) => group(c.device) === group(p.device)).length;
    let best,
      bestScore = -Infinity;
    for (let attempt = 0; attempt < 80; attempt++) {
      const order = pool
        .map((c) => ({ c, priority: c.rating + 2 * need(c) + random() * 25 }))
        .sort((a, b) => b.priority - a.priority);
      const row = [];
      for (const { c } of order) {
        if (
          !row.every((r) => compatible(c, r)) ||
          (row.some((r) => r.device === c.device) &&
            (attempt < 35 || c.device === 'hidden' || row.filter((r) => r.device === c.device).length >= 2))
        )
          continue;
        row.push(c);
        if (row.length === 6) break;
      }
      if (row.length !== 6) continue;
      const bonus = row.slice().sort((a, b) => b.wit - a.wit)[0];
      const g = row
        .filter((c) => c !== bonus)
        .sort((a, b) => a.difficulty - b.difficulty)
        .concat(bonus);
      if (!balanced(g)) continue;
      const score = g.reduce((v, c) => v + c.rating + need(c), 0) + new Set(g.map((c) => c.device)).size * 6;
      if (score <= bestScore) continue;
      const candidate = fit(g);
      if (candidate) {
        bestScore = score;
        best = candidate;
      }
    }
    assert(best, 'no suitable grid, expand bank or change seed');
    grids.push(best);
    past.push(...best.map((c) => ({ ...c, day })));
  }
  return grids;
}
export function proofs(grids, start, solves) {
  return Object.fromEntries(
    grids.map((g, k) => {
      const tier = g[0].tier,
        id = 'q2-' + tier + '-' + nextDay(start, k);
      return [
        id,
        { status: 'awaiting review', approvedBy: '', snapshot: { id, tier, entries: reviewGrid(g, solves) } },
      ];
    }),
  );
}
export function stage(grids, start, days, prior, solves, signoffs) {
  const next = structuredClone(days),
    past = prior.slice(),
    puzzles = [];
  const ids = new Set(Object.values(days).flatMap((e) => Object.values(e)));
  assert(grids.length > 0 && nextDay(start, 0) === start);
  for (const [n, g] of grids.entries()) {
    const date = nextDay(start, n),
      tier = g[0].tier;
    assert(['hard', 'standard'].includes(tier) && g.every((e) => e.tier === tier));
    assert(
      !next[date]?.[tier] && (tier === 'standard' || next[date]?.standard),
      'occupied date or missing Standard',
    );
    assert(g.reduce((sum, c) => sum + c.rating, 0) >= 528, 'below grid average');
    const id = 'q2-' + tier + '-' + date;
    assert(!ids.has(id), 'duplicate id');
    const puzzle = { id, tier, entries: reviewGrid(g, solves) };
    const review = signoffs[id];
    assert(
      review?.approvedBy?.trim() &&
        review.status === 'approved' &&
        JSON.stringify(review.snapshot) === JSON.stringify(puzzle),
      'missing final approval of exact puzzle',
    );
    for (const c of g) assert(!past.some((p) => conflicts(c, p, date)), 'repetition requires review');
    past.push(...g.map((e) => ({ ...e, day: date })));
    ids.add(id);
    puzzles.push(puzzle);
    (next[date] ??= {})[tier] = id;
  }
  return { days: next, puzzles };
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [action = 'check', start = new Date().toISOString().slice(0, 10), out = 'dist/proposal'] =
    process.argv.slice(2);
  const { days } = json('../../app/puzzles/daily.json');
  if (action === 'check') {
    const entries = history(days).length;
    const last = Object.keys(days).sort().at(-1);
    const standard = coverage(days, start);
    const hard = coverage(days, start, 'hard');
    console.log({
      start,
      last,
      entries,
      daysSinceLast: Math.max(0, (Date.parse(start) - Date.parse(last)) / 86400000),
      standard,
      hard,
      standardGap: Math.max(0, 90 - standard),
      hardGap: Math.max(0, 30 - hard),
    });
    if (standard === 0) process.exitCode = 2;
  } else if (action === 'select') {
    const blocks = select(
      bank(),
      history(days),
      start,
      Number(process.argv[4] || 1),
      process.argv[5] || 'standard',
    );
    console.log(
      JSON.stringify(
        blocks.flatMap((g) => g.map((c) => blind(c, mask(c, g)))),
        null,
        2,
      ),
    );
  } else if (action === 'proofs') {
    console.log(JSON.stringify(proofs(compile(bank()), start, json('crossings.json')), null, 2));
  } else if (action === 'stage') {
    assert(!existsSync(out), 'choose a fresh staging directory');
    const { days: next, puzzles } = stage(
      compile(bank()),
      start,
      days,
      history(days),
      json('crossings.json'),
      json('signoffs.json'),
    );
    const manifest = json('../../app/puzzles/manifest.json');
    for (const p of puzzles) {
      assert(!manifest.puzzles.includes(p.id));
      manifest.puzzles.push(p.id);
    }
    mkdirSync(out, { recursive: true });
    const put = (id, data) =>
      writeFileSync(join(out, id + '.json'), JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
    for (const p of puzzles) put(p.id, p);
    put('manifest', manifest);
    put('daily', { days: next });
  } else throw Error('Use check, select, proofs or stage');
}
