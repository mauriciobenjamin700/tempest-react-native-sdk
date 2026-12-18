#!/usr/bin/env node
/**
 * Platform contract guard.
 *
 * Fails when code outside `src/ios` imports `src/ios` (or `@/ios`), when code
 * outside `src/android` imports `src/android` (or `@/android`) — the only
 * exceptions being the `src/sdk/ios.ts` / `src/sdk/android.ts` entries — or
 * when another subpath entry (`src/sdk/index.ts`, `src/sdk/ui.ts`, ...) imports a platform entry. The rules
 * live in `scripts/platform-lib.cjs`.
 *
 * Usage:
 *   node scripts/check-platform.mjs
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import lib from './platform-lib.cjs';

const { SOURCE_EXTENSIONS, checkFile } = lib;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'packages', 'tempest-react-native-sdk');

/**
 * Lists every source file under a directory, recursively.
 *
 * @param {string} dir Absolute directory path.
 * @returns {string[]} Absolute file paths.
 */
function listSources(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listSources(full);
    return SOURCE_EXTENSIONS.test(entry.name) ? [full] : [];
  });
}

/**
 * Entry point: checks every file under `src/`.
 *
 * @returns {number} Process exit code.
 */
function main() {
  const violations = listSources(path.join(ROOT, 'src')).flatMap((file) =>
    checkFile(path.relative(ROOT, file).split(path.sep).join('/'), readFileSync(file, 'utf8')),
  );
  if (violations.length) {
    console.error(`Platform contract violations:\n${violations.join('\n')}`);
    return 1;
  }
  console.log('Platform contract check passed.');
  return 0;
}

process.exit(main());
