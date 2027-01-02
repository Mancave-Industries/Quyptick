import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { read, json } from './grid.mjs';

function session(stored = new Map()) {
  const events = {}, elements = {}, timers = [];
  let reloads = 0;
  const listen = (event, fn) => { events[event] = fn; };
  const ctx = vm.createContext({
    localStorage: { getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value) },
    document: {
      documentElement: {dataset:{}},
      addEventListener: listen,
      getElementById: id => elements[id] ??= {
        setAttribute(name, val) { this[name] = val; },
        addEventListener(event, fn) { this[event] = fn; },
        classList: { add() {}, remove() {}, toggle() {} },
      },
    },
    location: { reload() { reloads++; } },
    window: { addEventListener: listen },
    setTimeout: (fn, delay) => timers.push({ fn, delay }), clearTimeout() {},
  });
  const exec = code => vm.runInContext(code, ctx);
  exec(read('../../app/calendar.js'));
  exec(read('../../app/app.js').replace(/\bmain\(\);\s*$/, ''));
  return { ctx, exec, events, elements, timers, stored, reloads: () => reloads };
}

test('UK date includes the two seasonal clock changes and New Year', () => {
  const day = session().exec('todayKey');
  for (const [instant, expected] of [
    ['2026-12-31T23:59:59Z', '2026-12-31'],
    ['2027-01-01T00:00:00Z', '2027-01-01'],
    ['2027-03-27T23:00:00Z', '2027-03-27'],
    ['2027-03-28T23:00:00Z', '2027-03-29'],
    ['2027-07-12T22:59:59Z', '2027-07-12'],
    ['2027-07-12T23:00:00Z', '2027-07-13'],
    ['2027-10-30T23:00:00Z', '2027-10-31'],
    ['2027-10-31T23:00:00Z', '2027-10-31'],
  ]) assert.equal(day(new Date(instant)), expected);
});

test('open daily game checks at midnight, keeps old practice during a delayed release and refreshes on reconnection', async () => {
  const g = session();
  const days = { '2027-01-01': { standard: 'q2-standard-2027-01-01' } };
  const urls = [];
  g.ctx.fetch = async (url, options) => {
    urls.push({ url, cache: options.cache });
    return { ok: true, json: async () => {
      if (url.startsWith('puzzles/daily.json')) return { days };
      return { id:url.slice(8,-5), tier:'standard', entries:Array(6) };
    }};
  };
  g.exec(`
    Date.now = () => Date.parse('2027-01-01T23:59:59.000Z');
    todayKey = () => "2027-01-01";
    state.puzzle = { _dailyKey: todayKey(), _mode: "daily" };
    setupDailyRollover();
  `);
  assert.equal(g.timers[0].delay, 1000);
  assert.equal(urls.length, 0);
  g.exec('todayKey = () => "2027-01-02"');
  g.timers.shift().fn();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(g.reloads(), 0);
  assert.equal(g.elements['daily-status'].textContent, 'Archive practice · 2027-01-01');
  days['2027-01-02'] = { standard: 'q2-standard-2027-01-02' };
  g.ctx.document.hidden = true;
  await g.events.visibilitychange();
  assert.equal(g.reloads(), 0);
  g.ctx.document.hidden = false;
  await g.events.online();
  assert.equal(g.reloads(), 1);
  assert(urls.some(x => x.url === 'puzzles/q2-standard-2027-01-02.json'));
  assert(urls.every(x => x.cache === 'no-store'));
});

test('preloaded midnight unlocks the next puzzle and retains the dated archive', async () => {
  const g=session();
  const ids=['q2-standard-2027-01-01','q2-standard-2027-01-02','q2-standard-2027-01-03'];
  const days=Object.fromEntries(ids.map(id=>[id.slice(-10),{standard:id}]));
  g.ctx.fetch=async url=>({ok:true,json:async()=>url.startsWith('puzzles/daily.json')?{days}:{id:url.slice(8,-5),tier:'standard',entries:Array(6)}});
  g.exec('todayKey=()=>"2027-01-01"');
  const first=await g.exec('loadDailyPuzzle(true)');
  assert.deepEqual([...first._manifest],ids.slice(0,1));
  g.exec('state.puzzle={_dailyKey:todayKey(),_mode:"daily"}; setupDailyRollover(); todayKey=()=>"2027-01-02"');
  await g.events.online();
  assert.equal(g.reloads(),1);
  const second=await g.exec('loadDailyPuzzle(true)');
  assert.equal(second._id,ids[1]);
  assert.deepEqual([...second._manifest],ids.slice(0,2));
  g.exec('state.puzzle={_total:2,_manifest:'+JSON.stringify(ids.slice(0,2))+'}; goToPuzzle(0)');
  const archived=await g.exec('loadDailyPuzzle(true)');
  assert.equal(archived._id,ids[0]);
  assert.equal(archived._mode,'archive');
});

