import assert from 'node:assert/strict';
import { json, read, parse, valid, mask, compile, blind } from './grid.mjs';
import { teach, judgement } from './mechanisms.mjs';
const weights = [20, 20, 15, 10, 10, 10, 5, 5, 5];
const norm = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z]+/g, ' ')
    .trim();
const tokens = (s) => new Set(norm(s).split(' '));
export function near(a, b) {
  const x = tokens(a),
    y = tokens(b);
  return [...x].filter((w) => y.has(w)).length / new Set([...x, ...y]).size >= 0.76;
}
export function conflicts(c, past, day) {
  const age = (Date.parse(day) - Date.parse(past.day)) / 86400000;
  if (norm(c.clue) === norm(past.clue)) return 'duplicate';
  if (age < 180 && c.answer === past.answer) return 'recent answer';
  if (
    age < 90 &&
    (near(c.clue, past.clue) ||
      (c.device === past.device &&
        (c.material === past.material ||
          (c.definition && norm(c.definition) === norm(past.definition || '')))))
  )
    return 'similar';
  if (age <= 1 && c.indicator && c.indicator === past.indicator) return 'recent indicator';
}
export function score(review) {
  assert(
    review?.marks?.length === weights.length &&
      weights.every(
        (w, k) => Number.isInteger(review.marks[k]) && review.marks[k] >= 0 && review.marks[k] <= w,
      ),
    'invalid marks',
  );
  return review.marks.reduce((a, b) => a + b, 0);
}
export const vocab = Object.fromEntries(
  Object.entries(json('vocabulary.json')).flatMap(([level, text]) => text.split(' ').map((w) => [w, level])),
);
export function grade(c, review, solve, lexicon = vocab) {
  const issues = [];
  let guide;
  try {
    guide = teach(c);
  } catch (e) {
    issues.push(e.message);
  }
  if (c.clue !== c.surface + ' (' + c.answer.length + ')') issues.push('bad enumeration');
  if (!review || !solve) issues.push('missing review');
  const rating = review ? score(review) : 0;
  if (review?.veto) issues.push(review.veto);
  if (rating < 85) issues.push('below 85');
  if (review && (review.marks[0] < 17 || review.marks[1] < 14 || review.marks[2] < 12))
    issues.push('editorial floor');
  if (solve && (solve.guess !== c.answer || solve.id !== c.id || !(solve.confidence >= 0.65)))
    issues.push('unresolved blind solve');
  const words = tokens([c.answer, c.surface, c.material, c.nudge].join(' '));
  const unknown = [...words].filter(
    (w) => !(c.tier === 'hard' ? ['A', 'B', 'C'] : ['A', 'B']).includes(lexicon[w]),
  );
  if (unknown.length) issues.push('vocabulary: ' + unknown.join(' '));
  if (norm(c.surface).split(' ').length > 14 && !review?.lengthReason) issues.push('too long');
  if (tokens(c.surface).has(c.answer.toLowerCase())) issues.push('answer visible');
  return {
    ...c,
    guide,
    rating,
    wit: review?.marks[4],
    difficulty: solve?.difficulty,
    alternatives: solve?.alternatives || [],
    issues,
    mechanical: issues.length ? 'held' : judgement.has(c.device) ? 'editorial' : 'checked',
    status: issues.length ? 'held' : 'shortlisted',
  };
}
export function bank(lifecycle = json('lifecycle.json')) {
  const solves = json('solves.json'),
    reviews = json('review.json'),
    frozen = json('reviewed.json');
  return read('desk.txt')
    .trim()
    .split('\n')
    .map((line, k) => {
      const c = parse(line, k + 1),
        same = frozen[c.answer] === line;
      const record = grade(
        c,
        same ? reviews[c.answer] : null,
        same ? solves.find((s) => s.id === c.id) : null,
      );
      const retired = lifecycle.retired['desk-2.0-' + c.id];
      const batch = lifecycle.batches.find((b) => c.id >= b.firstId && c.id <= b.lastId);
      if (!batch?.provenance?.trim() || !batch.createdAt || !batch.version)
        record.issues.push('missing provenance');
      if (retired) record.issues.push('retired');
      if (record.issues.length) record.status = 'held';
      return record;
    });
}
export function compatible(c, p) {
  return (
    ![c, p].some((a, i) => {
      const b = i ? c : p;
      return a.answer.includes(b.answer) || tokens(a.surface).has(b.answer.toLowerCase());
    }) &&
    !(c.indicator && c.indicator === p.indicator) &&
    !near(c.clue, p.clue)
  );
}
export function balanced(g) {
  const type = g.map((e) => e.device);
  return (
    new Set(type).size >= 4 &&
    type.filter((t) => t === 'hidden').length <= 1 &&
    type.every((device) => type.filter((t) => t === device).length <= 2) &&
    g.every((c, k) => g.slice(0, k).every((p) => compatible(c, p))) &&
    g[0].difficulty <= 2 &&
    g.some((c) => c.wit >= 8)
  );
}
export function reviewGrid(g, solves) {
  assert(valid(g) && balanced(g), 'illegal layout or balance');
  const rows = g.map((c) => {
    const r = solves.find((s) => s.id === c.id);
    assert(c.status === 'shortlisted' && !c.issues.length && c.rating >= 85, 'not reviewed');
    assert(c.clue === c.surface + ' (' + c.answer.length + ')', 'bad enumeration');
    assert(
      r && r.guess === c.answer && r.confidence >= 0.65 && r.mask === mask(c, g),
      'stale crossing solve ' + c.id,
    );
    assert(
      !r.alternatives.some(
        (a) =>
          a !== c.answer &&
          a.length === r.mask.length &&
          [...a].every((v, k) => r.mask[k] === '.' || r.mask[k] === v),
      ),
      'ambiguous',
    );
    const { id, answer, device, clue, row, col, direction, bonus, number } = c;
    return {
      reviewId: 'desk-2.0-' + id,
      answer,
      device,
      clue,
      row,
      col,
      direction,
      bonus,
      number,
      guide: teach(c),
    };
  });
  return rows;
}
export function result() {
  const records = bank(),
    grids = compile(records),
    flat = grids.flat(),
    reports = json('crossings.json');
  const series = grids.map((g, k) => ({
    id: 'practice-2-' + String(k + 1).padStart(2, '0'),
    tier: g[0].tier,
    entries: reviewGrid(g, reports),
  }));
  const mean = (fn) => +(flat.reduce((s, c) => s + fn(c), 0) / flat.length).toFixed(2);
  const stats = {
    grids: grids.length,
    entries: flat.length,
    score: mean((c) => c.rating),
    min: Math.min(...flat.map((c) => c.rating)),
    words: mean((c) => c.surface.split(/\s+/).length),
    length: mean((c) => c.answer.length),
    mix: Object.fromEntries(
      [...new Set(flat.map((c) => c.device))].map((t) => [t, flat.filter((c) => c.device === t).length]),
    ),
    minDevices: Math.min(...grids.map((g) => new Set(g.map((c) => c.device)).size)),
    mechanical: flat.filter((c) => c.mechanical === 'checked').length,
    held: records.filter((c) => c.issues.length).map((c) => c.answer),
    reserve: records
      .filter((c) => !c.issues.length && !flat.some((x) => x.answer === c.answer))
      .map((c) => c.answer),
  };
  assert(stats.score >= 88 && Object.keys(stats.mix).length >= 10);
  return { stats, series };
}
