const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const globals = require('globals');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['**/dist/**', '**/lib/**', 'site/**', '**/.expo/**', '**/node_modules/**'],
  },
  {
    settings: {
      'import/resolver': {
        typescript: {
          project: ['apps/showcase/tsconfig.json', 'packages/tempest-react-native-sdk/tsconfig.json'],
        },
      },
    },
  },
  {
    files: ['scripts/**/*.{js,cjs,mjs}', '**/jest.config.js'],
    languageOptions: {
      globals: { ...globals.node, ...globals.jest },
    },
  },
]);
