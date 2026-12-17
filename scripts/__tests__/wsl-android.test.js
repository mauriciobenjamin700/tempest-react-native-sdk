const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const SCRIPT = path.join(ROOT, 'scripts', 'wsl', 'android-wsl.sh');

describe('WSL Android emulator bridge', () => {
  test('the bridge script is valid bash and executable', () => {
    expect(() => execFileSync('bash', ['-n', SCRIPT])).not.toThrow();
    expect(fs.statSync(SCRIPT).mode & 0o111).not.toBe(0);
  });

  test('without a command it prints the usage', () => {
    const out = execFileSync('bash', [SCRIPT], { encoding: 'utf8' });
    for (const command of ['install', 'list', 'up', 'status', 'down']) {
      expect(out).toContain(`android-wsl ${command}`);
    }
  });

  test('the npm script, the README and the guide point at the same script', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    expect(pkg.scripts['wsl:android']).toBe('bash scripts/wsl/android-wsl.sh');
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
    expect(readme).toContain('docs/wsl-android-emulator.md');
    expect(fs.existsSync(path.join(ROOT, 'docs', 'wsl-android-emulator.md'))).toBe(true);
  });
});
