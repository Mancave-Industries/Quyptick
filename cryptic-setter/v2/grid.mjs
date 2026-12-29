import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
export const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
export const json = (path) => JSON.parse(read(path));
export function parse(line, id, tier) {
  const fields = line.split('|');
  const [answer, device, surface, definition, indicator, material, nudge, label] = fields;
  assert(fields.length === 7 || fields.length === 8, 'expected seven fields and an optional tier');
  assert(!tier || !label || label === tier, 'inconsistent tier');
  tier = label ?? tier ?? 'standard';
  assert(['standard', 'hard'].includes(tier), 'unknown tier');
  return {
    id,
    answer,
    device,
    surface,
    definition,
    indicator,
    material,
    nudge,
    tier,
    clue: surface + ' (' + answer.length + ')',
  };
}
export const raw = () =>
  read('desk.txt')
    .trim()
    .split('\n')
    .map((l, k) => parse(l, k + 1));
export const selection = () =>
  read('selection.txt')
    .trim()
    .split('\n')
    .map((l) => l.split(' '));
export function cells(e) {
  return [...e.answer].map((letter, k) => ({
    r: e.row + (e.direction === 'down' ? k : 0),
    c: e.col + (e.direction === 'across' ? k : 0),
    letter,
  }));
}
function inspect(grid) {
  const map = new Map();
  let top = Infinity,
    left = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (const e of grid) {
    if (!['across', 'down'].includes(e.direction) || !Number.isInteger(e.row) || !Number.isInteger(e.col))
      return;
    for (const { r, c, letter } of cells(e)) {
      const key = r + ',' + c,
        p = map.get(key);
      if (p) {
        if (p.letter !== letter || p.words.some((w) => w.direction === e.direction)) return;
        p.words.push(e);
      } else map.set(key, { r, c, letter, words: [e] });
      top = Math.min(top, r);
      left = Math.min(left, c);
      bottom = Math.max(bottom, r);
      right = Math.max(right, c);
    }
  }
  let crossings = 0;
  for (const { r, c, words } of map.values()) {
    if (words.length === 2) crossings++;
    for (const key of [r + 1 + ',' + c, r + ',' + (c + 1)]) {
      const n = map.get(key);
      if (n && !words.some((w) => n.words.includes(w))) return;
    }
  }
  const w = right - left + 1,
    h = bottom - top + 1;
  if (Math.max(w, h) > 11) return;
  return { map, top, left, w, h, crossings };
}
export function mask(e, g, b = inspect(g)) {
  return cells(e)
    .map(({ r, c, letter }) => {
      const p = b.map.get(r + ',' + c);
      return p.words.length === 2 && (e.bonus || !p.words.some((x) => x.bonus)) ? letter : '.';
    })
    .join('');
}
const alternatives = {
  LOOT: ['TOOL'],
  STEEL: ['STEAL'],
  CEREAL: ['SERIAL'],
  BRAKE: ['BREAK'],
  PEACE: ['PIECE'],
};
export function valid(g) {
  const b = inspect(g);
  if (!b || g.length !== 6 || g.filter((e) => e.bonus).length !== 1 || !g[5].bonus) return false;
  const seen = new Set([g[0]]);
  for (const e of seen)
    for (const { r, c } of cells(e)) for (const w of b.map.get(r + ',' + c).words) if (!w.bonus) seen.add(w);
  if (seen.size !== 5) return false;
  return g.every((e) => {
    const m = mask(e, g, b);
    const crosses = cells(e).filter(({ r, c }) => b.map.get(r + ',' + c).words.length === 2).length;
    return (
      crosses < e.answer.length &&
      crosses >= (e.bonus ? 2 : 1) &&
      [...(alternatives[e.answer] || []), ...(e.alternatives || [])].every(
        (a) => a.length !== m.length || [...m].some((l, i) => l !== '.' && l !== a[i]),
      )
    );
  });
}
// Place a reviewed six in a bounded search. The five playable entries must
// connect before the closing word comes in. Match letters and check all edges.
export function fit(batch) {
  let best,
    score = -Infinity,
    visits = 0;
  const ordered = batch.slice(0, 5).sort((a, b) => b.answer.length - a.answer.length);
  const visited = new Set();
  function search(g, rest) {
    if (++visits > 24000) return;
    const key = g
      .map((e) => e.answer + ':' + e.row + ',' + e.col + e.direction[0])
      .sort()
      .join('/');
    if (visited.has(key)) return;
    visited.add(key);
    const b = inspect(g);
    if (!b) return;
    if (!rest.length) {
      if (!valid(g)) return;
      const merit = b.crossings * 12 - b.w - b.h - Math.abs(b.w - b.h) * 2;
      if (merit > score) {
        score = merit;
        const starts = [...new Set(g.map((e) => (e.row - b.top) * 100 + e.col - b.left))].sort(
          (a, b) => a - b,
        );
        best = batch.map((c) => {
          const e = g.find((w) => w.answer === c.answer),
            row = e.row - b.top,
            col = e.col - b.left;
          return { ...e, row, col, number: 1 + starts.indexOf(row * 100 + col) };
        });
      }
      return;
    }
    for (const e of rest) {
      const bonus = e === batch[5];
      if (bonus && rest.length !== 1) continue;
      for (const { r, c, words, letter } of b.map.values()) {
        if (words.length > 1) continue;
        const down = words[0].direction === 'across';
        for (let k = e.answer.indexOf(letter); k >= 0; k = e.answer.indexOf(letter, k + 1)) {
          const next = {
            ...e,
            bonus,
            direction: down ? 'down' : 'across',
            row: r - (down ? k : 0),
            col: c - (down ? 0 : k),
          };
          search(
            [...g, next],
            rest.filter((w) => w !== e),
          );
        }
      }
    }
  }
  search(
    [{ ...ordered[0], row: 0, col: 0, direction: 'across', bonus: false }],
    [...ordered.slice(1), batch[5]],
  );
  return best;
}
export function compile(bank, picks = selection()) {
  const used = new Set();
  return picks.map((row) => {
    assert(row.length === 6, 'expected six entries');
    const group = row.map((a) => {
      assert(!used.has(a), 'duplicate answer');
      used.add(a);
      const c = bank.find((x) => x.answer === a);
      assert(c && !c.issues?.length, 'unavailable ' + a);
      return c;
    });
    assert(
      group.every((c) => c.tier === group[0].tier),
      'mixed tiers',
    );
    const g = fit(group);
    assert(g, 'no legal grid for ' + row);
    return g;
  });
}
export function blind(c, crossings) {
  return { id: c.id, clue: c.clue, tier: c.tier, ...(crossings ? { mask: crossings } : {}) };
}
