import { fireEvent, render } from '@testing-library/react-native';

import { LogOverlayDemo } from '../components/demos/LogOverlayDemo';

const mockSetStringAsync = jest.fn<Promise<boolean>, [string]>(() => Promise.resolve(true));

jest.mock('expo-clipboard', () => ({
  setStringAsync: (value: string) => mockSetStringAsync(value),
}));

beforeEach(() => {
  mockSetStringAsync.mockClear();
});

test('emits logs across levels, updates live counts, opens the viewer and copies', async () => {
  const screen = await render(<LogOverlayDemo />);

  expect(screen.getByText('Registros: 0')).toBeTruthy();
  expect(screen.getByText('Erros: 0')).toBeTruthy();
  expect(screen.getByText('LOG 0')).toBeTruthy();

  await fireEvent.press(screen.getByText('Emitir debug'));
  await fireEvent.press(screen.getByText('Emitir error'));

  expect(screen.getByText('Registros: 2')).toBeTruthy();
  expect(screen.getByText('Erros: 1')).toBeTruthy();
  expect(screen.getByText('LOG 2')).toBeTruthy();

  await fireEvent.press(screen.getByTestId('log-overlay-button'));
  expect(screen.getByText('[showcase:http] GET /items')).toBeTruthy();
  expect(screen.getByText('[showcase:sync] Falha no upload')).toBeTruthy();

  await fireEvent.press(screen.getByText('Copy'));
  expect(mockSetStringAsync).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Copiadas 2 linha(s).')).toBeTruthy();

  await fireEvent.press(screen.getByText('Close'));
  await fireEvent.press(screen.getByText('Limpar buffer'));
  expect(screen.getByText('Registros: 0')).toBeTruthy();
  expect(screen.getByText('Erros: 0')).toBeTruthy();
});
