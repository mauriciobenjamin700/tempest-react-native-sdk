#!/usr/bin/env node
/**
 * Builds `packages/tempest-react-native-sdk` into `lib/`:
 *
 * - `lib/module`: ES modules, picked by the `import` condition (Metro).
 * - `lib/commonjs`: CommonJS, picked by the `require` condition (Jest in a
 *   consumer app, which does not transform `node_modules` it does not know).
 * - `lib/typescript`: declarations for the `types` condition.
 *
 * Plain `tsc` instead of a bundler or `react-native-builder-bob`: the source
 * is already TypeScript with relative imports and platform files
 * (`index.web.tsx`, `index.ios.tsx`), which tsc emits one to one so Metro
 * keeps resolving the platform variants in the consumer. JSON and CSS files
 * the code loads (`require('./data/x.json')`, `import './global.css'`) are
 * copied next to the emitted JavaScript.
 *
 * Run from the package directory (`npm run build -w tempest-react-native-sdk`).
 */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';

const PKG = process.cwd();
const SRC = path.join(PKG, 'src');
const LIB = path.join(PKG, 'lib');
const TSC = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'node_modules', '.bin', 'tsc');
const ASSET = /\.(json|css)$/;
const SKIP_DIR = new Set(['__tests__', '__mocks__']);

/**
 * Runs tsc on `tsconfig.build.json` with extra compiler flags.
 *
 * @param {string[]} flags Command-line compiler options.
 */
function tsc(flags) {
  execFileSync(TSC, ['-p', path.join(PKG, 'tsconfig.build.json'), ...flags], { stdio: 'inherit' });
}

/**
 * Copies every JSON/CSS file under `src/` (tests and mocks excluded) into
 * `outDir`, keeping the relative layout.
 *
 * @param {string} dir Directory being walked, absolute.
 * @param {string} outDir Output root, absolute.
 */
function copyAssets(dir, outDir) {
  for (const entry of readdirSync(dir)) {
    const from = path.join(dir, entry);
    if (statSync(from).isDirectory()) {
      if (!SKIP_DIR.has(entry)) copyAssets(from, outDir);
    } else if (ASSET.test(entry)) {
      const to = path.join(outDir, path.relative(SRC, from));
      mkdirSync(path.dirname(to), { recursive: true });
      cpSync(from, to);
    }
  }
}

rmSync(LIB, { recursive: true, force: true });
tsc(['--outDir', path.join(LIB, 'module'), '--module', 'esnext', '--moduleResolution', 'bundler']);
tsc(['--outDir', path.join(LIB, 'commonjs'), '--module', 'commonjs', '--moduleResolution', 'bundler']);
tsc(['--outDir', path.join(LIB, 'typescript'), '--declaration', '--emitDeclarationOnly', '--sourceMap', 'false']);
for (const out of ['module', 'commonjs']) copyAssets(SRC, path.join(LIB, out));
console.log('built', path.relative(process.cwd(), LIB));
