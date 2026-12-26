const jestExpoPreset = require('jest-expo/jest-preset');

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  /**
   * Half of the cores instead of Jest's cores-1 default. Each suite pays a cold
   * first render (lazy `react-native` getters such as `Modal`, the reconciler
   * warming up) inside its first test. With cores-1 workers, three or four
   * concurrent `jest` runs oversubscribe the CPU several times over and those
   * first tests blow the 5s test timeout (#48). On a 24-core machine `50%`
   * costs under a second on a lone run and halves the wall time of four
   * concurrent runs, with no failures.
   */
  maxWorkers: '50%',
  /**
   * 15s instead of Jest's 5s. `maxWorkers` caps this run, not the rest of the
   * machine: other sessions, Metro and builds still push the load average past
   * the core count, and the cold first test of a suite (FloatingMenus) went
   * over 5s under a load of 42 on 24 cores while passing alone. A real hang
   * still fails, three times later.
   */
  testTimeout: 15000,
  moduleNameMapper: {
    '^@solar-icons/react-native/(bold|bold-duotone|broken|line-duotone|linear|outline)/(.+)$':
      '<rootDir>/../../node_modules/@solar-icons/react-native/dist/icons/$1/$2.mjs',
  },
  transform: {
    ...jestExpoPreset.transform,
    '\\.mjs$': jestExpoPreset.transform['\\.[jt]sx?$'],
    '\\.css$': require.resolve('jest-expo/src/preset/assetFileTransformer.js'),
  },
  transformIgnorePatterns: [
    '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@sentry/react-native|native-base|standard-navigation|@solar-icons))',
    '/node_modules/react-native-reanimated/plugin/',
    '/node_modules/@react-native/babel-preset/',
  ],
};
