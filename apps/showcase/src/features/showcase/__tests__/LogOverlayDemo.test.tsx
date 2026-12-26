import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { LogOverlayDemo } from '../components/demos/LogOverlayDemo';
import { LONG_SPACED_LOG, LONG_UNBROKEN_LOG } from '../components/demos/LogOverlayDemo/sampleLogs';

const mockSetStringAsync = jest.fn<Promise<boolean>, [string]>(() => Promise.resolve(true));

jest.mock('expo-clipboard', () => ({
  setStringAsync: (value: string) => mockSetStringAsync(value),
}));

beforeEach(() => {
  mockSetStringAsync.mockClear();
});

test('emits logs across levels, updates live counts, opens the viewer and copies in PT-BR', async () => {
  const screen = await render(<LogOverlayDemo />);

  expect(screen.getByText('Registros: 0')).toBeTruthy();
  expect(screen.getByText('Erros: 0')).toBeTruthy();
  expect(screen.getByText('LOG 0')).toBeTruthy();

  await fireEvent.press(screen.getByText('Emitir debug'));
  await fireEvent.press(screen.getByText('Emitir error'));
  await fireEvent.press(screen.getByText('Emitir longo'));

  expect(screen.getByText('Registros: 4')).toBeTruthy();
  expect(screen.getByText('Erros: 1')).toBeTruthy();
  expect(screen.getByText('LOG 4')).toBeTruthy();

  await fireEvent.press(screen.getByTestId('log-overlay-button'));
  expect(screen.getByText('[showcase:http] GET /items')).toBeTruthy();
  expect(screen.getByText('[showcase:sync] Falha no upload')).toBeTruthy();
  expect(screen.getByText(`[showcase:http] ${LONG_SPACED_LOG}`)).toBeTruthy();
  expect(screen.getByText(`[showcase:sync] ${LONG_UNBROKEN_LOG}`)).toBeTruthy();

  await fireEvent.press(screen.getByText('Copiar'));
  expect(mockSetStringAsync).toHaveBeenCalledTimes(1);
  await waitFor(() => {
    expect(screen.getByText('Copiado')).toBeTruthy();
    expect(screen.getByText('Copiadas 4 linha(s).')).toBeTruthy();
  });

  await fireEvent.press(screen.getByText('Fechar'));
  await fireEvent.press(screen.getByText('Limpar buffer'));
  expect(screen.getByText('Registros: 0')).toBeTruthy();
  expect(screen.getByText('Erros: 0')).toBeTruthy();
});
