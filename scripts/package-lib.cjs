/**
 * Pure-ish helpers behind `scripts/check-package.mjs`: walk the import graph
 * of each subpath entry (`packages/tempest-react-native-sdk/src/sdk/*.ts`)
 * and list the external packages it reaches.
 *
 * Metro bundles every module an imported entry reaches (no tree shaking by
 * default), so a package reached from an entry must be installed by any app
 * that imports that entry. The check uses this to keep `peerDependencies`
 * honest: everything reached is declared, and only what the root or `/ui`
 * reach is required; the rest stays optional per subpath. CommonJS so jest
 * and the ESM CLI can both load it.
 */

const fs = require('node:fs');
const path = require('node:path');

const EXTENSIONS = [
  '',
  '.ts',
  '.tsx',
  '.native.ts',
  '.native.tsx',
  '.ios.ts',
  '.ios.tsx',
  '.android.ts',
  '.android.tsx',
  '.web.ts',
  '.web.tsx',
  '.json',
];

const SPECIFIER =
  /(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]|import\s+['"]([^'"]+)['"]|require\(\s*['"]([^'"]+)['"]\s*\)|import\(\s*['"]([^'"]+)['"]\s*\)/g;

const NODE_ONLY = new Set(['fs', 'path', 'test-renderer']);

/**
 * Lists every file a relative specifier can resolve to, platform variants
 * included, since Metro picks one per platform and all of them ship.
 *
 * @param {string} base Absolute path without extension.
 * @returns {string[]} Existing files.
 */
function resolveAll(base) {
  const found = [];
  for (const ext of EXTENSIONS) {
    const file = base + ext;
    if (fs.existsSync(file) && fs.statSync(file).isFile()) found.push(file);
  }
  if (fs.existsSync(base) && fs.statSync(base).isDirectory()) {
    for (const ext of EXTENSIONS.slice(1)) {
      const file = path.join(base, `index${ext}`);
      if (fs.existsSync(file)) found.push(file);
    }
  }
  return found;
}

/**
 * Reduces a bare specifier to its package name (`@scope/pkg/x` → `@scope/pkg`).
 *
 * @param {string} specifier Bare module specifier.
 * @returns {string} Package name.
 */
function packageName(specifier) {
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

/**
 * Collects the external packages reachable from one entry file.
 *
 * @param {string} entry Absolute path of the entry.
 * @returns {Set<string>} Package names, Node-only modules excluded.
 */
function externalPackages(entry) {
  const seen = new Set();
  const packages = new Set();
  const stack = [entry];
  while (stack.length) {
    const file = stack.pop();
    if (seen.has(file) || file.endsWith('.json')) continue;
    seen.add(file);
    const code = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
    for (const match of code.matchAll(SPECIFIER)) {
      const specifier = match[1] || match[2] || match[3] || match[4];
      if (specifier.startsWith('.')) stack.push(...resolveAll(path.resolve(path.dirname(file), specifier)));
      else if (!NODE_ONLY.has(packageName(specifier))) packages.add(packageName(specifier));
    }
  }
  return packages;
}

/**
 * Maps each subpath (`.` for the root) to the packages its entry reaches.
 *
 * @param {string} packageDir Absolute path of the SDK package.
 * @returns {Record<string, string[]>} Sorted package lists by subpath.
 */
function subpathPackages(packageDir) {
  const sdkDir = path.join(packageDir, 'src', 'sdk');
  const result = {};
  for (const file of fs.readdirSync(sdkDir).filter((name) => name.endsWith('.ts')).sort()) {
    const subpath = file === 'index.ts' ? '.' : `./${file.replace(/\.ts$/, '')}`;
    result[subpath] = [...externalPackages(path.join(sdkDir, file))].sort();
  }
  return result;
}

/**
 * Compares the computed graph with `package.json`.
 *
 * @param {Record<string, string[]>} graph Output of {@link subpathPackages}.
 * Only condition-object exports are code entries; plain-string exports
 * (`./package.json`, `./jest-preset`) are files and are skipped.
 *
 * A few optional peers are reached by the root or `/ui` only through a lazy
 * `require` inside `try` and stay optional: `react-dom` (web only),
 * `expo-navigation-bar`/`expo-system-ui` (system bars) and `expo-network`
 * (the query client's `refetchOnReconnect`, off by default, and
 * `OfflineIndicator`, which reads as online without it).
 *
 * @param {{ exports: Record<string, unknown>, peerDependencies?: Record<string, string>, peerDependenciesMeta?: Record<string, { optional?: boolean }> }} manifest SDK `package.json`.
 * @param {string[]} requiredFrom Subpaths whose packages must be required peers.
 * @returns {string[]} One message per problem.
 */
function checkManifest(graph, manifest, requiredFrom) {
  const problems = [];
  const peers = manifest.peerDependencies || {};
  const meta = manifest.peerDependenciesMeta || {};
  const exported = Object.entries(manifest.exports)
    .filter(([, target]) => typeof target === 'object')
    .map(([key]) => key);
  for (const subpath of Object.keys(graph)) {
    if (!exported.includes(subpath)) problems.push(`entry ${subpath} is missing from package.json exports`);
  }
  for (const subpath of exported) {
    if (!(subpath in graph)) problems.push(`exports ${subpath} has no src/sdk entry`);
  }
  const required = new Set(requiredFrom.flatMap((subpath) => graph[subpath] || []));
  for (const [subpath, packages] of Object.entries(graph)) {
    for (const name of packages) {
      if (!(name in peers)) problems.push(`${subpath} reaches ${name}, which is not a peer dependency`);
    }
  }
  const optionalAllowedInRoot = new Set(['react-dom', 'expo-navigation-bar', 'expo-system-ui', 'expo-network']);
  for (const name of Object.keys(peers)) {
    const optional = Boolean(meta[name] && meta[name].optional);
    if (required.has(name) && optional && !optionalAllowedInRoot.has(name)) {
      problems.push(`${name} is reached by ${requiredFrom.join(' or ')} but marked optional`);
    }
    if (!required.has(name) && !optional) problems.push(`${name} is required but only optional subpaths reach it`);
  }
  return problems;
}

module.exports = { checkManifest, externalPackages, packageName, subpathPackages };
