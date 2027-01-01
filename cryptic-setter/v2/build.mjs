import { writeFileSync, mkdirSync, copyFileSync, cpSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { result, bank } from './bank.mjs';
import { read, compile, blind, mask } from './grid.mjs';
const app = fileURLToPath(new URL('../../app/', import.meta.url));
export function build(target, prepare = false) {
  const out = resolve(target);
  assert(!out.startsWith(app) && !existsSync(out), 'choose a fresh output path outside app');
  if (prepare) {
    const requests = compile(bank()).flatMap((g) => g.map((c) => blind(c, mask(c, g))));
    return writeFileSync(out, JSON.stringify(requests, null, 2));
  }
  const { stats, series } = result();
  mkdirSync(join(out, 'puzzles'), { recursive: true });
  cpSync(join(app, 'icons'), join(out, 'icons'), { recursive: true });
  for (const name of ['style.css', 'app.js', 'calendar.js', 'foundry.css', 'manifest.webmanifest']) copyFileSync(join(app, name), join(out, name));
  writeFileSync(
    join(out, 'index.html'),
    read('../../app/index.html')
      .replace('<html ', '<html data-playtest="true" ')
      .replace(/<script src="\/Gameshed.*<\/script>/, '')
      .replace('<title>QUYPTICK — The Daily Cryptic', '<title>QUYPTICK — private playtest'),
  );
  const put = (name, data) => writeFileSync(join(out, 'puzzles', name + '.json'), JSON.stringify(data));
  for (const p of series) put(p.id, p);
  put('daily', { days: {}, preview: true });
  put('manifest', { puzzles: series.map((p) => p.id), preview: true });
  console.log(stats);
  return { stats, series };
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  assert(process.argv[2], 'provide a new output path');
  build(process.argv[2], process.argv.includes('--blind'));
}
