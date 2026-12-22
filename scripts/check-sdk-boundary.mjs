#!/usr/bin/env node
/**
 * Keeps `packages/tempest-react-native-sdk` self-contained and
 * domain-agnostic: no `@/` alias (it does not resolve once published), no
 * import reaching into an app of the monorepo, and no leftover of the
 * template domain (PokeAPI).
 *
 * Also keeps the optional peers that a subpath loads on demand from coming
 * back as a top-level import: a static `import` of one makes every app that
 * imports the subpath install it, even for the pure helpers. `import type`
 * is fine (erased), and tests are skipped (they mock the peers).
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
 * Optional peers loaded with a guarded `require` (see `services/onnx/runtime.ts`).
 * `allow` lists the files still importing the peer at the top level, outside
 * the subpaths that promise to work without it.
 */
const LAZY_PEERS = [
  { name: 'onnxruntime-react-native', allow: [] },
  { name: 'react-native-webrtc', allow: [] },
  { name: 'expo-location', allow: [] },
  {
    name: 'expo-network',
    allow: [
      'shared/hooks/useOnline.ts',
      'shared/components/ui/internal/useNetworkOnline.ts',
      'services/offline/network.ts',
    ],
  },
];

/**
 * Whether a source statically imports (or re-exports from) a module.
 *
 * @param {string} text File contents.
 * @param {string} name Module name.
 * @returns {boolean} `true` for a value import; `import type` does not count.
 */
function importsStatically(text, name) {
  const quoted = `['"]${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"]`;
  const statement = new RegExp(
    `^\\s*(?:import(?!\\s+type\\b)[^;]*?\\bfrom\\s*${quoted}|import\\s*${quoted}|export(?!\\s+type\\b)[^;]*?\\bfrom\\s*${quoted})`,
    'm',
  );
  return statement.test(text);
}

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
  const relative = path.relative(SRC, file).split(path.sep).join('/');
  const isTest = /(^|\/)__tests__\//.test(relative) || /\.test\.tsx?$/.test(relative);
  const peers = isTest
    ? []
    : LAZY_PEERS.filter(
        (peer) => !peer.allow.includes(relative) && importsStatically(text, peer.name),
      ).map(
        (peer) =>
          `${path.relative(ROOT, file)} imports the optional peer ${peer.name} at the top level; ` +
          'load it with a guarded require instead',
      );
  return [
    ...RULES.filter((rule) => rule.pattern.test(text)).map(
      (rule) => `${path.relative(ROOT, file)} ${rule.reason}`,
    ),
    ...peers,
  ];
});
if (violations.length) {
  console.error(`SDK boundary violations:\n${violations.join('\n')}`);
  process.exit(1);
}
console.log('SDK boundary check passed.');
