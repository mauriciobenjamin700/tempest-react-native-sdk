#!/usr/bin/env node
/**
 * Keeps `packages/tempest-react-native-sdk/package.json` in step with the
 * code: every `src/sdk/*.ts` entry is an export subpath, every package an
 * entry reaches is a peer dependency, and only the packages the root and
 * `/ui` reach are required (the rest are optional, per subpath).
 *
 * `--print` lists the packages each subpath reaches.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import lib from './package-lib.cjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGE_DIR = path.join(ROOT, 'packages', 'tempest-react-native-sdk');
const REQUIRED_FROM = ['.', './ui'];

const graph = lib.subpathPackages(PACKAGE_DIR);
if (process.argv.includes('--print')) {
  for (const [subpath, packages] of Object.entries(graph)) console.log(`${subpath.padEnd(18)} ${packages.join(' ')}`);
}
const manifest = JSON.parse(readFileSync(path.join(PACKAGE_DIR, 'package.json'), 'utf8'));
const problems = lib.checkManifest(graph, manifest, REQUIRED_FROM);
if (problems.length) {
  console.error(`Package manifest problems:\n${problems.join('\n')}`);
  process.exit(1);
}
console.log('Package manifest check passed.');
