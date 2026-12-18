#!/usr/bin/env node
/**
 * Keeps `packages/tempest-react-native-sdk` self-contained and
 * domain-agnostic: no `@/` alias (it does not resolve once published), no
 * import reaching into an app of the monorepo, and no leftover of the
 * template domain (PokeAPI).
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'packages', 'tempest-react-native-sdk', 'src');
const RULES = [
  { pattern: /(?:from|import|require\(|mock\()\s*['"]@\//, reason: "uses the '@/' alias" },
  { pattern: /['"](?:\.\.\/)+(?:apps|\.\.\/apps)\//, reason: 'imports from apps/' },
  { pattern: /pokeapi|pokedex/i, reason: 'mentions the template domain' },
];

/**
 * Lists the TypeScript files under a directory.
 *
 * @param {string} dir Absolute directory.
 * @returns {string[]} Absolute file paths.
 */
function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sources(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

const violations = sources(SRC).flatMap((file) => {
  const text = readFileSync(file, 'utf8');
  return RULES.filter((rule) => rule.pattern.test(text)).map(
    (rule) => `${path.relative(ROOT, file)} ${rule.reason}`,
  );
});
if (violations.length) {
  console.error(`SDK boundary violations:\n${violations.join('\n')}`);
  process.exit(1);
}
console.log('SDK boundary check passed.');
