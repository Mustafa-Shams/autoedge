#!/usr/bin/env node
/**
 * Copy the shared design system into each app as committed files.
 *
 *   node packages/sync.mjs          write the copies
 *   node packages/sync.mjs --check  exit 1 if any committed copy differs from its source or a stale copy remains
 *
 * Sources (single source of truth):
 *   packages/ui-tokens/tokens.json  → CSS variables, Tailwind v4 @theme (storefront), Tailwind v3 theme module (staff),
 *                                     backend/app/emails/tokens.json (email theme)
 *   packages/ui-tokens/base.css     → shared base styles
 *   packages/ui-kit/src/**          → src/ui/kit/** (components, helpers, their tests)
 *   packages/ui-kit/utils/**        → src/utils/** (central API date util + tests)
 *   packages/ui-kit/dev/**          → src/dev/** (dev-only /__ui gallery)
 *   packages/ui-kit/tooling/**      → scripts/** (Vitest runner, Vite font-preload plugin)
 *   packages/ui-kit/brand/**        → public/** (favicons, apple-touch-icon, og:image), copied byte for byte
 *   tokens.json color.paper         → <meta name="theme-color"> in each app's index.html
 *
 * Vercel builds each app folder on its own, so apps never import from packages/.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const APPS = ['storefront', 'frontend'];
const NOTE = 'GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.';
const CSS_HEADER = `/* ${NOTE} */\n`;
const JS_HEADER = `// ${NOTE}\n`;

const read = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const tokens = JSON.parse(read(join(here, 'ui-tokens', 'tokens.json')));
const baseCss = read(join(here, 'ui-tokens', 'base.css'));

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');
const radiusVar = (key) => (key === 'ae' ? '--ae-radius' : `--ae-radius-${key.replace(/^ae-/, '')}`);
const shadowVar = (key) => `--ae-shadow-${key.replace(/^ae-/, '')}`;

function cssVariables() {
  const lines = [':root {'];
  for (const [name, hex] of Object.entries(tokens.color)) lines.push(`  --ae-${name}: ${hex};`, `  --ae-${name}-rgb: ${rgb(hex)};`);
  for (const [name, value] of Object.entries(tokens.font)) lines.push(`  --ae-font-${name}: ${value};`);
  for (const [name, value] of Object.entries(tokens.radius)) lines.push(`  ${radiusVar(name)}: ${value};`);
  for (const [name, value] of Object.entries(tokens.shadow)) lines.push(`  ${shadowVar(name)}: ${value};`);
  for (const [name, value] of Object.entries(tokens.motion)) lines.push(`  --ae-${name}: ${value};`);
  for (const [name, value] of Object.entries(tokens.layout)) lines.push(`  --ae-${name}: ${value};`);
  return lines.concat('}').join('\n') + '\n';
}

function tailwindV4Theme() {
  const lines = ['@theme {'];
  for (const name of Object.keys(tokens.color)) lines.push(`  --color-${name}: var(--ae-${name});`);
  lines.push('  --font-display: var(--ae-font-display);', '  --font-sans: var(--ae-font-sans);', '  --font-brand: var(--ae-font-brand);');
  for (const name of Object.keys(tokens.radius)) lines.push(`  --radius-${name}: var(${radiusVar(name)});`);
  for (const name of Object.keys(tokens.shadow)) lines.push(`  --shadow-${name}: var(${shadowVar(name)});`);
  lines.push('  --ease-ae-out: var(--ae-ease-out);');
  return lines.concat('}').join('\n') + '\n';
}

function tailwindV3Module() {
  const color = (name) => `rgb(var(--ae-${name}-rgb) / <alpha-value>)`;
  const colors = {};
  for (const name of Object.keys(tokens.color)) {
    const [group, sub] = name.split(/-(.+)/);
    if (sub) {
      colors[group] = typeof colors[group] === 'string' ? { DEFAULT: colors[group] } : (colors[group] || {});
      colors[group][sub] = color(name);
    } else if (colors[group] && typeof colors[group] === 'object') colors[group].DEFAULT = color(name);
    else colors[group] = color(name);
  }
  const theme = {
    colors,
    fontFamily: { display: ['var(--ae-font-display)'], sans: ['var(--ae-font-sans)'], brand: ['var(--ae-font-brand)'] },
    borderRadius: Object.fromEntries(Object.keys(tokens.radius).map((k) => [k, `var(${radiusVar(k)})`])),
    boxShadow: Object.fromEntries(Object.keys(tokens.shadow).map((k) => [k, `var(${shadowVar(k)})`])),
    transitionTimingFunction: { 'ae-out': 'var(--ae-ease-out)' },
  };
  return JS_HEADER + `export const aeTheme = ${JSON.stringify(theme, null, 2)};\n`;
}

