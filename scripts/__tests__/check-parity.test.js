const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const SCRIPTS = path.resolve(__dirname, '..');
let tmp;
let repo;
let webSdk;

function run(mode, sdkDir) {
  const env = { ...process.env };
  delete env.TEMPEST_REACT_SDK_DIR;
  if (sdkDir !== undefined) env.TEMPEST_REACT_SDK_DIR = sdkDir;
  return spawnSync(process.execPath, [path.join(repo, 'scripts', 'check-parity.mjs'), mode], {
    env,
    encoding: 'utf8',
  });
}

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'parity-'));
  repo = path.join(tmp, 'native');
  webSdk = path.join(tmp, 'web-sdk');
  for (const dir of ['scripts', 'docs', 'packages/tempest-react-native-sdk/src/sdk']) fs.mkdirSync(path.join(repo, dir), { recursive: true });
  for (const file of ['check-parity.mjs', 'parity-lib.cjs']) {
    fs.copyFileSync(path.join(SCRIPTS, file), path.join(repo, 'scripts', file));
  }
  fs.writeFileSync(path.join(repo, 'scripts', 'parity-status.json'), '{}');
  fs.writeFileSync(path.join(repo, 'packages/tempest-react-native-sdk/src/sdk/index.ts'), "export { Button } from './button';\n");
  fs.mkdirSync(path.join(webSdk, 'src/components/Button'), { recursive: true });
});

afterEach(() => {
  fs.rmSync(tmp, { recursive: true, force: true });
});

describe('check-parity CLI', () => {
  it.each([undefined, ''])('skips when the default web SDK is absent (env: %p)', (sdkDir) => {
    const result = run('--check', sdkDir);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Skipping.');
  });

  it('fails when TEMPEST_REACT_SDK_DIR does not exist', () => {
    const result = run('--check', path.join(tmp, 'typo'));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('not found at');
  });

  it('fails when TEMPEST_REACT_SDK_DIR is not the web SDK', () => {
    const result = run('--check', repo);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('not found at');
  });

  it('fails when docs/parity.md is missing or out of date and passes after --write', () => {
    const missing = run('--check', webSdk);
    expect(missing.status).toBe(1);
    expect(missing.stderr).toContain('out of date');

    expect(run('--write', webSdk).status).toBe(0);
    const fresh = run('--check', webSdk);
    expect(fresh.status).toBe(0);
    expect(fresh.stdout).toContain('Parity check passed.');

    fs.appendFileSync(path.join(repo, 'docs/parity.md'), 'manual edit\n');
    const stale = run('--check', webSdk);
    expect(stale.status).toBe(1);
    expect(stale.stderr).toContain('out of date');
  });

  it('fails when a web item has no status', () => {
    fs.mkdirSync(path.join(webSdk, 'src/components/Chat'));
    const result = run('--check', webSdk);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('components/Chat');
  });
});
