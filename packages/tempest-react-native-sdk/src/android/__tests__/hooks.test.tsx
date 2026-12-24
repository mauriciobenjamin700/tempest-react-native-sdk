import { render, renderHook } from '@testing-library/react-native';
import { useLayoutEffect } from 'react';
import { BackHandler, Platform, ToastAndroid } from 'react-native';

import { createTheme } from '../../styles/theme';

import { materialColorsToThemeOverrides } from '../hooks/materialYouTheme';
import { useAndroidBackHandler, useAndroidDoubleBackToExit } from '../hooks/useAndroidBackHandler';
import { useMaterialYouColors, useMaterialYouThemeOverrides } from '../hooks/useMaterialYouColors';
import { palette } from '../__mocks__/jetpackCompose';
import { withLocale } from '../../shared/components/ui/__testUtils__/i18n';

jest.mock('@expo/ui/jetpack-compose', () => jest.requireActual('../__mocks__/jetpackCompose'));
jest.setTimeout(20_000);

const originalOS = Platform.OS;
const globals = globalThis as unknown as { __DEV__: boolean };

function setOS(os: string): void {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

let backListeners: (() => boolean | null | undefined)[] = [];
type BackEvent = Parameters<Parameters<typeof BackHandler.addEventListener>[1]>[0];
const remove = jest.fn();

beforeEach(() => {
  setOS('android');
  backListeners = [];
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, listener) => {
    backListeners.push(() => listener({} as BackEvent));
    return { remove };
  });
});
afterEach(() => {
  setOS(originalOS);
  globals.__DEV__ = true;
  jest.restoreAllMocks();
});

describe('Material You', () => {
  test('maps Material 3 roles onto Tempest tokens and keeps success/warning', () => {
    const { colors } = materialColorsToThemeOverrides(palette as never);
    expect(colors).toMatchObject({
      accent: palette.primary,
      accentTint: palette.primaryContainer,
      text: palette.onSurface,
      danger: palette.error,
      border: palette.outlineVariant,
    });
    expect(colors).not.toHaveProperty('success');
    expect(colors).not.toHaveProperty('warning');
  });

  test('no primary or danger token keeps the Tempest color under Material You', () => {
    const { colors } = createTheme('light', materialColorsToThemeOverrides(palette as never));
    expect(colors).toMatchObject({
      primary: palette.primary,
      primaryHover: palette.primary,
      primaryActive: palette.primary,
      primarySoft: palette.primaryContainer,
      primarySoftHover: palette.primaryContainer,
      primaryOnSoft: palette.onPrimaryContainer,
      focusRingColor: palette.primary,
      selectedIndicator: palette.primary,
      surface3: palette.surfaceContainerHighest,
      borderStrong: palette.outline,
      dangerFg: palette.onErrorContainer,
      dangerBorder: palette.error,
      dangerSolid: palette.error,
      dangerOnSolid: palette.onError,
      dangerHover: palette.error,
    });
  });

  test('useMaterialYouColors returns the palette for the requested scheme', async () => {
    const { result } = await renderHook(() => useMaterialYouColors({ colorScheme: 'dark' }));
    expect(result.current.isDynamic).toBe(true);
    expect(result.current.colors?.background).toBe('#141218FF');
  });

  test('a seeded palette is not reported as wallpaper colors', async () => {
    const { result } = await renderHook(() => useMaterialYouColors({ seedColor: '#0061A4' }));
    expect(result.current.isDynamic).toBe(false);
    expect(result.current.colors).not.toBeNull();
  });

  test('useMaterialYouThemeOverrides builds light and dark overrides', async () => {
    const { result } = await renderHook(() => useMaterialYouThemeOverrides());
    expect(result.current?.light.colors?.background).toBe(palette.background);
    expect(result.current?.dark.colors?.background).toBe('#141218FF');
  });

  test('falls back to inert values off Android in production', async () => {
    setOS('web');
    globals.__DEV__ = false;
    const colors = await renderHook(() => useMaterialYouColors());
    const overrides = await renderHook(() => useMaterialYouThemeOverrides());
    expect(colors.result.current).toEqual({ colors: null, isDynamic: false });
    expect(overrides.result.current).toBeUndefined();
  });

  test('useMaterialYouThemeOverrides returns no overrides off Android, even in development', async () => {
    setOS('ios');
    const overrides = await renderHook(() => useMaterialYouThemeOverrides());
    expect(overrides.result.current).toBeUndefined();
  });

  test('useMaterialYouColors returns the fallback off Android, even in development', async () => {
    setOS('ios');
    const colors = await renderHook(() => useMaterialYouColors({ colorScheme: 'dark' }));
    expect(colors.result.current).toEqual({ colors: null, isDynamic: false });
  });
});

