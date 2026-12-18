import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { AccessibilityInfo, Pressable, Text } from 'react-native';

import { AppProviders } from '../AppProviders';
import { useToast } from '../../../shared/components/ui/Toast/context';
import { createMemoryStorage } from '../../../storage/memoryStorage';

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
    <Pressable role="button" onPress={() => toast.success('Salvo na raiz')}>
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
});
