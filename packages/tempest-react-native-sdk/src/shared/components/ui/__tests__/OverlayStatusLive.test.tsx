import { act, render, screen } from '@testing-library/react-native';
import { useNetworkState } from 'expo-network';
import { AccessibilityInfo, Platform, StyleSheet } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { OfflineIndicator } from '../OfflineIndicator';
import { SyncStatusBadge, type SyncStatusBadgeState } from '../SyncStatusBadge';

jest.mock('expo-network', () => ({ useNetworkState: jest.fn() }));

const networkState = useNetworkState as jest.Mock;
const originalOS = Platform.OS;

afterEach(() => {
  Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  jest.restoreAllMocks();
});

describe('OfflineIndicator live region, announcements and safe area', () => {
  test('renders empty aria-live="polite" region online and places the bar inside it offline with user props', async () => {
    networkState.mockReturnValue({ isConnected: true, isInternetReachable: true });
    const view = await render(<OfflineIndicator testID="offline-bar" style={{ opacity: 0.9 }} />);

    const region = view.root!;
    expect(region.props.role).toBe('status');
    expect(region.props['aria-live']).toBe('polite');
    expect(region.props.pointerEvents).toBe('box-none');
    expect(StyleSheet.flatten(region.props.style).zIndex).toBe(1000);
    expect(region.children).toHaveLength(0);
    expect(screen.queryByTestId('offline-bar')).toBeNull();

    networkState.mockReturnValue({ isConnected: false, isInternetReachable: false });
    await screen.rerender(<OfflineIndicator testID="offline-bar" style={{ opacity: 0.9 }} />);

    const bar = screen.getByTestId('offline-bar');
    expect(bar.parent).toBe(view.root);
    expect(bar.props.role).toBeUndefined();
    expect(bar.props['aria-live']).toBeUndefined();
    expect(StyleSheet.flatten(bar.props.style).opacity).toBe(0.9);
    await view.unmount();
  });

  test('announces connectivity changes on iOS only, and not on initial online render', async () => {
    const announceSpy = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(jest.fn());
    announceSpy.mockClear();

    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    networkState.mockReturnValue({ isConnected: true, isInternetReachable: true });
    await render(<OfflineIndicator offlineLabel="Sem conexão" onlineLabel="De volta" />);
    expect(announceSpy).not.toHaveBeenCalled();

    networkState.mockReturnValue({ isConnected: false, isInternetReachable: false });
    await screen.rerender(<OfflineIndicator offlineLabel="Sem conexão" onlineLabel="De volta" />);
    expect(announceSpy).toHaveBeenCalledWith('Sem conexão');

    networkState.mockReturnValue({ isConnected: true, isInternetReachable: true });
    await screen.rerender(<OfflineIndicator offlineLabel="Sem conexão" onlineLabel="De volta" />);
    expect(announceSpy).toHaveBeenCalledWith('De volta');
    expect(announceSpy).toHaveBeenCalledTimes(2);

    announceSpy.mockClear();
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    networkState.mockReturnValue({ isConnected: true, isInternetReachable: true });
    await render(<OfflineIndicator offlineLabel="Sem conexão" onlineLabel="De volta" />);
    networkState.mockReturnValue({ isConnected: false, isInternetReachable: false });
    await screen.rerender(<OfflineIndicator offlineLabel="Sem conexão" onlineLabel="De volta" />);
    expect(announceSpy).not.toHaveBeenCalled();

    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    networkState.mockReturnValue({ isConnected: true, isInternetReachable: true });
    await render(<OfflineIndicator offlineLabel="Sem conexão" onlineLabel="De volta" />);
    networkState.mockReturnValue({ isConnected: false, isInternetReachable: false });
    await screen.rerender(<OfflineIndicator offlineLabel="Sem conexão" onlineLabel="De volta" />);
    expect(announceSpy).not.toHaveBeenCalled();
  });

  test('on iOS announces custom children and stays silent when the online flash is off', async () => {
    const announceSpy = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(jest.fn());
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    networkState.mockReturnValue({ isConnected: false });
    await render(<OfflineIndicator onlineFlashMs={0}>Sem sinal</OfflineIndicator>);
    networkState.mockReturnValue({ isConnected: true });
    await screen.rerender(<OfflineIndicator onlineFlashMs={0}>Sem sinal</OfflineIndicator>);
    expect(announceSpy.mock.calls).toEqual([['Sem sinal']]);
  });

  test('respects top and bottom safe area insets and keeps defaults without insets', async () => {
    networkState.mockReturnValue({ isConnected: false, isInternetReachable: false });

    await render(
      <SafeAreaInsetsContext.Provider value={{ top: 59, right: 0, bottom: 34, left: 0 }}>
        <OfflineIndicator testID="top-bar" position="top" />
      </SafeAreaInsetsContext.Provider>
    );
    expect(StyleSheet.flatten(screen.getByTestId('top-bar').props.style).top).toBeGreaterThanOrEqual(59);

    await render(
      <SafeAreaInsetsContext.Provider value={{ top: 59, right: 0, bottom: 34, left: 0 }}>
        <OfflineIndicator testID="bot-bar" position="bottom" />
      </SafeAreaInsetsContext.Provider>
    );
    expect(StyleSheet.flatten(screen.getByTestId('bot-bar').props.style).bottom).toBeGreaterThanOrEqual(34);

    await render(<OfflineIndicator testID="default-bar" position="top" />);
    const defaultTop = StyleSheet.flatten(screen.getByTestId('default-bar').props.style).top;
    expect(defaultTop).toBeGreaterThan(0);
    expect(defaultTop).toBeLessThan(59);
  });
});

describe('SyncStatusBadge with class engine', () => {
  test('preserves `this` for getState/subscribe and subscribes once across rerenders', async () => {
    class Engine {
      state: SyncStatusBadgeState = { phase: 'pending', pending: 2 };
      listeners = new Set<() => void>();
      subscribeCalls = 0;

      getState(): SyncStatusBadgeState {
        return this.state;
      }

      subscribe(listener: () => void): () => void {
        this.subscribeCalls += 1;
        this.listeners.add(listener);
        return () => {
          this.listeners.delete(listener);
        };
      }

      emit(next: SyncStatusBadgeState): void {
        this.state = next;
        for (const l of this.listeners) l();
      }
    }

    const engine = new Engine();
    const { rerender } = await render(<SyncStatusBadge sync={engine} />);
    expect(screen.getByLabelText('Pendente, 2')).toBeTruthy();
    expect(engine.subscribeCalls).toBe(1);

    await rerender(<SyncStatusBadge sync={engine} showPending />);
    expect(engine.subscribeCalls).toBe(1);

    await act(async () => {
      engine.emit({ phase: 'synced', pending: 0 });
    });
    expect(screen.getByLabelText('Sincronizado')).toBeTruthy();
    expect(engine.subscribeCalls).toBe(1);
  });
});