describe('useAndroidBackHandler', () => {
  test('consumes the press only when the latest handler returns true', async () => {
    const { rerender, unmount } = await renderHook(
      ({ consume }: { consume: boolean }) => useAndroidBackHandler(() => consume),
      { initialProps: { consume: false } }
    );
    expect(backListeners[0]()).toBe(false);
    await rerender({ consume: true });
    expect(backListeners).toHaveLength(1);
    expect(backListeners[0]()).toBe(true);
    await unmount();
    expect(remove).toHaveBeenCalled();
  });

  test('a press right after a commit already sees the new handler', async () => {
    const seen: boolean[] = [];
    function Subscriber({ consume }: { consume: boolean }) {
      useAndroidBackHandler(() => consume);
      return null;
    }
    function PressOnCommit({ consume }: { consume: boolean }) {
      useLayoutEffect(() => {
        seen.push(backListeners[0]?.() === true);
      }, [consume]);
      return null;
    }
    function Screen({ consume }: { consume: boolean }) {
      return (
        <>
          <Subscriber consume={consume} />
          <PressOnCommit consume={consume} />
        </>
      );
    }
    const { rerender } = await render(<Screen consume={false} />);
    seen.length = 0;
    await rerender(<Screen consume />);
    expect(seen).toEqual([true]);
  });

  test('does not subscribe when disabled', async () => {
    await renderHook(() => useAndroidBackHandler(() => true, { enabled: false }));
    expect(backListeners).toHaveLength(0);
  });

  test('does nothing on iOS in production', async () => {
    setOS('ios');
    globals.__DEV__ = false;
    await renderHook(() => useAndroidBackHandler(() => true));
    expect(backListeners).toHaveLength(0);
  });
});

describe('useAndroidDoubleBackToExit', () => {
  test('first press shows a toast, second press within the window exits', async () => {
    const toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => undefined);
    const exitApp = jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => undefined);
    await renderHook(() => useAndroidDoubleBackToExit({ message: 'Toque de novo' }));

    expect(backListeners[0]()).toBe(true);
    expect(toast).toHaveBeenCalledWith('Toque de novo', ToastAndroid.SHORT);
    expect(exitApp).not.toHaveBeenCalled();

    expect(backListeners[0]()).toBe(true);
    expect(exitApp).toHaveBeenCalledTimes(1);
  });

  test('a press after the window only shows the toast again', async () => {
    const toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => undefined);
    const exitApp = jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => undefined);
    const now = jest.spyOn(Date, 'now').mockReturnValue(10_000);
    await renderHook(() => useAndroidDoubleBackToExit({ timeoutMs: 500 }));

    backListeners[0]();
    now.mockReturnValue(11_000);
    backListeners[0]();
    expect(toast).toHaveBeenCalledTimes(2);
    expect(exitApp).not.toHaveBeenCalled();
  });

  test('the default exit hint is in Portuguese', async () => {
    const toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => undefined);
    await renderHook(() => useAndroidDoubleBackToExit());
    backListeners[0]();
    expect(toast).toHaveBeenCalledWith('Toque em voltar de novo para sair', ToastAndroid.SHORT);
  });

  test('the exit hint follows the provider, the catalog and the locale option', async () => {
    const toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => undefined);
    await renderHook(() => useAndroidDoubleBackToExit(), { wrapper: ({ children }) => withLocale('en', children) });
    backListeners[0]();
    expect(toast).toHaveBeenLastCalledWith('Press back again to exit', ToastAndroid.SHORT);
    backListeners.length = 0;
    await renderHook(() => useAndroidDoubleBackToExit(), {
      wrapper: ({ children }) => withLocale('es', children, { es: { 'tempest.androidBack.exitHint': 'Pulsa atrás otra vez' } }),
    });
    backListeners[0]();
    expect(toast).toHaveBeenLastCalledWith('Pulsa atrás otra vez', ToastAndroid.SHORT);
    backListeners.length = 0;
    await renderHook(() => useAndroidDoubleBackToExit({ locale: 'en' }), { wrapper: ({ children }) => withLocale('pt-BR', children) });
    backListeners[0]();
    expect(toast).toHaveBeenLastCalledWith('Press back again to exit', ToastAndroid.SHORT);
  });
});
