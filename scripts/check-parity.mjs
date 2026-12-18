#!/usr/bin/env node
/**
 * Parity matrix between tempest-react-sdk (web) and this native SDK.
 *
 * Reads the web SDK public surface (component folders in `src/components`,
 * `use-*.ts` hooks in `src/hooks`, top-level module folders in `src/` plus the
 * subpaths in its `package.json` "exports"), the names exported by our
 * subpath entries in `packages/tempest-react-native-sdk/src/sdk/`, and the committed decisions in
 * `scripts/parity-status.json`. A web item exported under the same name here
 * is auto-detected as ported.
 *
 * Usage:
 *   node scripts/check-parity.mjs --check   exit 1 if a web item has no status,
 *                                           docs/parity.md is missing/out of date,
 *                                           or TEMPEST_REACT_SDK_DIR is invalid
 *   node scripts/check-parity.mjs --write   regenerate docs/parity.md
 *
 * The web SDK path comes from `TEMPEST_REACT_SDK_DIR` (default
 * `../tempest-react-sdk`, relative to the repo root). `--check` skips with
 * exit 0 only when `TEMPEST_REACT_SDK_DIR` is unset (or empty) and the sibling
 * checkout is absent, so machines without it do not fail. When
 * `TEMPEST_REACT_SDK_DIR` is set to an invalid path or `docs/parity.md` is out
 * of date, `--check` exits 1. `--write` always exits 1 when the web SDK is
 * missing, because regenerating without the source would erase the matrix.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import lib from './parity-lib.cjs';

const { findMissing, hookFileToName, parseExportedNames, renderMarkdown, resolveItem, summarize, CATEGORIES } = lib;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STATUS_FILE = path.join(ROOT, 'scripts', 'parity-status.json');
const SDK_ENTRIES = path.join(ROOT, 'packages', 'tempest-react-native-sdk', 'src', 'sdk');
const PLATFORM_ENTRIES = new Set(['ios.ts', 'android.ts']);
const OUTPUT = path.join(ROOT, 'docs', 'parity.md');
const NON_MODULE_DIRS = new Set(['components', 'hooks']);

/**
 * Lists sub-directory names of a directory.
 *
 * @param {string} dir Absolute directory path.
 * @returns {string[]} Sorted directory names, empty when `dir` does not exist.
 */
function listDirs(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

/**
 * Collects the web SDK public surface per category.
 *
 * Modules merge `src/` folders with `package.json` export subpaths so entry
 * points that live outside `src/` (e.g. `node-css-loader`) are covered too;
 * file subpaths such as `./pcm-worklet.js` are assets, not modules.
 *
 * @param {string} webDir Web SDK checkout.
 * @returns {{components: string[], hooks: string[], modules: string[]}}
 */
function readWebSurface(webDir) {
  const src = path.join(webDir, 'src');
  const components = listDirs(path.join(src, 'components'));
  const hooksDir = path.join(src, 'hooks');
  const hooks = existsSync(hooksDir)
    ? readdirSync(hooksDir).map(hookFileToName).filter(Boolean).sort()
    : [];
  const modules = new Set(listDirs(src).filter((name) => !NON_MODULE_DIRS.has(name)));
  const pkgPath = path.join(webDir, 'package.json');
  if (existsSync(pkgPath)) {
    const exportsField = JSON.parse(readFileSync(pkgPath, 'utf8')).exports || {};
    for (const key of Object.keys(exportsField)) {
      const name = key.replace(/^\.\/?/, '');
      if (name && !name.includes('/') && !path.extname(name)) modules.add(name);
    }
  }
  return { components, hooks, modules: [...modules].sort() };
}

/**
 * Entry point: resolves the matrix and runs the requested mode.
 *
 * @returns {number} Process exit code.
 */
function main() {
  const mode = process.argv.includes('--write') ? 'write' : 'check';
  const explicitSdkDir = process.env.TEMPEST_REACT_SDK_DIR;
  const webDir = path.resolve(ROOT, explicitSdkDir || '../tempest-react-sdk');

  if (!existsSync(path.join(webDir, 'src', 'components'))) {
    const message =
      `tempest-react-sdk not found at ${webDir}. ` +
      'Set TEMPEST_REACT_SDK_DIR to the web SDK checkout to run the parity check.';
    if (mode === 'check' && !explicitSdkDir) {
      console.log(`${message} Skipping.`);
      return 0;
    }
    console.error(message);
    return 1;
  }

  const surface = readWebSurface(webDir);
  const exported = new Set(
    readdirSync(SDK_ENTRIES)
      .filter((file) => file.endsWith('.ts') && !PLATFORM_ENTRIES.has(file))
      .flatMap((file) => [...parseExportedNames(readFileSync(path.join(SDK_ENTRIES, file), 'utf8'))]),
  );
  const statusFile = JSON.parse(readFileSync(STATUS_FILE, 'utf8'));

  const resolved = {};
  const stale = [];
  for (const { key } of CATEGORIES) {
    const entries = statusFile[key] || {};
    resolved[key] = surface[key].map((name) => resolveItem(name, entries[name], exported));
    const known = new Set(surface[key]);
    for (const name of Object.keys(entries)) {
      if (!known.has(name)) stale.push(`${key}/${name}`);
    }
  }

  const summary = summarize(resolved);
  for (const { key, title } of CATEGORIES) {
    const s = summary[key];
    console.log(
      `${title}: ${s.total} total, ${s.ported} ✅, ${s['native-equivalent']} 🔁, ${s.ios} 🍎, ` +
        `${s.android} 🤖, ${s['not-applicable']} ⛔, ${s.pending} ⏳, ${s.missing} sem status`,
    );
  }
  if (stale.length) {
    console.warn(`Entries in parity-status.json not found in the web SDK:\n  ${stale.join('\n  ')}`);
  }

  const missing = findMissing(resolved);
  const markdown = renderMarkdown(resolved);

  if (mode === 'write') {
    writeFileSync(OUTPUT, markdown);
    console.log(`Wrote ${path.relative(ROOT, OUTPUT)}.`);
    if (missing.length) console.warn(`Items without status:\n  ${missing.join('\n  ')}`);
    return 0;
  }

  if (missing.length) {
    console.error(
      `Web SDK items without a parity status (add them to scripts/parity-status.json):\n  ${missing.join('\n  ')}`,
    );
    return 1;
  }
  if (!existsSync(OUTPUT) || readFileSync(OUTPUT, 'utf8') !== markdown) {
    console.error('docs/parity.md is out of date: run npm run parity:write.');
    return 1;
  }
  console.log('Parity check passed.');
  return 0;
}

process.exit(main());
