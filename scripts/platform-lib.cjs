/**
 * Pure helpers behind `scripts/check-platform.mjs`.
 *
 * The platform contract (ROADMAP.md) keeps platform-only code under
 * `src/ios` and `src/android` of `packages/tempest-react-native-sdk`,
 * reachable from the outside only through the `src/sdk/ios.ts` /
 * `src/sdk/android.ts` entries, and keeps every other subpath entry
 * (`src/sdk/index.ts`, `src/sdk/ui.ts`, ...) free of both. Paths are relative
 * to the package directory. Kept free of filesystem access so jest can
 * exercise specifier extraction and the rules directly. CommonJS (`.cjs`) so
 * both jest (CJS) and the ESM CLI can load it.
 */

const path = require('node:path');

const PLATFORMS = ['ios', 'android'];

const ROOT_ENTRY = 'src/sdk/index.ts';

const SUBPATH_ENTRY = /^src\/sdk\/[^/]+\.ts$/;

const SOURCE_EXTENSIONS = /\.(?:[cm]?js|jsx|tsx?)$/;

const SPECIFIER_PATTERN =
  /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*|\bjest\s*\.\s*\w+\s*\(\s*)['"]([^'"\n]+)['"]/g;

/**
 * Lists every module specifier a source file refers to: static and dynamic
 * imports, re-exports, `require` calls and `jest.mock`-style calls.
 *
 * Regex-based on purpose, like `parity-lib.cjs`: a false positive inside a
 * string literal is far cheaper than a TypeScript parser dependency.
 *
 * @param {string} source File contents.
 * @returns {string[]} Specifiers in order of appearance.
 */
function extractSpecifiers(source) {
  return [...source.matchAll(SPECIFIER_PATTERN)].map((match) => match[1]);
}

/**
 * Resolves a specifier to a repo-relative POSIX path without extension.
 *
 * @param {string} file Repo-relative POSIX path of the importing file.
 * @param {string} specifier The imported module.
 * @returns {string | null} `src/...` target, or `null` for packages.
 */
function resolveSpecifier(file, specifier) {
  let target;
  if (specifier.startsWith('@/')) {
    target = `src/${specifier.slice(2)}`;
  } else if (specifier.startsWith('.')) {
    target = path.posix.join(path.posix.dirname(file), specifier);
  } else {
    return null;
  }
  return target.replace(SOURCE_EXTENSIONS, '').replace(/\/index$/, '');
}

/**
 * Tells whether `target` is `dir` itself or something inside it.
 *
 * @param {string} target Repo-relative path.
 * @param {string} dir Repo-relative directory.
 * @returns {boolean} `true` when inside.
 */
function isWithin(target, dir) {
  return target === dir || target.startsWith(`${dir}/`);
}

/**
 * Tells whether a file is a jest test (inside `__tests__/` or named
 * `*.test.*`).
 *
 * @param {string} file Repo-relative POSIX path.
 * @returns {boolean} `true` for test files.
 */
function isTestFile(file) {
  return /(?:^|\/)__tests__\//.test(file) || /\.test\.[cm]?[jt]sx?$/.test(file);
}

/**
 * Checks one file against the platform contract.
 *
 * Rules: only `src/<platform>/**` and `src/sdk/<platform>.ts` may import
 * `src/<platform>`; no other subpath entry imports a platform entry, and no
 * package code but tests imports one (apps reach it by package name). Test files
 * may also import the test doubles under `src/<platform>/__mocks__`, which are
 * jest fixtures and never part of a bundle.
 *
 * @param {string} file Repo-relative POSIX path.
 * @param {string} source File contents.
 * @returns {string[]} One message per violation.
 */
function checkFile(file, source) {
  const violations = [];
  for (const specifier of extractSpecifiers(source)) {
    const target = resolveSpecifier(file, specifier);
    if (!target) continue;
    for (const platform of PLATFORMS) {
      const platformDir = `src/${platform}`;
      const entry = `src/sdk/${platform}`;
      const allowed =
        isWithin(file, platformDir) ||
        file === `${entry}.ts` ||
        (isTestFile(file) && isWithin(target, `${platformDir}/__mocks__`));
      if (isWithin(target, platformDir) && !allowed) {
        violations.push(
          `${file} imports '${specifier}': only ${platformDir}/ and ${entry}.ts may import ${platformDir}`,
        );
      }
      if (target === entry && SUBPATH_ENTRY.test(file)) {
        violations.push(`${file} imports '${specifier}': a subpath entry must not import ${entry}.ts`);
      } else if (target === entry && !isTestFile(file)) {
        violations.push(`${file} imports '${specifier}': only tests may import ${entry}.ts inside the package`);
      }
    }
  }
  return violations;
}

module.exports = {
  PLATFORMS,
  ROOT_ENTRY,
  SOURCE_EXTENSIONS,
  checkFile,
  isTestFile,
  extractSpecifiers,
  resolveSpecifier,
};
