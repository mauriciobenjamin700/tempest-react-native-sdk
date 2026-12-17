const fs = require('fs');
const os = require('os');
const path = require('path');

const { checkManifest, packageName, subpathPackages } = require('../package-lib.cjs');

const ROOT = path.join(__dirname, '..', '..');

/**
 * Writes a throwaway package with the given files under `src/`.
 *
 * @param {Record<string, string>} files Paths relative to `src/` → contents.
 * @returns {string} Package directory.
 */
function fixture(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pkg-lib-'));
  for (const [file, contents] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, 'src', file)), { recursive: true });
    fs.writeFileSync(path.join(dir, 'src', file), contents);
  }
  return dir;
}

describe('package-lib', () => {
  it('reduces specifiers to package names', () => {
    expect(packageName('@expo/ui/swift-ui')).toBe('@expo/ui');
    expect(packageName('expo-audio')).toBe('expo-audio');
  });

  it('follows relative imports and platform variants', () => {
    const dir = fixture({
      'sdk/index.ts': "export { a } from '../a';\n",
      'sdk/media.ts': "export { b } from '../b';\n",
      'a.ts': "import { x } from 'react-native';\nexport const a = x;\n",
      'b.ts': "export { c } from './c';\n",
      'c.tsx': "import 'expo-video';\nexport const c = 1;\n",
      'c.web.tsx': "import 'react-dom';\nexport const c = 1;\n",
    });
    expect(subpathPackages(dir)).toEqual({ '.': ['react-native'], './media': ['expo-video', 'react-dom'] });
  });

  it('reports undeclared, wrongly optional and wrongly required peers', () => {
    const graph = { '.': ['react'], './media': ['expo-video'], './ui': ['expo-image'] };
    const manifest = {
      exports: { '.': {}, './media': {}, './ui': {}, './gone': {}, './jest-preset': './jest-preset.js', './package.json': './package.json' },
      peerDependencies: { react: '*', 'expo-image': '*', 'expo-camera': '*' },
      peerDependenciesMeta: { 'expo-image': { optional: true } },
    };
    expect(checkManifest(graph, manifest, ['.', './ui'])).toEqual([
      'exports ./gone has no src/sdk entry',
      './media reaches expo-video, which is not a peer dependency',
      'expo-image is reached by . or ./ui but marked optional',
      'expo-camera is required but only optional subpaths reach it',
    ]);
  });

  it('matches the real package.json', () => {
    const packageDir = path.join(ROOT, 'packages', 'tempest-react-native-sdk');
    const manifest = JSON.parse(fs.readFileSync(path.join(packageDir, 'package.json'), 'utf8'));
    expect(checkManifest(subpathPackages(packageDir), manifest, ['.', './ui'])).toEqual([]);
  });
});
