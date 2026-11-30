// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/*
 * UI RULE guard: colours come from packages/ui-tokens/tokens.json, never typed into app code.
 * Fails when a source file under this app's src/ contains a hex colour, except:
 *   - styles/ae-*.css, generated from the tokens by packages/sync.mjs;
 *   - dev/, the dev-only /__ui gallery;
 *   - the legacy palette in index.css that waits on the owner's decision (docs/UI_GAP_AUDIT.md, Q1). Those values
 *     are listed one by one, so a NEW hex in index.css also fails.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const HEX = /(?<![&\w])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g;
const LEGACY_INDEX_CSS = new Set([
  '#F5F5F6', '#17652F', '#7A4F00', '#6D28D9', '#A61B1B', '#475569', '#8A0C18', '#3A050B',
  '#EFEFEF', '#B3B8BF', '#868D95', '#FFF',
]);

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'dev' || entry.name === 'node_modules' ? [] : sourceFiles(full);
    return /\.(jsx?|tsx?|css)$/.test(entry.name) ? [full] : [];
  });
}

describe('no hard-coded colours outside the tokens', () => {
  it('finds none in src/', () => {
    const found = [];
    for (const file of sourceFiles(SRC)) {
      const rel = relative(SRC, file).replace(/\\/g, '/');
      if (/^styles\/ae-[\w-]+\.css$/.test(rel) || rel === 'ui/kit/colours.test.js') continue;
      const text = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const hex of text.match(HEX) || []) {
        if (rel === 'index.css' && LEGACY_INDEX_CSS.has(hex.toUpperCase())) continue;
        found.push(`${rel}: ${hex}`);
      }
    }
    expect(found).toEqual([]);
  });
});
