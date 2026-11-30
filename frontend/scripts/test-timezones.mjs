#!/usr/bin/env node
// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
// Run the Vitest suite once per time zone so date handling is proven in UTC+5 and UTC.
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const pkgPath = require.resolve('vitest/package.json');
const bin = require(pkgPath).bin;
const vitest = join(dirname(pkgPath), typeof bin === 'string' ? bin : bin.vitest);
const zones = ['Asia/Karachi', 'UTC'];
let failed = false;
for (const zone of zones) {
  console.log(`\n── Vitest with TZ=${zone} ──`);
  const run = spawnSync(process.execPath, [vitest, 'run', ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: { ...process.env, TZ: zone },
  });
  if (run.status !== 0) failed = true;
}
process.exit(failed ? 1 : 0);
