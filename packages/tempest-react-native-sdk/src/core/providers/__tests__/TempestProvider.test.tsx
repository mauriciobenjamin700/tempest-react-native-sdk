import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { TempestProvider } from '../TempestProvider';
import { useThemeMode } from '../../../shared/hooks/useTheme';
import { createMemoryStorage } from '../../../storage/memoryStorage';
import { type StorageAdapter } from '../../../storage/types';
import { useUserPreferences } from '../../../store/preferences';

jest.mock('react-native-gesture-handler', () => ({
  GestureHandlerRootView: jest.requireActual<typeof import('react-native')>(
    'react-native'
  ).View,
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: unknown }) => children,
}));

function ThemeProbe() {
  const { mode, toggleMode, setMode, setPreference } = useThemeMode();
  const { isHydrated } = useUserPreferences();

  return (
    <>
      <Text>{isHydrated ? `mode:${mode}` : 'loading'}</Text>
      <Pressable accessibilityRole="button" onPress={toggleMode}>
        <Text>toggle</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => setMode('dark')}>
        <Text>set-mode</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => setPreference('dark')}>
        <Text>set-preference</Text>
      </Pressable>
    </>
  );
}

describe('TempestProvider theme setters', () => {
  test('handle storage failures without unhandled rejections and roll back the mode', async () => {
    const failure = new Error('disk full');
    const backing = createMemoryStorage();
    const failingStorage: StorageAdapter = {
      getItem: backing.getItem,
      setItem: jest.fn(async () => {
        throw failure;
      }),
      removeItem: backing.removeItem,
      clear: backing.clear,
    };
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    const { getByText } = await render(
      <TempestProvider storage={failingStorage} initialThemePreference="light">
        <ThemeProbe />
      </TempestProvider>
    );

    await waitFor(() => {
      expect(getByText('mode:light')).toBeTruthy();
    });

    for (const label of ['toggle', 'set-mode', 'set-preference']) {
      await act(async () => {
        await fireEvent.press(getByText(label));
      });
    }

    await waitFor(() => {
      expect(warnSpy).toHaveBeenCalledTimes(3);
    });
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('theme preference'),
      failure
    );
    expect(getByText('mode:light')).toBeTruthy();

    warnSpy.mockRestore();
  });
});
