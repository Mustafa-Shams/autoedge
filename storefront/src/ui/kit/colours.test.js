// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/*
 * UI RULE guard: colours come from packages/ui-tokens/tokens.json, never typed into app code.
 * Fails when a source file under this app's src/ contains a hex colour, except:
 *   - styles/ae-*.css, generated from the tokens by packages/sync.mjs;
 *   - dev/, the dev-only /__ui gallery.
 * The app's tailwind.config.js (staff portal) is checked too. Every tuned colour lives in tokens.json (UI_GAP_AUDIT Q1).
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const HEX = /(?<![&\w])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g;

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
    const config = join(SRC, '..', 'tailwind.config.js');
    for (const file of [...sourceFiles(SRC), ...(existsSync(config) ? [config] : [])]) {
      const rel = relative(SRC, file).replace(/\\/g, '/');
      if (/^styles\/ae-[\w-]+\.css$/.test(rel) || rel === 'ui/kit/colours.test.js') continue;
      const text = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const hex of text.match(HEX) || []) {
        found.push(`${rel}: ${hex}`);
      }
    }
    expect(found).toEqual([]);
  });
});
