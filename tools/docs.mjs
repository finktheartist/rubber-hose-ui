// Write every folder's README.md and index.html, registry.json and llms.txt from tools/spec.mjs.
//   node tools/docs.mjs          (run it after editing tools/spec.mjs)
//   node tools/docs.mjs --check  (exits 1 if anything is out of date, and changes nothing)
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPEC, REPO, SITE, AUTHOR, COMMON_LIMITS } from './spec.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), check = process.argv.includes('--check');
let stale = 0;
const put = (rel, next) => {
  let was = ''; try { was = readFileSync(join(root, rel), 'utf8'); } catch {}
  if (next !== was) { stale++; if (!check) writeFileSync(join(root, rel), next); console.log(`${check ? 'stale' : 'wrote'} ${rel}`); }
};
const kb = (id) => Math.round(statSync(join(root, id, id + '.js')).size / 1024);
const table = (head, rows) => `| ${head.join(' | ')} |\n|${head.map(() => '---').join('|')}|\n` + rows.map((r) => `| ${r.join(' | ')} |`).join('\n');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

for (const c of SPEC) {
  // ---- the folder's README
  put(`${c.id}/README.md`, `# ${c.name}

${c.intro.join('\n\n')}

One of eleven files in this repo. Same idea in each (an ordinary control who is a cartoon character), different control.

## Run it

\`\`\`sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/${c.id}/
\`\`\`

\`?embed=1\` hides the heading and the hint.

## Use it

\`${c.id}.js\` is the whole component: one file of about ${kb(c.id)} KB with its drawings inside it, and no dependencies.

\`\`\`html
${c.use}
\`\`\`

\`\`\`js
${c.js}
\`\`\`

${c.attrs.length ? table(['attribute', 'what it sets', 'default'], c.attrs) + '\n\n' : ''}${c.notes.map((n) => `- ${n}`).join('\n')}
- **He has a line to say.** \`el.line\` is what he last said about what happened, and each new one fires \`hose:line\` with \`{ text }\`. Show it under the control or ignore it.

## What happens

${table(['you', 'it'], c.happens)}

With \`prefers-reduced-motion\` he goes straight to each end state and holds still.

## Limits

${[...c.limits, ...COMMON_LIMITS].map((l) => `- ${l}`).join('\n')}
`);

  // ---- the folder's demo page
  const d = c.demo;
  put(`${c.id}/index.html`, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rubber Hose ${c.name}</title>
<style>
  :root { --ink: #251d16; --paper: #ecd7ac; --cream: #fbe7c0; --mute: #6f5a40; --hand: "Hose Hand", "Patrick Hand", "Comic Sans MS", "Chalkboard SE", cursive; }
  html { overflow-x: clip; background: var(--paper) url(../gallery/paper.jpg) center / cover fixed; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; color: var(--ink); font: 400 19px/1.3 var(--hand); overflow-x: clip; }
  main { width: min(640px, 100vw - 32px); padding: 34px 0 56px; text-align: center; }
  h1 { margin: 0; font: 400 32px/1.1 var(--hand); }
  .sub { margin: 4px 0 0; color: var(--mute); }
  .stage { display: grid; justify-items: center; align-content: center; gap: 8px; min-height: 250px; padding: 14px 0; }
  .hint { margin: 0 4px; color: var(--mute); font-size: 17px; }
  .said { margin: 8px 4px 0; min-height: 1.4em; }
  .row { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 10px; margin: 14px 4px 0; }
  .row input[type=range] { width: 200px; accent-color: #e4472c; }
  .pill { min-height: 34px; padding: 2px 14px 4px; border: 2.5px solid var(--ink); border-radius: 999px; background: var(--cream); box-shadow: 0 3px 0 rgba(37, 29, 22, .25); font: inherit; font-size: 17px; color: inherit; cursor: pointer; }
  .pill:active { translate: 0 2px; box-shadow: 0 1px 0 rgba(37, 29, 22, .25); }
  a { color: inherit; } :focus-visible { outline: 3px dashed var(--ink); outline-offset: 3px; }
  code { font: inherit; padding: 0 5px 1px; border-radius: 6px; background: rgba(251, 231, 192, .8); border: 1.5px solid rgba(37, 29, 22, .3); }
  .embed, .embed body { background: none; } .embed body { place-items: start center; min-height: 0; } .embed h1, .embed .sub, .embed .hint, .embed .back { display: none; } .embed main { padding: 0; }
</style>
</head>
<body>
<main>
  <h1>${c.name}</h1>
  <p class="sub">${c.sub} <code>&lt;${c.tag}&gt;</code></p>
  <div class="stage">
    ${d.html}${d.toast ? '\n    <button class="pill" type="button" id="save">Save</button>' : ''}
  </div>${d.drive ? '\n  <div class="row"><label>Progress <input type="range" id="feed" min="0" max="100" value="0"></label><button class="pill" type="button" id="run">Run</button><button class="pill" type="button" id="reset">Reset</button></div>' : ''}
  <p class="hint">${d.hint}</p>
  <p class="said" aria-live="polite"></p>
  <p class="hint back"><a href="../gallery/">All eleven</a> · <a href="https://github.com/${REPO}/blob/main/${c.id}/README.md">Docs</a></p>
</main>
<script src="${c.id}.js"></script>
<script>
// This page's own wiring. The component is all in ${c.id}.js.
// ?embed=1 hides the heading and the hint.
const Q = new URLSearchParams(location.search), el = document.getElementById('el'), said = document.querySelector('.said');
if (Q.get('embed') === '1') document.documentElement.classList.add('embed');
const say = (t) => { said.textContent = t; };
el.addEventListener('hose:line', (e) => say(e.detail.text)); if (el.line) say(el.line);
${d.toast ? "document.getElementById('save').addEventListener('click', () => el.show('Saved successfully!', 'Saved!'));"
    : d.drive ? `const feed = document.getElementById('feed'); let timer = 0;
feed.addEventListener('input', () => { clearInterval(timer); el.set(feed.value / 100); });
document.getElementById('reset').addEventListener('click', () => { clearInterval(timer); feed.value = 0; el.reset(); });
// a pretend load: it moves in surges, the way a real one does
document.getElementById('run').addEventListener('click', () => { clearInterval(timer); let p = 0; el.reset(); timer = setInterval(() => { p = Math.min(1, p + Math.random() * 0.09); feed.value = p * 100; el.set(p); if (p >= 1) clearInterval(timer); }, 220); });`
      : ''}
</script>
</body>
</html>
`);
}

// ---- registry.json, for `npx shadcn add finktheartist/rubber-hose-ui/NAME`
put('registry.json', JSON.stringify({
  $schema: 'https://ui.shadcn.com/schema/registry.json', name: 'rubber-hose-ui', homepage: SITE,
  items: SPEC.map((c) => ({
    name: c.id, type: 'registry:file', title: `Rubber Hose ${c.name}`,
    description: `${c.desc} One file of about ${kb(c.id)} KB with its drawings inside it, no dependencies, defines <${c.tag}>.`,
    author: AUTHOR, categories: c.categories,
    files: [{ path: `${c.id}/${c.id}.js`, type: 'registry:file', target: `~/public/rubber-hose-ui/${c.id}.js` }],
    docs: `Rubber Hose ${c.name} is a plain script that registers a custom element. Load /rubber-hose-ui/${c.id}.js with a script tag (not a module), ${c.docs} More: ${SITE}`,
  })),
}, null, 2) + '\n');

// ---- llms.txt
put('llms.txt', `# Rubber Hose UI

> Eleven ordinary UI controls as a 1930s rubber-hose cartoon, in which every control is a character: the button gets bopped, the slider is a trombone, the toast is a toaster. Each is one plain script that registers a custom element, with its drawings inside it: no dependencies, no build step, no other files to fetch. MIT licensed.

Live gallery: ${SITE}
Source: https://github.com/${REPO}

## Drop-in components

Each is one plain script that registers a custom element. Load it with a script tag, not as a module. Do not rewrite or split the file: the painted layers are inside it as data. Each file carries a copy of the shared core; the first one loaded sets window.RubberHose and the rest reuse it, so any mix shares one clock.

${SPEC.map((c) => `- [${c.name}](${SITE}/${c.id}/${c.id}.js): ${c.desc} \`<${c.tag}>\`: ${c.docs.replace(/^then use |^put /, (m) => (m === 'put ' ? 'Put ' : ''))} [Docs](https://github.com/${REPO}/blob/main/${c.id}/README.md)`).join('\n')}

Install any one with the shadcn CLI: \`npx shadcn add ${REPO}/NAME\`, where NAME is ${SPEC.map((c) => c.id).join(', ')}. The file lands in \`public/rubber-hose-ui/\`.

Each is a drawing 300 pixels wide with a real control over it; give the element another CSS width and it scales. They are drawn for a light page. Each says a line about what just happened: el.line, and a hose:line event with { text }. Everything stops moving for prefers-reduced-motion.

## The skill

- [rubber-hose-ui skill](${SITE}/skills/rubber-hose-ui/SKILL.md): the workflow and rules these were made by. Install with \`npx skills add ${REPO}\`.
- [core.js](${SITE}/skills/rubber-hose-ui/core.js): the shared core (the clock, painted layers, noodle limbs, gloves, shoes, lettering, a custom-element base class).
- [starter.html](${SITE}/skills/rubber-hose-ui/starter.html): the smallest whole example, a favourite button who is a star.
- [look.mjs](${SITE}/skills/rubber-hose-ui/look.mjs): stops the clock, steps a reaction to chosen moments and saves the frames side by side.

## How the art was made

- [making-of/README.md](${SITE}/making-of/README.md): how the characters were designed, generated, cut into layers and joined to limbs drawn in code.
- [making-of/prompts.md](${SITE}/making-of/prompts.md): every image prompt and setting, in order.
`);
if (check && stale) process.exit(1);
