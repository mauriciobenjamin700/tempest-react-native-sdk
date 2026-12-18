const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPT = path.join(ROOT, 'scripts', 'gen-subpath-reference.mjs');

function run(repo, mode) {
  return spawnSync(process.execPath, [path.join(repo, 'scripts', 'gen-subpath-reference.mjs'), mode], {
    encoding: 'utf8',
  });
}

describe('gen-subpath-reference', () => {
  it('keeps the committed reference pages up to date with src/sdk', () => {
    const result = run(ROOT, '--check');
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
  });

  it('npm run docs:reference regenerates the pages', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    expect(pkg.scripts['docs:reference']).toBe('node scripts/gen-subpath-reference.mjs --write');
  });

  describe('on a fixture package', () => {
    let tmp;
    let repo;

    beforeEach(() => {
      tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'subpath-ref-'));
      repo = path.join(tmp, 'repo');
      const pkgDir = path.join(repo, 'packages', 'tempest-react-native-sdk');
      fs.mkdirSync(path.join(repo, 'scripts'), { recursive: true });
      fs.mkdirSync(path.join(pkgDir, 'src', 'sdk'), { recursive: true });
      fs.mkdirSync(path.join(pkgDir, 'src', 'feature'), { recursive: true });
      fs.copyFileSync(SCRIPT, path.join(repo, 'scripts', 'gen-subpath-reference.mjs'));
      fs.writeFileSync(
        path.join(pkgDir, 'package.json'),
        JSON.stringify({
          peerDependencies: { react: '*', 'expo-camera': '*', 'expo-haptics': '*' },
          peerDependenciesMeta: { 'expo-camera': { optional: true }, 'expo-haptics': { optional: true } },
        })
      );
      fs.writeFileSync(path.join(pkgDir, 'src', 'sdk', 'index.ts'), "export { useThing, type Thing } from '../feature';\n");
      fs.writeFileSync(
        path.join(pkgDir, 'src', 'sdk', 'camera.ts'),
        "export { Camera, MAX_ZOOM, zoomTo, type CameraProps } from '../feature/camera';\n"
      );
      fs.writeFileSync(path.join(pkgDir, 'src', 'feature', 'index.ts'), "import { useState } from 'react';\nexport function useThing() { return useState(0); }\nexport type Thing = number;\n");
      fs.writeFileSync(
        path.join(pkgDir, 'src', 'feature', 'camera.tsx'),
        "import type { Haptics } from 'expo-haptics';\nimport { CameraView } from 'expo-camera/next';\n/** Uses `require('expo-secure-store')` in docs only. */\nexport const MAX_ZOOM = 1;\nexport function zoomTo() {}\nexport function Camera() { return CameraView; }\nexport type CameraProps = { haptics?: Haptics };\n"
      );
    });

    afterEach(() => {
      fs.rmSync(tmp, { recursive: true, force: true });
    });

    it('groups exports and lists only runtime optional peers', () => {
      expect(run(repo, '--write').status).toBe(0);
      const page = fs.readFileSync(path.join(repo, 'docs', 'reference', 'subpaths.en.md'), 'utf8');
      expect(page).toContain('## `tempest-react-native-sdk/camera`');
      expect(page).toContain('**Components and classes** (1): `Camera`');
      expect(page).toContain('**Constants** (1): `MAX_ZOOM`');
      expect(page).toContain('**Functions** (1): `zoomTo`');
      expect(page).toContain('**Hooks** (1): `useThing`');
      expect(page).toContain('**Optional peers needed:** `expo-camera`');
      expect(page).not.toContain('expo-haptics');
      expect(page).not.toContain('expo-secure-store');

      const peers = fs.readFileSync(path.join(repo, 'docs', '_generated', 'peers.md'), 'utf8');
      expect(peers).toContain('| `tempest-react-native-sdk/camera` | `expo-camera` |');
      expect(peers).not.toContain('| `tempest-react-native-sdk` |');
    });

    it('fails --check when a page is missing or stale and passes after --write', () => {
      const missing = run(repo, '--check');
      expect(missing.status).toBe(1);
      expect(missing.stderr).toContain('out of date');

      expect(run(repo, '--write').status).toBe(0);
      expect(run(repo, '--check').status).toBe(0);

      fs.appendFileSync(path.join(repo, 'docs', 'reference', 'subpaths.md'), 'manual edit\n');
      const stale = run(repo, '--check');
      expect(stale.status).toBe(1);
      expect(stale.stderr).toContain('docs/reference/subpaths.md is out of date');
    });
  });
});