/** JS/JSX copy with the header after any shebang. */
function withJsHeader(text) {
  if (text.startsWith('#!')) {
    const nl = text.indexOf('\n') + 1;
    return text.slice(0, nl) + JS_HEADER + text.slice(nl);
  }
  return JS_HEADER + text;
}

function listFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full).map((f) => join(entry.name, f)) : [entry.name];
  });
}

/** Directory copies: [source dir, target dir inside each app, managed (stale files are drift)] */
const TREES = [
  ['ui-kit/src', 'src/ui/kit', true],
  ['ui-kit/utils', 'src/utils', false],
  ['ui-kit/dev', 'src/dev', true],
  ['ui-kit/tooling', 'scripts', false],
];

const outputs = new Map();
const managedDirs = [];
for (const app of APPS) {
  outputs.set(`${app}/src/styles/ae-tokens.css`, CSS_HEADER + cssVariables());
  outputs.set(`${app}/src/styles/ae-base.css`, CSS_HEADER + baseCss);
  for (const [src, dest, managed] of TREES) {
    for (const file of listFiles(join(here, src))) {
      outputs.set(`${app}/${dest}/${file.replace(/\\/g, '/')}`, withJsHeader(read(join(here, src, file))));
    }
    if (managed) managedDirs.push(`${app}/${dest}`);
  }
}
// Brand assets (favicons, touch icon, og:image) are copied byte for byte into each app's public folder.
const binaries = new Map();
for (const app of APPS) {
  for (const file of listFiles(join(here, 'ui-kit', 'brand'))) {
    if (app === 'frontend' && file === 'og-image.png') continue; // social sharing image: storefront only
    binaries.set(`${app}/public/${file.replace(/\\/g, '/')}`, join(here, 'ui-kit', 'brand', file));
  }
}
outputs.set('storefront/src/styles/ae-theme.css', CSS_HEADER + tailwindV4Theme());
outputs.set('frontend/tailwind.ae-tokens.js', tailwindV3Module());
// Browser UI colour (mobile address bar, task switcher): the paper token, written into each app's index.html head.
const THEME_COLOR_LINE = `    <meta name="theme-color" content="${tokens.color.paper}" /><!-- generated by packages/sync.mjs from tokens.json (paper) -->`;
for (const app of APPS) {
  const rel = `${app}/index.html`;
  const html = read(join(root, rel));
  const without = html.replace(/^[ \t]*<meta name="theme-color"[^\n]*\n/m, '');
  outputs.set(rel, without.replace(/^([ \t]*<meta charset="UTF-8" \/>\n)/m, `$1${THEME_COLOR_LINE}\n`));
}
// Emails: the backend deploys from backend/ only, so it gets its own copy of the tokens (read by app/emails/theme.py).
const { $comment: _sourceNote, ...tokenValues } = tokens;
outputs.set('backend/app/emails/tokens.json', JSON.stringify({ $comment: NOTE, ...tokenValues }, null, 2) + '\n');

const check = process.argv.includes('--check');
const drift = [];
for (const [rel, content] of outputs) {
  const target = join(root, rel);
  const current = existsSync(target) ? read(target) : null;
  if (current === content) continue;
  if (check) drift.push(rel);
  else {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
    console.log('wrote', rel);
  }
}
for (const [rel, source] of binaries) {
  const target = join(root, rel);
  const want = readFileSync(source);
  if (existsSync(target) && readFileSync(target).equals(want)) continue;
  if (check) drift.push(rel);
  else {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, want);
    console.log('wrote', rel);
  }
}
// Files left in managed folders that no longer have a source.
for (const dir of managedDirs) {
  for (const file of listFiles(join(root, dir))) {
    const rel = `${dir}/${file.replace(/\\/g, '/')}`;
    if (!outputs.has(rel)) drift.push(`${rel} (stale: no source)`);
  }
}
if (drift.length) {
  console.error((check ? 'Shared UI copies are out of date:\n  ' : 'Remove stale copies:\n  ') + drift.join('\n  ')
    + '\nRun: node packages/sync.mjs');
  process.exit(1);
}
if (check) console.log(`Shared UI copies match packages/ (${outputs.size + binaries.size} files).`);
else console.log(`Shared UI copies up to date (${outputs.size + binaries.size} files). Source: ${relative(root, here)}`);
