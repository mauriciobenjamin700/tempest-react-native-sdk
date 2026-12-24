/// <reference types="node" />

import { readdirSync, readFileSync } from 'fs';
import { join, relative } from 'path';

import { render } from '@testing-library/react-native';
import { Platform, Text } from 'react-native';

jest.setTimeout(20_000);

const ANDROID_ROOT = join(__dirname, '..');
const COMPOSE_VALUE_IMPORT = /^import\s+(?!type\b)[^;]*from '@expo\/ui\/jetpack-compose';/m;
const originalOS = Platform.OS;
const globals = globalThis as unknown as { __DEV__: boolean };

type AnyModule = Record<string, unknown>;

function setOS(os: string): void {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry): string[] => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name.startsWith('__') ? [] : sourceFiles(path);
    }
    return /\.tsx?$/.test(entry.name) && !/\.web\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

const composeModules = sourceFiles(ANDROID_ROOT)
  .filter((file) => COMPOSE_VALUE_IMPORT.test(readFileSync(file, 'utf8')))
  .map((file) => `../${relative(ANDROID_ROOT, file).replace(/\.tsx?$/, '')}`);

function webVariantOf(modulePath: string): string {
  return `${modulePath}.web`;
}

function loadAsWeb<T>(load: () => T): T {
  let loaded: T | undefined;
  jest.isolateModules(() => {
    jest.doMock('@expo/ui/jetpack-compose', () => {
      throw new Error("Cannot find native module 'ExpoUI'");
    });
    for (const modulePath of composeModules) {
      jest.doMock(modulePath, () => jest.requireActual(webVariantOf(modulePath)));
    }
    loaded = load();
  });
  return loaded as T;
}

function loadAsNative(modulePath: string): AnyModule {
  let loaded: AnyModule = {};
  jest.isolateModules(() => {
    jest.doMock('@expo/ui/jetpack-compose', () => jest.requireActual('../__mocks__/jetpackCompose'));
    loaded = jest.requireActual<AnyModule>(modulePath);
  });
  return loaded;
}

beforeEach(() => setOS('web'));
afterEach(() => {
  setOS(originalOS);
  globals.__DEV__ = true;
  jest.restoreAllMocks();
});

describe('web build of tempest-react-native-sdk/android', () => {
  test('finds the modules that load Jetpack Compose at runtime', () => {
    expect(composeModules.sort()).toEqual([
      '../components/MaterialChipGroup/index',
      '../components/MaterialDatePicker/index',
      '../components/MaterialSnackbar/index',
      '../hooks/useMaterialYouColors',
    ]);
  });

  test.each(composeModules)('%s has a web variant with the same runtime exports', (modulePath) => {
    const web = loadAsWeb(() => jest.requireActual<AnyModule>(webVariantOf(modulePath)));
    expect(Object.keys(web).sort()).toEqual(Object.keys(loadAsNative(modulePath)).sort());
  });

  test('the entry loads without the ExpoUI native module', () => {
    const { entry, sdk } = loadAsWeb(() => ({
      entry: jest.requireActual<AnyModule>('../index'),
      sdk: jest.requireActual<AnyModule>('../../sdk/android'),
    }));
    expect(Object.keys(entry).sort()).toEqual(Object.keys(loadAsNative('../index')).sort());
    expect(Object.keys(sdk).length).toBe(Object.keys(entry).length);
  });

  test('Material You hooks return their fallbacks on web in development', async () => {
    const android = loadAsWeb(() => jest.requireActual<typeof import('../index')>('../index'));
    function Probe() {
      const { colors, isDynamic } = android.useMaterialYouColors();
      return <Text>{`${String(colors)}|${String(isDynamic)}|${String(android.useMaterialYouThemeOverrides())}`}</Text>;
    }
    const { getByText } = await render(<Probe />);
    expect(getByText('null|false|undefined')).toBeTruthy();
  });

  test('components throw the Android-only error in development', async () => {
    const { MaterialDatePicker } = loadAsWeb(() => jest.requireActual<typeof import('../index')>('../index'));
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(render(<MaterialDatePicker value="" onChange={jest.fn()} />)).rejects.toThrow(
      'MaterialDatePicker is Android-only'
    );
  });

  test('components render null and hooks stay inert in production', async () => {
    globals.__DEV__ = false;
    const android = loadAsWeb(() => jest.requireActual<typeof import('../index')>('../index'));
    function Probe() {
      const { colors, isDynamic } = android.useMaterialYouColors();
      const overrides = android.useMaterialYouThemeOverrides();
      return <Text>{`${String(colors)}|${String(isDynamic)}|${String(overrides)}`}</Text>;
    }
    const { getByText, queryByText } = await render(
      <android.MaterialSnackbarProvider>
        <Probe />
        <android.MaterialChipGroup options={[{ value: 'a', label: 'Água' }]} />
        <android.MaterialDatePicker label="Data" value="" onChange={jest.fn()} />
      </android.MaterialSnackbarProvider>
    );
    expect(getByText('null|false|undefined')).toBeTruthy();
    expect(queryByText('Água')).toBeNull();
    expect(queryByText('Data')).toBeNull();
  });
});
