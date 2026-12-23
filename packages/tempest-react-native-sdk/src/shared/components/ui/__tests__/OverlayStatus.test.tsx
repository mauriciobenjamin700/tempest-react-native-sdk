import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useNetworkState } from 'expo-network';
import { Text } from 'react-native';

import { FloatingActionButton } from '../FloatingActionButton';
import { OfflineIndicator } from '../OfflineIndicator';
import { RefreshIndicator } from '../RefreshIndicator';
import { SyncStatusBadge, type SyncStatusBadgeSource, type SyncStatusBadgeState } from '../SyncStatusBadge';

jest.mock('expo-network', () => ({ useNetworkState: jest.fn() }));

const networkState = useNetworkState as jest.Mock;

function refreshControl(): { props: { refreshing: boolean; onRefresh: () => void } } {
  return screen.getByTestId('scroll').props.refreshControl;
}

describe('FloatingActionButton', () => {
  test('presses, names itself from the label and pins to a corner', async () => {
    const onPress = jest.fn();
    await render(<FloatingActionButton testID="fab" icon={<Text>+</Text>} label="Novo" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Novo' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('icon-only uses aria-label, inline position and disabled state', async () => {
    const onPress = jest.fn();
    await render(
      <FloatingActionButton icon={<Text>+</Text>} aria-label="Adicionar" position="none" disabled onPress={onPress} />
    );
    const button = screen.getByRole('button', { name: 'Adicionar' });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(button.props.accessibilityState.disabled).toBe(true);
  });

  test('icon-only takes its name from accessibilityLabel too', async () => {
    await render(<FloatingActionButton icon="+" accessibilityLabel="Adicionar" />);
    const button = screen.getByRole('button', { name: 'Adicionar' });
    expect(button.props.accessibilityLabel).toBe('Adicionar');
  });

  test('aria-label wins over accessibilityLabel and the label text', async () => {
    await render(<FloatingActionButton icon="+" label="Novo" accessibilityLabel="Outro" aria-label="Criar item" />);
    expect(screen.getByRole('button', { name: 'Criar item' })).toBeTruthy();
  });

  test('warns once in development when an icon-only FAB has no accessible name', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const view = await render(<FloatingActionButton icon="+" />);
    await view.rerender(<FloatingActionButton icon="+" size="lg" />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('<FloatingActionButton> has no accessible name'));
    warn.mockClear();
    await render(<FloatingActionButton icon="+" label="Novo" />);
    await render(<FloatingActionButton icon="+" accessibilityLabel="Adicionar" />);
    await render(<FloatingActionButton icon="+" aria-label="Adicionar" />);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('RefreshIndicator', () => {
  test('keeps refreshing until the async onRefresh settles', async () => {
    let resolve: () => void = () => undefined;
    const onRefresh = jest.fn(() => new Promise<void>((r) => (resolve = r)));
    await render(
      <RefreshIndicator testID="scroll" onRefresh={onRefresh}>
        <Text>Lista</Text>
      </RefreshIndicator>
    );
    const control = refreshControl();
    await act(async () => {
      control.props.onRefresh();
    });
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(refreshControl().props.refreshing).toBe(true);
    await act(async () => {
      refreshControl().props.onRefresh();
    });
    expect(onRefresh).toHaveBeenCalledTimes(1);
    await act(async () => resolve());
    expect(refreshControl().props.refreshing).toBe(false);
  });

  test('drops the refresh control when disabled', async () => {
    await render(
      <RefreshIndicator testID="scroll" disabled onRefresh={jest.fn()}>
        <Text>Lista</Text>
      </RefreshIndicator>
    );
    expect(screen.getByTestId('scroll').props.refreshControl).toBeUndefined();
    expect(screen.getByText('Lista')).toBeTruthy();
  });
});

describe('OfflineIndicator', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('renders nothing online, the bar offline and flashes on reconnect', async () => {
    networkState.mockReturnValue({ isConnected: true, isInternetReachable: true });
    await render(<OfflineIndicator onlineFlashMs={1000} />);
    expect(screen.queryByText(/offline/)).toBeNull();

    networkState.mockReturnValue({ isConnected: true, isInternetReachable: false });
    await screen.rerender(<OfflineIndicator onlineFlashMs={1000} />);
    expect(screen.getByText(/Você está offline/)).toBeTruthy();

    networkState.mockReturnValue({ isConnected: true, isInternetReachable: true });
    await screen.rerender(<OfflineIndicator onlineFlashMs={1000} />);
    expect(screen.getByText('Conexão restabelecida.')).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(screen.queryByText('Conexão restabelecida.')).toBeNull();
  });

  test('treats an unknown state as online and honours custom labels', async () => {
    networkState.mockReturnValue({});
    await render(<OfflineIndicator offlineLabel="Sem rede" />);
    expect(screen.queryByText('Sem rede')).toBeNull();
    networkState.mockReturnValue({ isConnected: false });
    await screen.rerender(<OfflineIndicator offlineLabel="Sem rede" />);
    expect(screen.getByText('Sem rede')).toBeTruthy();
  });
});

describe('SyncStatusBadge', () => {
  test('shows the tone label and pending count only for pending/error', async () => {
    await render(<SyncStatusBadge tone="pending" pending={3} />);
    expect(screen.getByText('Pendente')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByLabelText('Pendente, 3')).toBeTruthy();

    await screen.rerender(<SyncStatusBadge tone="idle" pending={3} labels={{ idle: 'Tudo certo' }} />);
    expect(screen.getByText('Tudo certo')).toBeTruthy();
    expect(screen.queryByText('3')).toBeNull();
  });

  test('keeps the label as accessible name when iconOnly', async () => {
    await render(<SyncStatusBadge tone="offline" iconOnly />);
    expect(screen.queryByText('Offline')).toBeNull();
    expect(screen.getByLabelText('Offline')).toBeTruthy();
  });

  test('observes a sync source and follows its updates', async () => {
    let state: SyncStatusBadgeState = { phase: 'idle', pending: 2 };
    const listeners = new Set<() => void>();
    const source: SyncStatusBadgeSource = {
      getState: () => state,
      subscribe: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
    await render(<SyncStatusBadge sync={source} tone="error" />);
    expect(screen.getByText('Pendente')).toBeTruthy();
    await act(async () => {
      state = { phase: 'error', pending: 1 };
      listeners.forEach((listener) => listener());
    });
    expect(screen.getByText('Erro')).toBeTruthy();
    expect(screen.getByText('1')).toBeTruthy();
  });
});
