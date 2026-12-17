import { fireEvent, render, screen } from '@testing-library/react-native';

import { OverlayPopoversDemo } from '../components/demos/OverlayPopoversDemo';
import { OverlayStatusDemo } from '../components/demos/OverlayStatusDemo';

jest.mock('expo-network', () => ({
  useNetworkState: () => ({ isConnected: false, isInternetReachable: false }),
}));

describe('Overlay demos', () => {
  test('OverlayPopoversDemo reports the action picked in the DropdownMenu', async () => {
    await render(<OverlayPopoversDemo />);
    expect(screen.getByText('Última ação: nenhuma')).toBeTruthy();
    await fireEvent.press(screen.getByText('Ações'));
    await fireEvent.press(screen.getByRole('menuitem', { name: 'Compartilhar' }));
    expect(screen.getByText('Última ação: compartilhar')).toBeTruthy();
  });

  test('OverlayStatusDemo opens the gallery and shows the offline bar', async () => {
    await render(<OverlayStatusDemo />);
    expect(screen.getByText(/Você está offline/)).toBeTruthy();
    await fireEvent.press(screen.getByText('Abrir galeria'));
    expect(screen.getByText('1 / 3')).toBeTruthy();
  });
});
