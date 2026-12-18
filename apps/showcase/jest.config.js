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
   * The SDK's manual mocks of native packages (`expo-audio`) live in
   * `packages/tempest-react-native-sdk/__mocks__`; Jest only applies a
   * node_modules mock found under one of its roots.
   */
  roots: ['<rootDir>/src', '<rootDir>/../../packages/tempest-react-native-sdk/__mocks__'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^tempest-react-native-sdk$': '<rootDir>/../../packages/tempest-react-native-sdk/src/sdk/index.ts',
    '^tempest-react-native-sdk/(.*)$': '<rootDir>/../../packages/tempest-react-native-sdk/src/sdk/$1.ts',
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
