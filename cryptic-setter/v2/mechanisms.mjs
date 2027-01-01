import assert from 'node:assert/strict';
export const names = {
  anagram: 'Anagram',
  double: 'Double definition',
  hidden: 'Hidden word',
  charade: 'Charade',
  container: 'Insertion',
  homophone: 'Sound-alike',
  reversal: 'Reversal',
  deletion: 'Deletion',
  initials: 'First letters',
  finals: 'Last letters',
  alternates: 'Alternate letters',
  centre: 'Central letters',
  edges: 'Outside letters',
  substitution: 'Substitution',
  movement: 'Letter movement',
  cryptic: 'Cryptic definition',
  split: 'New word boundaries',
  spoonerism: 'Spoonerism',
  abbreviation: 'Abbreviation',
  combined: 'Combined wordplay',
  allInOne: 'All-in-one',
  semiLit: 'Extended definition',
};
export const sounds = {
  FLOUR: 'FLOWER',
  KNIGHT: 'NIGHT',
  PEACE: 'PIECE',
  BRAKE: 'BREAK',
  STEEL: 'STEAL',
  CEREAL: 'SERIAL',
  WEIGHT: 'WAIT',
  SEA: 'SEE',
  TAIL: 'TALE',
  RIGHT: 'WRITE',
  MALE: 'MAIL',
  SIGHT: 'SITE',
  PLAIN: 'PLANE',
  SUN: 'SON',
  HEAR: 'HERE',
  SELL: 'CELL',
  STAIR: 'STARE',
  WEAK: 'WEEK',
  PAIR: 'PEAR',
  BARE: 'BEAR',
  SOUL: 'SOLE',
};
export const abbreviations = {
  one: ['I', 'B'],
  right: ['R', 'A'],
  river: ['R', 'A'],
  south: ['S', 'A'],
  north: ['N', 'A'],
  doctor: ['DR', 'A'],
  energy: ['E', 'A'],
  litre: ['L', 'A'],
  time: ['T', 'A'],
  king: ['R', 'B'],
  bishop: ['B', 'C'],
};
export const judgement = new Set([
  'double',
  'homophone',
  'cryptic',
  'split',
  'spoonerism',
  'allInOne',
  'semiLit',
]);
const spoons = { 'BELLY JEANS': 'JELLY BEANS', 'BUNNY PHONE': 'FUNNY BONE' };
const clean = (s) => s.toUpperCase().replace(/[^A-Z]/g, '');
const words = (s) => s.toLowerCase().match(/[a-z]+/g) || [];
const phrase = (s) => ' ' + words(s).join(' ') + ' ';
const contains = (s, f) => words(f).length > 0 && phrase(s).includes(phrase(f));
const sorted = (s) => [...s].sort().join('');
const signals = {
  anagram:
    /change|arrang|up|disturb|broadcast|dislocat|playing|strange|uneasily|work|twist|mix|broken|new|confus|wild|reset|about|reshuffl|stray|loose|moving/i,
  hidden: /\bin\b|within|part|some|little|hidden|holds|into|conceal|inside/i,
  initials: /start|initial|first|opening|head/i,
  finals: /end|finish|last|final|tail/i,
  reversal: /back|revers|return|turn|rising|upward|westward/i,
  homophone: /hear|sound|report|say|radio|aloud/i,
  container: /inside|around|in\b|hous|include|hold|through|into|contain|trap/i,
  deletion: /los|off|miss|without|cut|early end|remove|drop|short|endless|headless/i,
  centre: /heart|centr|middle|core/i,
  edges: /case|outer|outside|edges|extrem|ends|shell/i,
  movement: /mov|shift|first|last|switch|bring|comes|goes/i,
  substitution: /replac|instead|swap|chang|exchange|substitut|switch|becomes/i,
  spoonerism: /spooner/i,
};
export function verify({
  answer: a,
  device: t,
  surface: s,
  definition: d,
  indicator: i = '',
  material: f,
  direction,
  tier = 'standard',
}) {
  assert(Object.hasOwn(names, t), 'unknown mechanism');
  assert(/^[A-Z]{2,15}$/.test(a) && s && d && f && contains(s, d), 'missing clue or definition');
  if (!['cryptic', 'allInOne', 'semiLit'].includes(t))
    assert(phrase(s).startsWith(phrase(d)) || phrase(s).endsWith(phrase(d)), 'definition away from ends');
  if (!['double', 'charade', 'cryptic', 'split', 'abbreviation'].includes(t)) assert(i, 'missing signal');
  if (i) assert(contains(s, i) && (!signals[t] || signals[t].test(i)), 'bad indicator');
  const x = clean(f),
    visible = () => assert(contains(s, f), 'missing material');
  const gives = (b) => assert.equal(b, a, 'construction mismatch for ' + a);
  switch (t) {
    case 'anagram':
      visible();
      assert(x !== a && sorted(x) === sorted(a), 'incorrect anagram');
      return 'Rearrange ' + x + ' to get ' + a + '.';
    case 'hidden': {
      visible();
      const k = x.indexOf(a);
      assert(k >= 0 && !words(f).includes(a.toLowerCase()), 'not hidden');
      return x.slice(0, k).toLowerCase() + a + x.slice(k + a.length).toLowerCase() + ' hides ' + a + '.';
    }
    case 'double':
      visible();
      assert(!i && clean(d) !== x, 'need different definitions');
      return '“' + d + '” and “' + f + '” are two meanings of ' + a + '.';
    case 'charade':
    case 'split': {
      const parts = f.split('+').map(clean);
      assert(parts.length >= 2 && parts.every(Boolean));
      gives(parts.join(''));
      return parts.join(' + ') + ' gives ' + a + '.';
    }
    case 'container': {
      const [, outer, inner, pos] = /^([A-Z]+)\+([A-Z]+)@(\d+)$/.exec(f.toUpperCase()) || [];
      const k = Number(pos);
      assert(k > 0 && k < outer.length, 'invalid insertion point');
      gives(outer.slice(0, k) + inner + outer.slice(k));
      return (
        'Put ' +
        inner +
        ' inside ' +
        outer +
        ' to make ' +
        outer.slice(0, k) +
        '(' +
        inner +
        ')' +
        outer.slice(k) +
        '.'
      );
    }
    case 'reversal':
      visible();
      assert(
        !(direction === 'down' && /westward|to the left/i.test(i)) &&
          !(direction === 'across' && /rising|upward|from below/i.test(i)),
        'wrong direction',
      );
      gives([...x].reverse().join(''));
      assert(x !== a);
      return 'Read ' + x + ' backwards for ' + a + '.';
    case 'homophone':
      assert(sounds[x] === a || sounds[a] === x, 'unreviewed pronunciation');
      return x + ' sounds like ' + a + '.';
    case 'deletion': {
      const [base, ...raw] = f.toUpperCase().split('-'),
        pos = raw.map(Number);
      assert(
        contains(s, base) &&
          raw.length &&
          raw.every((k) => /^\d+$/.test(k) && +k < base.length) &&
          new Set(pos).size === pos.length,
        'bad deletion',
      );
      if (/tail|early end|endless/i.test(i)) assert(pos.includes(base.length - 1));
      if (/lead|front|engine|head|opening/i.test(i)) assert(pos.includes(0));
      gives([...base].filter((_, k) => !pos.includes(k)).join(''));
      return (
        'Remove ' +
        pos.map((k) => base[k] + ' (letter ' + (k + 1) + ')').join(' and ') +
        ' from ' +
        base +
        ' to get ' +
        a +
        '.'
      );
    }
    case 'initials':
    case 'finals':
      visible();
      gives(
        words(f)
          .map((w) => w.at(t === 'initials' ? 0 : -1))
          .join('')
          .toUpperCase(),
      );
      return 'The ' + names[t].toLowerCase() + ' of “' + f + '” spell ' + a + '.';
    case 'alternates': {
      visible();
      const even = /\beven/i.test(i);
      assert(even || /\bodd|regular|alternat/i.test(i));
      gives([...x].filter((_, k) => k % 2 === Number(even)).join(''));
      return 'Read the ' + (even ? 'even' : 'odd') + ' positions in ' + x + ' to get ' + a + '.';
    }
    case 'centre':
    case 'edges':
      visible();
      assert(x.length > a.length && (t === 'edges' ? a.length === 2 : (x.length - a.length) % 2 === 0));
      gives(t === 'edges' ? x[0] + x.at(-1) : x.slice((x.length - a.length) / 2, (x.length + a.length) / 2));
      return names[t] + ' of ' + x + ' give ' + a + '.';
    case 'substitution':
    case 'movement': {
      assert(/^[A-Za-z]+:[A-Za-z0-9]+>[A-Za-z0-9]+$/.test(f), 'malformed change');
      const [base, op] = f.toUpperCase().split(':'),
        [u, v] = (op || '').split('>');
      assert(contains(s, base) && u && v && u !== v, 'invalid change');
      if (t === 'movement') {
        assert([u, v].every((k) => /^\d+$/.test(k) && +k < base.length) && +u !== +v);
        const b = [...base];
        b.splice(+v, 0, ...b.splice(+u, 1));
        gives(b.join(''));
        return 'Move ' + base[+u] + ' in ' + base + ' to position ' + (+v + 1) + ' for ' + a + '.';
      }
      assert(/^[A-Z]$/.test(u) && /^[A-Z]$/.test(v) && base.includes(u));
      gives(base.replace(u, v));
      return 'Replace ' + u + ' in ' + base + ' with ' + v + ' to get ' + a + '.';
    }
    case 'cryptic':
      assert(clean(s) === clean(d) && f.length > 20);
      return f;
    case 'abbreviation': {
      const parts = f.split('+').map((p) => {
        const item = abbreviations[p];
        assert(item && contains(s, p) && (tier === 'hard' || item[1] !== 'C'));
        return item[0];
      });
      gives(parts.join(''));
      return parts.join(' + ') + ' gives ' + a + '.';
    }
    case 'spoonerism':
      assert(tier === 'hard' && spoons[f] && contains(s, f));
      gives(clean(spoons[f]));
      return 'Swap the starting sounds of ' + f + ' for ' + spoons[f] + '.';
    case 'combined':
    case 'allInOne':
    case 'semiLit': {
      const chunks = JSON.parse(f);
      assert(Array.isArray(chunks) && chunks.length >= (t === 'combined' ? 2 : 1));
      if (t === 'allInOne') assert(clean(d) === clean(s));
      gives(chunks.map((c) => c.answer).join(''));
      return chunks
        .map((c) => {
          assert(
            !['combined', 'allInOne', 'semiLit', 'double', 'cryptic'].includes(c.device) &&
              contains(s, c.surface),
          );
          return verify({ ...c, direction, tier });
        })
        .join(' ');
    }
  }
}
export function teach(c) {
  const { device: t, definition: d, indicator: i, nudge: n } = c;
  const fallback = {
    double: 'Find two meanings for one word.',
    charade: 'Solve the parts in order, then join them.',
    cryptic: 'Read the whole question in a different way.',
    split: 'Look for a new place to split the word.',
    abbreviation: 'Use short forms.',
  };
  assert(n && !words(n).includes(c.answer.toLowerCase()), 'missing nudge or answer in hint');
  return {
    technique: names[t],
    indicator: i,
    definition: d,
    explanation: verify(c),
    hints: [
      names[t],
      i ? 'Look at “' + i + '”.' : fallback[t],
      t === 'cryptic' ? 'The entire clue points to the answer.' : 'The definition is “' + d + '”.',
      n,
    ],
  };
}
