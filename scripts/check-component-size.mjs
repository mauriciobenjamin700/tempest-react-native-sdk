#!/usr/bin/env node
/**
 * Caps every component `index.tsx` / `index.web.tsx` at 150 lines, in the SDK
 * package and in the showcase app: a component that grows past that is split
 * into hooks and subcomponents next to it.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_LINES = 150;
const SOURCE_ROOTS = [
  path.join(ROOT, 'packages', 'tempest-react-native-sdk', 'src'),
  path.join(ROOT, 'apps', 'showcase', 'src'),
];

/**
 * Lists the directories whose components the cap applies to.
 *
 * @param {string} src A workspace `src/` directory.
 * @returns {string[]} Absolute directories.
 */
function componentRoots(src) {
  const roots = [path.join(src, 'shared', 'components'), path.join(src, 'layouts')];
  const features = path.join(src, 'features');
  if (existsSync(features)) {
    for (const entry of readdirSync(features, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        roots.push(path.join(features, entry.name, 'components'), path.join(features, entry.name, 'screens'));
      }
    }
  }
  return roots.filter((dir) => existsSync(dir));
}

/**
 * Collects the oversized component entry files under a directory.
 *
 * @param {string} dir Absolute directory.
 * @returns {string[]} One message per violation.
 */
function oversized(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return oversized(full);
    if (entry.name !== 'index.tsx' && entry.name !== 'index.web.tsx') return [];
    const text = readFileSync(full, 'utf8').replace(/\r\n/g, '\n').replace(/\n$/, '');
    const lines = text.length ? text.split('\n').length : 0;
    return lines > MAX_LINES ? [`${path.relative(ROOT, full)}: ${lines} lines (max ${MAX_LINES})`] : [];
  });
}

const violations = SOURCE_ROOTS.flatMap(componentRoots).flatMap(oversized);
if (violations.length) {
  console.error(`Component size violations:\n${violations.join('\n')}`);
  process.exit(1);
}
console.log('Component size check passed.');
