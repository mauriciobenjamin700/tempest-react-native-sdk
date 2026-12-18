/**
 * Jest preset for apps that use tempest-react-native-sdk: `jest-expo` plus
 * what the SDK's icon set needs under Jest.
 *
 * `@solar-icons/react-native` publishes its glyph modules as ES modules under
 * the `import` export condition only, so Jest (which resolves with `require`)
 * can neither find nor parse them. This preset maps each glyph subpath to its
 * `.mjs` file, transforms `.mjs` with the same Babel transformer jest-expo
 * uses, and lets Babel through `@solar-icons` in `node_modules`.
 *
 * Use it in place of `jest-expo`:
 *
 *     // jest.config.js
 *     module.exports = { preset: 'tempest-react-native-sdk' };
 */
const jestExpoPreset = require('jest-expo/jest-preset');

const SOLAR_STYLES = 'bold|bold-duotone|broken|line-duotone|linear|outline';

module.exports = {
  ...jestExpoPreset,
  moduleNameMapper: {
    ...jestExpoPreset.moduleNameMapper,
    [`^@solar-icons/react-native/(${SOLAR_STYLES})/(.+)$`]:
      '<rootDir>/node_modules/@solar-icons/react-native/dist/icons/$1/$2.mjs',
  },
  transform: {
    ...jestExpoPreset.transform,
    '\\.mjs$': jestExpoPreset.transform['\\.[jt]sx?$'],
  },
  transformIgnorePatterns: jestExpoPreset.transformIgnorePatterns.map((pattern) =>
    pattern.startsWith('/node_modules/(?!(') ? pattern.replace(/\)\)$/, '|@solar-icons))') : pattern,
  ),
};
