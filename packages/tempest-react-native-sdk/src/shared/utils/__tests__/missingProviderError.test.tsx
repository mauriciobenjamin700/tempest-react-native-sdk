import { render, renderHook } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Platform } from 'react-native';

import * as Android from '../../../sdk/android';
import * as Core from '../../../sdk';
import * as Data from '../../../sdk/data';
import * as FeatureFlags from '../../../sdk/feature-flags';
import * as Hooks from '../../../sdk/hooks';
import * as I18n from '../../../sdk/i18n';
import * as Query from '../../../sdk/query';
import * as Ui from '../../../sdk/ui';
import { MissingProviderError } from '../missingProviderError';

jest.mock('@expo/ui/jetpack-compose', () => ({}));

const originalOS = Platform.OS;

afterEach(() => {
  Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
});

/**
 * Runs `act` with React's error log silenced and returns what it threw.
 *
 * @param act - Renders the hook or component.
 * @returns The thrown value.
 */
async function thrownBy(act: () => Promise<unknown>): Promise<unknown> {
  const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  try {
    await act();
  } catch (caught) {
    return caught;
  } finally {
    error.mockRestore();
  }
  return undefined;
}

type HookCase = [hook: string, provider: string, message: string, use: () => unknown];

const hookCases: HookCase[] = [
  ['useModals', 'ModalsProvider', 'useModals must be used within a <ModalsProvider>', () => Ui.useModals()],
  ['useI18n', 'I18nProvider', 'useI18n must be used inside an <I18nProvider>', () => I18n.useI18n()],
  [
    'useDataProvider',
    'TempestDataProvider',
    'useDataProvider must be used within a <TempestDataProvider>',
    () => Data.useDataProvider(),
  ],
  [
    'useUserPreferences',
    'UserPreferencesProvider',
    'useUserPreferences must be used within a UserPreferencesProvider',
    () => Core.useUserPreferences(),
  ],
  [
    'useFeatureFlag',
    'FeatureFlagsProvider',
    'useFeatureFlag requires <FeatureFlagsProvider>',
    () => FeatureFlags.useFeatureFlag('beta'),
  ],
  [
    'useQueryClient',
    'QueryProvider',
    'No QueryClient set: wrap the tree in <QueryProvider>.',
    () => Query.useQueryClient(),
  ],
];

describe('MissingProviderError', () => {
  it.each(hookCases)('%s throws it outside %s, keeping its message', async (hook, provider, message, use) => {
    const thrown = await thrownBy(() => renderHook(use));
    expect(thrown).toBeInstanceOf(MissingProviderError);
    expect(thrown).toBeInstanceOf(Error);
    expect(thrown).toMatchObject({ name: 'MissingProviderError', hook, provider, message });
  });

  it('useMaterialSnackbar throws it outside MaterialSnackbarProvider on Android', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    const thrown = await thrownBy(() => renderHook(() => Android.useMaterialSnackbar()));
    expect(thrown).toBeInstanceOf(MissingProviderError);
    expect(thrown).toMatchObject({
      hook: 'useMaterialSnackbar',
      provider: 'MaterialSnackbarProvider',
      message: 'useMaterialSnackbar must be used inside a MaterialSnackbarProvider.',
    });
  });

  it('ToggleGroupItem throws it outside a ToggleGroup', async () => {
    const item: ReactElement = <Ui.ToggleGroupItem value="a">A</Ui.ToggleGroupItem>;
    const thrown = await thrownBy(() => render(item));
    expect(thrown).toBeInstanceOf(MissingProviderError);
    expect(thrown).toMatchObject({
      hook: 'ToggleGroupItem',
      provider: 'ToggleGroup',
      message: 'ToggleGroupItem must be used within a ToggleGroup',
    });
  });

  it('defaults the message to "<hook> must be used inside a <Provider>"', () => {
    expect(new MissingProviderError('useX', 'XProvider').message).toBe('useX must be used inside a <XProvider>');
  });

  it('is exported by every subpath whose hooks throw it', () => {
    for (const entry of [Core, Android, Data, FeatureFlags, Hooks, I18n, Query, Ui]) {
      expect((entry as { MissingProviderError?: unknown }).MissingProviderError).toBe(MissingProviderError);
    }
  });
});
