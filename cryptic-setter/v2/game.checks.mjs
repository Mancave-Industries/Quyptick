import {readBank} from './publish.mjs';
// Exercise the real game state transitions with deterministic storage and
// timers. DOM paint and audio are separately checked in browser playtests.
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
import { read, json } from './grid.mjs';
import { result } from './bank.mjs';
const { series } = result();
function game(data, stored = new Map()) {
  const timers = [],
    nodes = {};
  const el = () => ({
    classList: { add() {}, remove() {} },
    append() {},
    replaceChildren() {},
    showModal() {
      this.open = true;
    },
  });
  const context = vm.createContext({
    document: { createElement: el, createTextNode: (x) => x, getElementById: (k) => (nodes[k] ??= el()) },
    localStorage: {
      setItem: (k, x) => stored.set(k, x),
      getItem: (k) => stored.get(k),
      removeItem: (k) => stored.delete(k),
    },
    setTimeout: (fn) => timers.push(fn),
    clearTimeout() {},
    window: {},
    data,
    console,
  });
  const code = read('../../app/app.js').replace(/\bmain\(\);\s*$/, '');
  const api = vm.runInContext(
    code +
      '\n' +
      [
        'render=showSolvedPanel=showFailPanel=renderStreak=renderLeague=flashShake=()=>{};',
        'state.puzzle={...data,_id:data.id,_mode:"archive"};',
        'state.cellMap=buildCellMap(data.entries).map;state.soundOn=false;loadProgress();',
        'state.activeEntry=nonBonusEntries().find(i=>!isEntrySolved(i))??bonusEntryIndex();',
        '({context:globalThis,elapsedTime,shareResult,state,typeLetter,submitEntry,backspace,setActiveEntry,coach,assistance,computeWordleFeedback})',
      ].join('\n'),
    context,
  );
  return {
    ...api,
    nodes,
    stored,
    drain() {
      while (timers.length) timers.shift()();
    },
    guess(word) {
      [...word].forEach(api.typeLetter);
      api.submitEntry();
    },
  };
}
for (const p of [...Object.values(json('signoffs.json')), ...readBank()].map(s => s.snapshot))
  test('solve and restore ' + p.id, () => {
    let g = game(p);
    g.setActiveEntry(5);
    assert.equal(g.state.activeEntry, 0);
    g.coach(5);
    assert(!g.nodes.coach);
    for (let i = 0; i < 6; i++) {
      assert.equal(g.state.activeEntry, i);
      assert.equal(g.state.bonusUnlocked, i === 5);
      g.guess(p.entries[i].answer);
      g.drain();
      assert.equal(g.state.solved.size, i + 1);
      if (i === 2) g = game(p, g.stored);
    }
    const reload = game(p, g.stored);
    assert.equal(reload.state.solved.size, 6);
    assert.equal(reload.state.finishTime, g.state.finishTime);
    reload.coach(2);
    assert(reload.nodes.coach.open);
    assert.equal(reload.assistance(), 'unassisted');
  });
test('three shared hints survive reload and repeat views cost nothing', () => {
  const g = game(series[0]);
  assert.equal(g.state.startTime, null);
  g.coach(0);
  g.nodes.more.onclick();
  g.coach(1);
  const next = game(series[0], g.stored);
  next.coach(1);
  next.nodes.more.onclick();
  next.coach(2);
  assert.equal(next.state.help[0].step, 2);
  assert.equal(next.state.help[1].step, 1);
  assert.equal(next.state.help[2], undefined);
  assert.equal(next.state.attemptsUsed, 0);
  assert.equal(next.state.startTime, g.state.startTime);
});
test('five wrong answers end the game even if reloaded during the last animation', () => {
  const p = series[0],
    g = game(p);
  for (let i = 0; i < 5; i++) {
    g.guess('ZZZZ');
    assert.equal(g.state.attemptsUsed, i + 1);
    if (i === 4) assert(game(p, g.stored).state.failed);
    g.drain();
  }
  g.guess(p.entries[0].answer);
  assert(g.state.failed);
  assert.equal(g.state.solved.size, 0);
});
test('crossing letters survive retries and duplicate feedback consumes each letter once', () => {
  const p = series[0],
    g = game(p);
  g.guess('ECHO');
  g.drain();
  g.setActiveEntry(3);
  g.guess('ZZZZZ');
  g.drain();
  assert.equal(g.state.letters['1,3'], 'O');
  assert.equal(g.computeWordleFeedback('EEEE', 'ECHO').join(','), 'green,gray,gray,gray');
});
test('existing archive storage remains accessible without guidance', () => {
  const ids = json('../../app/puzzles/manifest.json').puzzles;
  for (const id of ids) {
    const p = json('../../app/puzzles/' + id + '.json'),
      g = game(p);
    g.coach(g.state.activeEntry);
    assert(!g.nodes.coach);
    const idx = g.state.activeEntry;
    g.guess(p.entries[idx].answer);
    assert(game(p, g.stored).state.solved.has(idx));
  }
});
test('backspace can cross a solved letter without changing it', () => {
  const g = game(series[0]);
  g.setActiveEntry(1);
  g.guess('SPRING');
  g.drain();
  g.setActiveEntry(3);
  for (const ch of 'OLI') g.typeLetter(ch);
  g.backspace();
  assert.equal(g.state.cursor, 1);
  assert.equal(g.state.letters['3,3'], 'I');
  assert.equal(g.state.letters['2,3'], undefined);
  for (const ch of 'L') g.typeLetter(ch);
  g.backspace();
  assert.equal(g.state.cursor, 1);
  for (const ch of 'LIVE') g.typeLetter(ch);
  g.submitEntry();
  assert(g.state.solved.has(3));
});
test('time freezes through reload and both share routes keep links without answers', async () => {
  const g = game(series[0]);
  assert.equal(g.elapsedTime(), '00:00');
  g.typeLetter('E');
  assert(g.state.startTime);
  g.state.startTime = Date.now() - 3661000;
  g.coach(0);
  for (const entry of series[0].entries) {
    g.state.cursor = 0;
    g.guess(entry.answer);
    g.drain();
  }
  const next = game(series[0], g.stored);
  assert(next.state.finishTime);
  assert.equal(next.elapsedTime(), '01:01:01');
  let native, copy;
  next.context.navigator = {share: async ({text}) => { native = text; }};
  await next.shareResult();
  next.context.showToast = () => {};
  next.context.navigator = {clipboard: {writeText: async t => { copy = t; }}};
  await next.shareResult();
  assert.equal(native, copy);
  assert(native.includes('⏱ 01:01:01 · Hints 1/3'));
  assert(native.endsWith('https://mancaveindustries.store/Quyptick/\nhttps://mancaveindustries.store/'));
  for (const e of series[0].entries) assert(!native.includes(e.answer));
});