test('midnight never interrupts a deliberately selected archive puzzle or a playtest', () => {
  for (const init of ['{_mode:"archive"}', '{_mode:"daily",_preview:true}']) {
    const g = session();
    g.exec('state.puzzle=' + init + '; setupDailyRollover()');
    assert.equal(g.timers.length, 0);
    assert.equal(g.events.visibilitychange, undefined);
  }
});

class InstrumentedAudio {
  state = 'suspended';
  currentTime = 0;
  destination = {};
  tones = [];
  async resume() { this.state = 'running'; }
  async close() { this.state = 'closed'; }
  createOscillator() {
    const tone = {};
    this.tones.push(tone);
    return {
      frequency: { setValueAtTime(hz) { tone.hz = hz; } },
      connect(node) { tone.gain = node; },
      start(time) { tone.start = time; }, stop(time) { tone.stop = time; },
    };
  }
  createGain() {
    const node = {
      gain: {
        setValueAtTime() {},
        linearRampToValueAtTime(v) { node.peak = v; },
        exponentialRampToValueAtTime(v) { node.decay = v; },
      },
      connect(to) { node.output = to; },
    };
    return node;
  }
}

test('WebKit audio starts on touch, recovers from interruption and schedules four distinct effects', () => {
  const g = session();
  g.ctx.window.webkitAudioContext = InstrumentedAudio;
  g.exec('setupSound()');
  assert.equal(g.exec('audioCtx'), null);
  g.events.touchend({ target: { closest() { return true; } } });
  const audio = g.exec('audioCtx');
  assert.equal(audio.state, 'running');
  audio.state = 'interrupted';
  const effects = new Set();
  for (const fn of ['playTick', 'playWrong', 'playCorrect', 'playComplete']) {
    const start = audio.tones.length;
    g.exec(fn + '()');
    const notes = audio.tones.slice(start);
    assert(notes.length);
    effects.add(notes.map(n => n.hz).join(','));
  }
  assert.equal(audio.state, 'running');
  assert.equal(effects.size, 4);
  for (const t of audio.tones) {
    assert(t.hz > 20 && t.hz < 20000 && t.gain.peak > t.gain.decay && t.stop > t.start);
    assert.equal(t.gain.output, audio.destination);
  }
});

test('turning sound off cancels queued tones and stays muted across sessions', () => {
  const g = session();
  g.ctx.window.AudioContext = InstrumentedAudio;
  const audio = g.exec('setupSound(); playComplete(); audioCtx');
  g.elements['sound-toggle'].click();
  assert.equal(audio.state, 'closed');
  assert.equal(g.elements['sound-toggle']['aria-checked'], 'false');
  const next = session(g.stored);
  next.ctx.window.AudioContext = InstrumentedAudio;
  next.exec('setupSound(); playTick(); playWrong(); playComplete();');
  assert.equal(next.exec('audioCtx'), null);
  assert.equal(next.elements['sound-state'].textContent, 'Off');
  next.elements['sound-toggle'].click();
  assert.equal(next.elements['sound-state'].textContent, 'On');
  assert.equal(next.stored.get('quyptick-sound'), 'on');
  assert(next.exec('audioCtx.tones.length') > 0);
});

