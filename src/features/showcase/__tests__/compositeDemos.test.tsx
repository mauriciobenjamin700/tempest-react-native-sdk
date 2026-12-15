import { act, fireEvent, render } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { TempestProvider } from '@/core/providers/TempestProvider';
import { createMemoryStorage } from '@/storage';

import { AIChatDemo } from '../components/demos/AIChatDemo';
import { AuthFlowDemo } from '../components/demos/AuthFlowDemo';
import { ChatDemo } from '../components/demos/ChatDemo';
import { ErrorBoundaryDemo } from '../components/demos/ErrorBoundaryDemo';

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(() => Promise.resolve(true)) }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    SafeAreaProvider: ({ children }: { children: ReactNode }) => children,
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

function renderDemo(ui: ReactNode) {
  return render(
    <TempestProvider storage={createMemoryStorage()} initialThemePreference="light">
      {ui}
    </TempestProvider>
  );
}

describe('composite showcase demos', () => {
  test('chat demo sends a message into the thread', async () => {
    const { getByPlaceholderText, getByText } = await renderDemo(<ChatDemo />);
    await fireEvent.changeText(getByPlaceholderText('Escreva uma mensagem'), 'Novo recado');
    await act(async () => {
      fireEvent.press(getByText('Enviar'));
    });
    expect(getByText('Novo recado')).toBeTruthy();
  });

  test('ai chat demo streams an answer from a suggestion', async () => {
    jest.useFakeTimers();
    const { getByText, findByText } = await renderDemo(<AIChatDemo />);
    await act(async () => {
      fireEvent.press(getByText('Quais pedidos atrasaram?'));
    });
    await act(async () => {
      await jest.advanceTimersByTimeAsync(5000);
    });
    expect(await findByText(/Resposta simulada/)).toBeTruthy();
    jest.useRealTimers();
  });

  test('auth and error boundary demos render', async () => {
    const auth = await renderDemo(<AuthFlowDemo />);
    expect(auth.getByText('Bem-vindo!')).toBeTruthy();
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const boundary = await renderDemo(<ErrorBoundaryDemo />);
    await fireEvent.press(boundary.getByText('Quebrar no render'));
    expect(boundary.getByText('Falha durante o render')).toBeTruthy();
    spy.mockRestore();
  });
});
