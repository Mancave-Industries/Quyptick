// Run locally. A batch can be written by a setter or imported from a separate
// model session. No API keys, model requests or self-approval in this path.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parse, blind, raw } from './grid.mjs';
import { sounds, names, teach } from './mechanisms.mjs';
import { vocab, grade } from './bank.mjs';

export const strategies = {
  anagram: 'Choose an ordinary exact rearrangement. Use a signal that reads naturally.',
  double:
    'Find distinct senses, preferably from different parts of speech. Record the second definition as material.',
  hidden: 'Use a plausible phrase crossing a word boundary. Record the literal carrier.',
  charade: 'Join separately clued synonyms in order, encoded as FIRST+SECOND.',
  container: 'Slip a component inside a real outer word. Use OUTER+INNER@offset.',
  reversal: 'Read visible material backwards. Respect grid direction.',
  deletion: 'Name what disappears. Record SOURCE-index with one or more zero-based positions.',
  homophone: 'Give an unambiguous definition and a spoken partner accepted in British usage.',
  initials: 'Write a coherent phrase whose first letters spell the answer.',
  finals: 'Read the last letters of consecutive words.',
  alternates: 'Use an explicit odd or even cue with exact positions in visible material.',
  centre: 'Take the centred run. Check equal margins.',
  edges: 'Indicate just the outside pair.',
  substitution: 'Signal both letters and a single substitution. Use BASE:X>Y.',
  movement: 'Move one letter in visible material. Use BASE:from>to, zero based.',
  split: 'Use a fresh segmentation and clue each segment. Use FIRST+SECOND.',
  abbreviation: 'Use tier-appropriate short forms. Record the expanded terms separated by +.',
  cryptic: 'Use the entire surface as definition. Supply an explanation as material, no indicator.',
  spoonerism: 'Hard only. Use an audible initial-sound swap and an unambiguous phrase.',
  combined: 'Join two fully parsed fragments in order. Supply a JSON array of parse objects.',
  allInOne: 'The entire clue defines and builds the entry. Include the parse as an array.',
  semiLit: 'An extended definition contains a precise shorter construction. Record the parse as an array.',
};
const clean = (s) => s.toUpperCase().replace(/[^A-Z]/g, '');
const sorted = (s) => [...s].sort().join('');
export function opportunities(answer, terms = Object.keys(vocab), phrases = []) {
  const a = clean(answer),
    out = [];
  const add = (device, material) => out.push({ device, material });
  const lex = new Set(terms.map(clean).filter(Boolean));
  for (const w of lex) {
    if (w === a) continue;
    if (w.length === a.length) {
      if (sorted(w) === sorted(a)) add('anagram', w);
      if ([...w].reverse().join('') === a) add('reversal', w);
      const diff = [...w].map((v, i) => (v === a[i] ? -1 : i)).filter((i) => i >= 0);
      if (diff.length === 1 && w.indexOf(w[diff[0]]) === diff[0])
        add('substitution', w + ':' + w[diff[0]] + '>' + a[diff[0]]);
      if (sorted(w) === sorted(a))
        for (let k = 0; k < w.length; k++)
          for (let j = 0; j < w.length; j++) {
            const b = [...w];
            b.splice(j, 0, ...b.splice(k, 1));
            if (b.join('') === a) add('movement', w + ':' + k + '>' + j);
          }
    }
    if (w.length === a.length + 1)
      for (let k = 0; k < w.length; k++) {
        if (w.slice(0, k) + w.slice(k + 1) === a) add('deletion', w + '-' + k);
      }
    if (w.length > a.length) {
      const n = (w.length - a.length) / 2;
      if (Number.isInteger(n) && w.slice(n, -n) === a) add('centre', w);
      if (w[0] + w.at(-1) === a) add('edges', w);
      for (const parity of [0, 1])
        if ([...w].filter((_, i) => i % 2 === parity).join('') === a) add('alternates', w);
    }
  }
  for (let k = 1; k < a.length; k++) {
    if (lex.has(a.slice(0, k)) && lex.has(a.slice(k))) add('charade', a.slice(0, k) + '+' + a.slice(k));
    for (let j = k + 1; j < a.length; j++) {
      const outer = a.slice(0, k) + a.slice(j),
        inner = a.slice(k, j);
      if (lex.has(outer) && lex.has(inner)) add('container', outer + '+' + inner + '@' + k);
    }
  }
  for (const p of phrases) {
    const ws = p.toUpperCase().match(/[A-Z]+/g) || [];
    if (clean(p).includes(a) && !ws.includes(a)) add('hidden', p);
    if (ws.map((w) => w[0]).join('') === a) add('initials', p);
    if (ws.map((w) => w.at(-1)).join('') === a) add('finals', p);
  }
  for (const [l, r] of Object.entries(sounds)) if (l === a || r === a) add('homophone', l === a ? r : l);
  return out;
}
export function brief(answer, tier = 'standard') {
  const list = Object.keys(names).filter(
    (t) => tier === 'hard' || !['combined', 'allInOne', 'semiLit', 'spoonerism'].includes(t),
  );
  return {
    task:
      'Set ten original complete British cryptic clues for ' +
      answer +
      ' in ' +
      tier +
      '. Use at least four different techniques if fair. Try several senses, both definition positions and different settings. Prefer 4–10 words, natural surfaces and a small surprise. No answer in the clue. Reject unfair material, even if there are fewer than ten.',
    format:
      'Return lines of ANSWER|device|surface without enumeration|literal definition|literal signal or empty|material|one useful nudge without giving the answer. Use English. Each surface must account for all the wordplay. Use no other pipes.',
    strategies: Object.fromEntries(list.map((t) => [t, strategies[t]])),
    optionalIdeas: opportunities(answer).slice(0, 25),
  };
}
export function intake(lines, offset = 0, tier = 'standard') {
  const seen = new Set();
  return lines.map((line, i) => {
    const c = parse(line, offset + i + 1, tier);
    try {
      if (line.split('|').length !== 7 || seen.has(c.surface)) throw Error('duplicate or malformed draft');
      seen.add(c.surface);
      const guide = teach(c);
      return { status: 'awaiting review', candidate: c, guide, request: blind(c) };
    } catch (err) {
      return { status: 'rejected', line, reason: err.message };
    }
  });
}
// Never send records, materials, other outputs or solver answers to a blind worker.
export async function audition(answer, tier, workers) {
  const proposals = await workers.set(brief(answer, tier));
  const batch = intake(proposals, 0, tier),
    results = [];
  for (const row of batch) {
    const c = row.candidate;
    if (!c || c.answer !== answer) {
      results.push({ ...row, status: 'rejected', reason: row.reason || 'wrong answer' });
      continue;
    }
    const isolated = () => structuredClone(row.request);
    const [solve, editor, novice] = await Promise.all([
      workers.solve(isolated()),
      workers.edit(structuredClone(c), row.guide),
      workers.novice(isolated()),
    ]);
    results.push({ ...grade(c, editor, solve), editor, solve, novice });
  }
  return results.sort((a, b) => (b.rating || 0) - (a.rating || 0));
}
export function drafts(answer, definitions, terms = [], phrases = []) {
  const lines = [];
  for (const { device: t, material: f } of opportunities(answer, terms, phrases)) {
    for (const d of definitions) {
      let cue, body, nudge;
      if (t === 'anagram') {
        cue = 'rearranged';
        body = f.toLowerCase() + ' ' + cue;
        nudge = 'Shuffle all the letters of ' + f + '.';
      } else if (t === 'hidden') {
        cue = 'hidden in';
        body = cue + ' ' + f;
        nudge = 'Read the words after the signal together.';
      } else if (t === 'reversal') {
        cue = 'returned';
        body = f.toLowerCase() + ' ' + cue;
        nudge = 'Read ' + f + ' from right to left.';
      } else if (t === 'deletion' && f.endsWith('-' + answer.length)) {
        cue = 'without its tail';
        body = f.split('-')[0].toLowerCase() + ' ' + cue;
        nudge = 'Remove the last letter.';
      } else if (t === 'initials' || t === 'finals') {
        cue = t === 'initials' ? 'initially' : 'finally';
        body = cue + ' ' + f;
        nudge = 'Take the ' + names[t].toLowerCase() + ' of the phrase.';
      } else continue;
      lines.push([answer, t, d + ' ' + body, d, cue, f, nudge].join('|'));
    }
  }
  for (const d of definitions)
    for (const other of definitions)
      if (other !== d)
        lines.push(
          [
            answer,
            'double',
            d + ' or ' + other.toLowerCase() + '?',
            d,
            '',
            other,
            'Read the two halves separately.',
          ].join('|'),
        );
  return intake(lines, raw().length);
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [action, input, tier = 'standard'] = process.argv.slice(2);
  if (action === 'brief') console.log(JSON.stringify(brief(input, tier), null, 2));
  else if (action === 'intake')
    console.log(
      JSON.stringify(intake(readFileSync(input, 'utf8').trim().split('\n'), raw().length, tier), null, 2),
    );
  else if (action === 'blind')
    console.log(
      JSON.stringify(
        raw().map((c) => blind(c)),
        null,
        2,
      ),
    );
  else if (action === 'demo')
    console.log(
      JSON.stringify(
        drafts(
          'STAR',
          ['Celebrity', 'Leading actor', 'Heavenly body'],
          ['rats', 'arts', 'start'],
          ['first arrivals', 'singers taking a rest'],
        ),
        null,
        2,
      ),
    );
  else throw Error('Use brief ANSWER [tier], intake PATH, blind or demo');
}
