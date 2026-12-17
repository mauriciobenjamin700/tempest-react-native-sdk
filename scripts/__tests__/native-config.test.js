const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const APP = path.join(ROOT, 'apps', 'showcase');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const readApp = (file) => fs.readFileSync(path.join(APP, file), 'utf8');

const PNG_SIGNATURE = '89504e470d0a1a0a';

describe('native build config', () => {
  test('the splash image is a PNG, since prebuild rejects SVG', () => {
    const { plugins } = JSON.parse(readApp('app.json')).expo;
    const [, splash] = plugins.find((plugin) => plugin[0] === 'expo-splash-screen');
    const header = fs.readFileSync(path.join(APP, splash.image)).subarray(0, 8);
    expect(header.toString('hex')).toBe(PNG_SIGNATURE);
  });

  test('every EAS profile used in the scripts and the README exists', () => {
    const profiles = Object.keys(JSON.parse(readApp('eas.json')).build);
    const sources = readApp('package.json') + read('README.md');
    const used = [...sources.matchAll(/--profile ([\w-]+)/g)].map((match) => match[1]);
    expect(used).toContain('simulator');
    expect(used.filter((profile) => !profiles.includes(profile))).toEqual([]);
  });
});
