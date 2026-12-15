import { readFileSync } from 'fs';
import { join } from 'path';

import * as android from '../android';

jest.mock('@expo/ui/jetpack-compose', () => jest.requireActual('../../android/__mocks__/jetpackCompose'));

describe('tempest-react-native-sdk/android public API', () => {
  test('exposes the Android-only components, hooks and helpers', () => {
    expect(typeof android.assertAndroidPlatform).toBe('function');
    expect(typeof android.materialColorsToThemeOverrides).toBe('function');
    expect(typeof android.MaterialChipGroup).toBe('function');
    expect(typeof android.MaterialDatePicker).toBe('function');
    expect(typeof android.MaterialFloatingActionButton).toBe('function');
    expect(typeof android.MaterialSnackbarProvider).toBe('function');
    expect(typeof android.showAndroidToast).toBe('function');
    expect(typeof android.useAndroidBackHandler).toBe('function');
    expect(typeof android.useAndroidDoubleBackToExit).toBe('function');
    expect(typeof android.useMaterialSnackbar).toBe('function');
    expect(typeof android.useMaterialYouColors).toBe('function');
    expect(typeof android.useMaterialYouThemeOverrides).toBe('function');
  });

  test('the root entry never imports the Android-only entry', () => {
    const source = readFileSync(join(__dirname, '..', 'index.ts'), 'utf8');
    expect(source).not.toMatch(/@\/android|\.\/android/);
  });
});
