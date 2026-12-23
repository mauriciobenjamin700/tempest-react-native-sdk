import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text } from 'react-native';

import { AppProviders } from '../AppProviders';
import { useToast } from '../../../shared/components/ui/Toast/context';
import { createMemoryStorage } from '../../../storage/memoryStorage';
import { lightTheme } from '../../../styles/theme';

jest.mock('react-native-gesture-handler', () => ({
  GestureHandlerRootView: jest.requireActual<typeof import('react-native')>('react-native').View,
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);

function ToastProbe() {
  const toast = useToast();
  return (
    <Pressable role="button" onPress={() => toast.success('Salvo na raiz', { id: 'root' })}>
      <Text>avisar</Text>
    </Pressable>
  );
}

describe('AppProviders', () => {
  it('mounts the toast stack at the app root so any screen can call useToast', async () => {
    await render(
      <AppProviders storage={createMemoryStorage()} theme={{ defaultTheme: 'light' }}>
        <ToastProbe />
      </AppProviders>
    );
    await act(async () => undefined);
    await fireEvent.press(screen.getByRole('button', { name: 'avisar' }));
    expect(screen.getByText('Salvo na raiz')).toBeOnTheScreen();
  });

  it('keeps the toast accent border by default', async () => {
    await render(
      <AppProviders storage={createMemoryStorage()} theme={{ defaultTheme: 'light' }}>
        <ToastProbe />
      </AppProviders>
    );
    await act(async () => undefined);
    await fireEvent.press(screen.getByRole('button', { name: 'avisar' }));
    expect(StyleSheet.flatten(screen.getByTestId('toast-root').props.style)).toMatchObject({
      borderLeftWidth: 4,
      borderLeftColor: lightTheme.colors.successSolid,
    });
  });

  it('forwards toast options so the accent border can be hidden app-wide', async () => {
    await render(
      <AppProviders
        storage={createMemoryStorage()}
        theme={{ defaultTheme: 'light' }}
        toast={{ showAccentBorder: false }}>
        <ToastProbe />
      </AppProviders>
    );
    await act(async () => undefined);
    await fireEvent.press(screen.getByRole('button', { name: 'avisar' }));
    expect(StyleSheet.flatten(screen.getByTestId('toast-root').props.style)).toMatchObject({
      borderLeftWidth: 1,
      borderLeftColor: lightTheme.colors.border,
    });
  });
});