test('unsupported or broken audio never prevents typing, saving progress or recording a wrong answer', async () => {
  for (const Audio of [
    undefined,
    class extends InstrumentedAudio { createOscillator() { throw new Error('device unavailable'); } },
    class extends InstrumentedAudio { async resume() { throw new Error('blocked'); } },
  ]) {
    const g = session();
    g.ctx.window.AudioContext = Audio;
    g.exec(`
      setupSound();
      state.puzzle={ _id: "test", entries: [{ direction:"across", row:0, col:0, answer:"CAT" }] };
      state.cellMap=buildCellMap(state.puzzle.entries).map;
      render=flashShake=()=>{};
      for(const ch of "DOG") typeLetter(ch);
      submitEntry();
    `);
    await new Promise(resolve => setImmediate(resolve));
    const saved = JSON.parse(g.stored.get('quyptick-progress-test'));
    assert.equal(saved.attemptsUsed, 1);
    assert.equal(saved.guessHistory[0][0].letters, 'DOG');
    assert.equal(g.elements['sound-state'].textContent, 'Off');
  }
});

test('standalone PWA scopes to its own subfolder, has correct PNG dimensions and a direct Game Shed route', () => {
  const html = read('../../app/index.html');
  assert.match(html, /rel="manifest" href="\.\/manifest\.webmanifest"/);
  assert.equal(html.match(/id="sound-toggle"/g).length, 1);
  assert.match(html, /class="topbar"[\s\S]*?id="sound-toggle"/);
  assert.match(html, /class="game-shed" href="https:\/\/mancaveindustries\.store\/Gameshed\/"/);
  assert(!html.includes('/Gameshed/nav.js'));
  const manifest = json('../../app/manifest.webmanifest');
  assert.equal(manifest.display, 'standalone');
  for (const key of ['start_url', 'scope']) assert.equal(manifest[key], './');
  assert.equal(new URL(manifest.id, 'https://mancaveindustries.store/').pathname, '/Quyptick/');
  assert(manifest.icons.some(icon => icon.purpose === 'maskable'));
  const touch = html.match(/rel="apple-touch-icon" sizes="([^"]+)" href="([^"]+)"/);
  const icons = [...manifest.icons, { sizes: touch[1], src: touch[2] }];
  for (const size of ['180x180', '192x192', '512x512']) assert(icons.some(icon => icon.sizes === size));
  for (const icon of icons) {
    const data = readFileSync(new URL('../../app/' + icon.src, import.meta.url));
    assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(data.readUInt32BE(16) + 'x' + data.readUInt32BE(20), icon.sizes);
  }
});

test('retired settings cannot reopen unreviewed content or redirect a saved game', async () => {
  const g=session(new Map([['quyptick-view-mode','archive'],['quyptick-puzzle-index','0'],
    ['quyptick-daily-tier','hard'],['quyptick-league','{"hardUnlocked":true}'],
    ['quyptick-progress-puzzle-002','saved']]));
  const first='q2-standard-2027-01-01', second='q2-standard-2027-01-02';
  const days={'2026-09-01':{standard:'puzzle-002'},'2027-01-01':{standard:first},
    '2027-01-02':{standard:second,hard:'old-hard'}};
  const calls=[];
  g.ctx.fetch=async url=>{
    calls.push(url);
    return {ok:true,json:async()=>url.startsWith('puzzles/daily.json') ? {days} :
      {id:url.slice(8,-5),tier:'standard',entries:Array(6)}};
  };
  g.exec('todayKey=()=>"2027-01-02"');
  const current=await g.exec('loadDailyPuzzle(true)');
  assert.equal(current._id,second);
  assert.equal(current._mode,'daily');
  assert.deepEqual([...current._manifest],[first,second]);
  g.exec('state.puzzle={_total:2,_manifest:'+JSON.stringify([first,second])+'}; goToPuzzle(0)');
  const archived=await g.exec('loadDailyPuzzle(true)');
  assert.equal(archived._id,first);
  assert.equal(archived._mode,'archive');
  g.exec('todayKey=()=>"2027-01-03"');
  assert.equal((await g.exec('loadDailyPuzzle(true)'))._id,second);
  delete days['2027-01-01'];delete days['2027-01-02'];
  await assert.rejects(g.exec('loadDailyPuzzle(true)'),/No released/);
  g.ctx.fetch=async()=>({ok:false});
  await assert.rejects(g.exec('loadDailyPuzzle(true)'),/unavailable/);
  assert(!calls.some(url=>/puzzle-002|old-hard|manifest/.test(url)));
  assert.equal(g.stored.get('quyptick-progress-puzzle-002'),'saved');
  assert.doesNotMatch(read('../../app/index.html'),/id="(?:tier-tabs|tab-hard|tab-standard)"/);
});
