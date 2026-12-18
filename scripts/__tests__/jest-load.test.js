const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const TEST_FILE = /\.test\.[cm]?[jt]sx?$/;
const REAL_SLEEP = /setTimeout\(\s*(?:r|resolve)\s*,\s*[1-9]\d*\s*\)/;

/**
 * Lists every test file under `dir`, skipping `node_modules`.
 *
 * @param {string} dir Absolute directory to walk.
 * @returns {string[]} Absolute paths of the test files found.
 */
function testFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : testFiles(full);
    return TEST_FILE.test(entry.name) ? [full] : [];
  });
}

/**
 * Parses a `maxWorkers` percentage such as `'50%'`.
 *
 * @param {unknown} value The configured `maxWorkers`.
 * @returns {number} The percentage, or `NaN` when it is not a percentage string.
 */
function percent(value) {
  return typeof value === 'string' && value.endsWith('%') ? Number(value.slice(0, -1)) : NaN;
}

describe('jest under load', () => {
  test.each(['packages/tempest-react-native-sdk', 'apps/showcase'])(
    'maxWorkers in %s leaves cores for concurrent jest runs instead of the cores-1 default',
    (workspace) => {
      const { maxWorkers } = require(path.join(ROOT, workspace, 'jest.config.js'));
      expect(percent(maxWorkers)).toBeGreaterThan(0);
      expect(percent(maxWorkers)).toBeLessThanOrEqual(50);
    },
  );

  test('no test sleeps on a real timer; time-based waits use fake timers', () => {
    const offenders = ['packages/tempest-react-native-sdk/src', 'apps/showcase/src', 'scripts']
      .flatMap((dir) => testFiles(path.join(ROOT, dir)))
      .filter((file) => REAL_SLEEP.test(fs.readFileSync(file, 'utf8')))
      .map((file) => path.relative(ROOT, file));
    expect(offenders).toEqual([]);
  });
});
