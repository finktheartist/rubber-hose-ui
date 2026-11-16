// Stamp core.js and the painted layers into every component file, so each file works on its own.
//   node tools/build.mjs          (run it after editing core.js, a file in art/, or the ART lists below)
//   node tools/build.mjs --check  (exits 1 if any file is out of date, and changes nothing)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// The layers each component carries. The gloves, the shoe and the lettering face are in the core, so every file has them.
export const ART = {
  button: ['bop-0', 'bop-1', 'bop-2', 'bird-0', 'bird-1', 'spark', 'sfx-bop'],
  toggle: ['track-0', 'track-1', 'bulb-0', 'bulb-1', 'sfx-click'],
  slider: ['trombone', 'note', 'sfx-toot'],
  checkbox: ['box-0', 'box-1', 'check', 'puff', 'sfx-splat'],
  radio: ['radio-0', 'radio-1', 'sfx-pop'],
  input: ['pen'],
  tabs: ['tab-0', 'tab-1', 'puff', 'sfx-pop'],
  progress: ['thermo-0', 'thermo-1', 'drop', 'puff', 'sfx-phew'],
  rating: ['star-0', 'star-1', 'sfx-pop'],
  toast: ['toaster-0', 'toaster-1', 'toast', 'sfx-ding'],
  tooltip: ['bird-0', 'bird-1', 'balloon', 'sfx-tweet'],
};
export const NAMES = Object.keys(ART);
const CORE_ART = ['palm', 'glove', 'fist', 'knuckle', 'shoe'];
const check = process.argv.includes('--check');
const uri = (file, type) => `data:${type};base64,` + readFileSync(join(root, file)).toString('base64');
const layers = (names) => '{\n' + names.map((n) => `  '${n}': '${uri(`art/${n}.webp`, 'image/webp')}',`).join('\n') + '\n}';

// the core as it is shipped: core.js with the shared layers and the lettering face put in at its marker
const src = readFileSync(join(root, 'core.js'), 'utf8').trim();
if (!src.includes('// @@core-art')) throw new Error('core.js: no @@core-art marker');
export const core = src.replace(/\/\/ @@core-art[^\n]*/, `addArt(${layers(CORE_ART)});\nconst FONT = '${uri('fonts/patrick-hand.woff2', 'font/woff2')}';`);

const between = (text, name, body, file) => {
  const re = new RegExp(`(// >>> ${name}[^\\n]*\\n)[\\s\\S]*?(// <<< ${name})`);
  if (!re.test(text)) throw new Error(`${file}: no ${name} markers`);
  return text.replace(re, (_, a, b) => a + body + '\n' + b);
};
let stale = 0;
const put = (file, next) => {
  let was = ''; try { was = readFileSync(file, 'utf8'); } catch {}
  if (next !== was) { stale++; if (!check) writeFileSync(file, next); console.log(`${check ? 'stale' : 'wrote'} ${file.slice(root.length + 1)} (${Math.round(next.length / 1024)} KB)`); }
};
if (import.meta.url === `file://${process.argv[1]}`) {
  for (const n of NAMES) {
    const file = join(root, n, n + '.js'), was = readFileSync(file, 'utf8');
    put(file, between(between(was, 'art', `const ART = ${layers(ART[n])};`, file), 'hose core', core, file));
  }
  put(join(root, 'skills/rubber-hose-ui/core.js'), core + '\n');
  if (check && stale) process.exit(1);
}
