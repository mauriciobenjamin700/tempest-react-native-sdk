import { act, fireEvent } from '@testing-library/react-native';
import { Pressable, Text, View } from 'react-native';

import { useTheme, useThemeMode } from '../../../shared/hooks/useTheme';

import { createMockHandlers } from '../createMockHandlers';
import { renderWithTempestProviders } from '../renderWithTempestProviders';

jest.mock('react-native-gesture-handler', () => ({
  GestureHandlerRootView: jest.requireActual<typeof import('react-native')>('react-native').View,
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: unknown }) => children,
}));

function Probe() {
  const theme = useTheme();
  const { toggleMode } = useThemeMode();
  return (
    <Pressable accessibilityRole="button" onPress={toggleMode}>
      <Text>{`mode:${theme.mode}`}</Text>
    </Pressable>
  );
}

describe('testing helpers', () => {
  test('createMockHandlers fills defaults', () => {
    expect(createMockHandlers([{ method: 'GET', path: '/me' }])).toEqual([
      {
        method: 'GET',
        path: '/me',
        status: 200,
        body: null,
        headers: { 'Content-Type': 'application/json' },
        delayMs: 0,
      },
    ]);
    expect(createMockHandlers([{ method: 'POST', path: '/x', status: 201, body: { id: 1 } }])[0]).toMatchObject({
      status: 201,
      body: { id: 1 },
    });
  });

  test('renderWithTempestProviders mounts the theme with overrides and an inner wrapper', async () => {
    const { findByText, getByTestId, getByRole } = await renderWithTempestProviders(<Probe />, {
      providers: { initialThemePreference: 'dark' },
      wrapper: ({ children }) => <View testID="inner">{children}</View>,
    });
    expect(await findByText('mode:dark')).toBeTruthy();
    expect(getByTestId('inner')).toBeTruthy();
    await act(async () => {
      fireEvent.press(getByRole('button'));
    });
    expect(await findByText('mode:light')).toBeTruthy();
  });
});
