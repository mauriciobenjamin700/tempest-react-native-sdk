import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { ThemeScope } from '../ThemeScope';
import { TempestProvider } from '../TempestProvider';
import { useThemeMode } from '../../../shared/hooks/useTheme';
import { darkTheme } from '../../../styles/theme';
import { createMemoryStorage } from '../../../storage/memoryStorage';

jest.mock('react-native-gesture-handler', () => ({
  GestureHandlerRootView: jest.requireActual<typeof import('react-native')>('react-native').View,
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: unknown }) => children,
}));

function Probe({ name }: { name: string }) {
  const { mode, theme, toggleMode } = useThemeMode();
  return (
    <Pressable accessibilityRole="button" onPress={toggleMode}>
      <Text>{`${name}:${mode}:${theme.colors.accent}`}</Text>
    </Pressable>
  );
}

const OVERRIDES = {
  light: { colors: { accent: '#111111' } },
  dark: { colors: { accent: '#EEEEEE' } },
};

describe('ThemeScope', () => {
  test('forces the mode on a subtree with the app overrides of that mode', async () => {
    const { findByText, getByText } = await render(
      <TempestProvider
        storage={createMemoryStorage()}
        initialThemePreference="light"
        themeOverrides={OVERRIDES}>
        <Probe name="app" />
        <ThemeScope mode="dark">
          <Probe name="scope" />
        </ThemeScope>
      </TempestProvider>
    );
    expect(await findByText('app:light:#111111')).toBeTruthy();
    expect(getByText('scope:dark:#EEEEEE')).toBeTruthy();
  });

  test('keeps the forced mode while the app toggles, and the setters still drive the app', async () => {
    const { findByText, getByText } = await render(
      <TempestProvider
        storage={createMemoryStorage()}
        initialThemePreference="light"
        themeOverrides={OVERRIDES}>
        <Probe name="app" />
        <ThemeScope mode="light">
          <Probe name="scope" />
        </ThemeScope>
      </TempestProvider>
    );
    await findByText('app:light:#111111');
    await fireEvent.press(getByText('scope:light:#111111'));
    await waitFor(() => expect(getByText('app:dark:#EEEEEE')).toBeTruthy());
    expect(getByText('scope:light:#111111')).toBeTruthy();
  });

  test('falls back to the base theme without a TempestProvider', async () => {
    const { getByText } = await render(
      <ThemeScope mode="dark">
        <Probe name="scope" />
      </ThemeScope>
    );
    expect(getByText(`scope:dark:${darkTheme.colors.accent}`)).toBeTruthy();
  });
});
