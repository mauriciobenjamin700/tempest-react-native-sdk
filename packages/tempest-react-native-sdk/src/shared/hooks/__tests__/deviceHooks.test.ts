import { act, cleanup, renderHook, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus, Keyboard } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Location from 'expo-location';
import * as Network from 'expo-network';

import { notifyUserActivity, useIdle } from '../useIdle';
import { useClipboard } from '../useClipboard';
import { useDocumentVisibility } from '../useDocumentVisibility';
import { useGeolocation } from '../useGeolocation';
import { useOnline } from '../useOnline';

jest.mock('expo-network', () => ({
  getNetworkStateAsync: jest.fn(),
  addNetworkStateListener: jest.fn(),
}));

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3, High: 4 },
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  watchPositionAsync: jest.fn(),
}));

const network = jest.mocked(Network);
const location = jest.mocked(Location);
const clipboard = jest.mocked(Clipboard);

let appStateListeners: ((state: AppStateStatus) => void)[] = [];
let networkListeners: ((state: Network.NetworkState) => void)[] = [];

const POSITION = {
  coords: {
    latitude: -3.1,
    longitude: -60.0,
    accuracy: 5,
    altitude: null,
    altitudeAccuracy: null,
    heading: null,
    speed: null,
  },
  timestamp: 1234,
} as Location.LocationObject;

beforeEach(() => {
  jest.clearAllMocks();
  appStateListeners = [];
  networkListeners = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    appStateListeners.push(listener as (state: AppStateStatus) => void);
    return { remove: jest.fn() } as never;
  });
  network.getNetworkStateAsync.mockResolvedValue({ isConnected: true, isInternetReachable: true });
  network.addNetworkStateListener.mockImplementation((listener) => {
    networkListeners.push(listener);
    return { remove: jest.fn() } as never;
  });
  location.requestForegroundPermissionsAsync.mockResolvedValue({ granted: true } as never);
  location.getCurrentPositionAsync.mockResolvedValue(POSITION);
  location.getLastKnownPositionAsync.mockResolvedValue(null);
  clipboard.setStringAsync.mockResolvedValue(true);
});

afterEach(async () => {
  await cleanup();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function emitNetwork(state: Network.NetworkState): Promise<void> {
  await act(() => networkListeners.forEach((listener) => listener(state)));
}

async function emitAppState(state: AppStateStatus): Promise<void> {
  await act(() => appStateListeners.forEach((listener) => listener(state)));
}

describe('useOnline', () => {
  it('reflects the network state and follows changes', async () => {
    const { result } = await renderHook(() => useOnline());
    expect(result.current).toBe(true);
    await emitNetwork({ isConnected: false });
    expect(result.current).toBe(false);
    await emitNetwork({ isConnected: true, isInternetReachable: false });
    expect(result.current).toBe(false);
    await emitNetwork({ isConnected: true, isInternetReachable: true });
    expect(result.current).toBe(true);
  });

  it('reads the initial state', async () => {
    network.getNetworkStateAsync.mockResolvedValue({ isConnected: false });
    const { result } = await renderHook(() => useOnline());
    await waitFor(() => expect(result.current).toBe(false));
  });

  it('stays online when the probe succeeds and goes offline when it fails', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null));
    const ok = await renderHook(() => useOnline({ pingUrl: 'https://x.test/health' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(ok.result.current).toBe(true);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'HEAD' });

    fetchMock.mockRejectedValue(new Error('down'));
    const down = await renderHook(() => useOnline({ pingUrl: 'https://x.test/health' }));
    await waitFor(() => expect(down.result.current).toBe(false));
  });

  it('re-probes on the interval, on network changes and when the app returns', async () => {
    jest.useFakeTimers();
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null));
    await renderHook(() => useOnline({ pingUrl: 'https://x.test/health', intervalMs: 1000 }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await emitAppState('active');
    expect(fetchMock).toHaveBeenCalledTimes(3);
    await emitNetwork({ isConnected: true });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('treats a probe that never answers as unreachable', async () => {
    jest.useFakeTimers();
    jest.spyOn(globalThis, 'fetch').mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) =>
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')))
        )
    );
    const { result } = await renderHook(() =>
      useOnline({ pingUrl: 'https://x.test/health', timeoutMs: 500 })
    );
    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    expect(result.current).toBe(false);
  });

  it('probes with the new state when the network comes back', async () => {
    jest.useFakeTimers();
    network.getNetworkStateAsync.mockResolvedValue({ isConnected: false });
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null));
    const { result } = await renderHook(() => useOnline({ pingUrl: 'https://x.test/health' }));
    await act(async () => {
      await Promise.resolve();
    });
    await emitNetwork({ isConnected: false });
    expect(result.current).toBe(false);
    fetchMock.mockClear();
    await emitNetwork({ isConnected: true, isInternetReachable: true });
    await act(async () => {
      await Promise.resolve();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current).toBe(true);
  });

  it('ignores an older probe that settles after a newer one', async () => {
    jest.useFakeTimers();
    const pending: { resolve: (value: Response) => void; reject: (error: Error) => void }[] = [];
    jest.spyOn(globalThis, 'fetch').mockImplementation(
      () => new Promise<Response>((resolve, reject) => pending.push({ resolve, reject }))
    );
    const { result } = await renderHook(() =>
      useOnline({ pingUrl: 'https://x.test/health', timeoutMs: 5000 })
    );
    await emitNetwork({ isConnected: true, isInternetReachable: true });
    expect(pending).toHaveLength(2);
    await act(async () => pending[1].resolve(new Response(null)));
    expect(result.current).toBe(true);
    await act(async () => pending[0].reject(new Error('timeout')));
    expect(result.current).toBe(true);
  });
});

describe('useGeolocation', () => {
  it('does not request anything while disabled', async () => {
    const { result } = await renderHook(() => useGeolocation({ disabled: true }));
    expect(result.current.loading).toBe(false);
    expect(location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('reads the position once by default', async () => {
    const { result } = await renderHook(() => useGeolocation({ enableHighAccuracy: true }));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.coords?.latitude).toBe(-3.1);
    expect(result.current.timestamp).toBe(1234);
    expect(location.getCurrentPositionAsync).toHaveBeenCalledWith({ accuracy: 4 });
  });

  it('uses a cached position within maximumAge', async () => {
    location.getLastKnownPositionAsync.mockResolvedValue({ ...POSITION, timestamp: 99 });
    const { result } = await renderHook(() => useGeolocation({ maximumAge: 60_000 }));
    await waitFor(() => expect(result.current.timestamp).toBe(99));
    expect(location.getLastKnownPositionAsync).toHaveBeenCalledWith({ maxAge: 60_000 });
    expect(location.getCurrentPositionAsync).not.toHaveBeenCalled();
  });

  it('watches the position and removes the watch on unmount', async () => {
    const remove = jest.fn();
    let push: (value: Location.LocationObject) => void = () => undefined;
    location.watchPositionAsync.mockImplementation(async (_options, callback) => {
      push = callback;
      return { remove };
    });
    const { result, unmount } = await renderHook(() => useGeolocation({ watch: true }));
    await waitFor(() => expect(location.watchPositionAsync).toHaveBeenCalled());
    await act(() => push({ ...POSITION, timestamp: 7 }));
    expect(result.current.timestamp).toBe(7);
    await unmount();
    expect(remove).toHaveBeenCalled();
  });

  it('reports a refusal as code 1 without staying in loading', async () => {
    location.requestForegroundPermissionsAsync.mockResolvedValue({ granted: false } as never);
    const { result } = await renderHook(() => useGeolocation());
    await waitFor(() => expect(result.current.error?.code).toBe(1));
    expect(result.current.loading).toBe(false);
    expect(result.current.coords).toBeNull();
  });

  it('reports a timeout as code 3', async () => {
    location.getCurrentPositionAsync.mockReturnValue(new Promise(() => undefined));
    const { result } = await renderHook(() => useGeolocation({ timeout: 10 }));
    await waitFor(() => expect(result.current.error?.code).toBe(3));
  });
});

describe('useClipboard', () => {
  it('copies and toggles copied, then resets after the delay', async () => {
    jest.useFakeTimers();
    const { result } = await renderHook(() => useClipboard({ resetAfter: 1000 }));
    let ok = false;
    await act(async () => {
      ok = await result.current.copy('hello');
    });
    expect(ok).toBe(true);
    expect(clipboard.setStringAsync).toHaveBeenCalledWith('hello');
    expect(result.current.copied).toBe(true);
    await act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(result.current.copied).toBe(false);
  });

  it('restarts the countdown when copying again', async () => {
    jest.useFakeTimers();
    const { result } = await renderHook(() => useClipboard({ resetAfter: 1000 }));
    await act(async () => {
      await result.current.copy('a');
    });
    await act(() => {
      jest.advanceTimersByTime(800);
    });
    await act(async () => {
      await result.current.copy('b');
    });
    await act(() => {
      jest.advanceTimersByTime(800);
    });
    expect(result.current.copied).toBe(true);
  });

  it('reports a refused or failed write as a failed copy', async () => {
    clipboard.setStringAsync.mockResolvedValueOnce(false);
    const { result } = await renderHook(() => useClipboard());
    let ok = true;
    await act(async () => {
      ok = await result.current.copy('x');
    });
    expect(ok).toBe(false);
    clipboard.setStringAsync.mockRejectedValueOnce(new Error('denied'));
    await act(async () => {
      ok = await result.current.copy('x');
    });
    expect(ok).toBe(false);
    expect(result.current.copied).toBe(false);
  });

  it('reset() clears the copied flag', async () => {
    const { result } = await renderHook(() => useClipboard());
    await act(async () => {
      await result.current.copy('x');
    });
    await act(() => result.current.reset());
    expect(result.current.copied).toBe(false);
  });
});

describe('useDocumentVisibility', () => {
  it('maps AppState to visible / hidden', async () => {
    const { result } = await renderHook(() => useDocumentVisibility());
    expect(result.current).toBe('visible');
    await emitAppState('background');
    expect(result.current).toBe('hidden');
    await emitAppState('inactive');
    expect(result.current).toBe('visible');
  });
});

describe('useIdle', () => {
  it('becomes idle after the timeout and resets on reported activity', async () => {
    jest.useFakeTimers();
    const { result } = await renderHook(() => useIdle(1000));
    expect(result.current).toBe(false);
    await act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(result.current).toBe(true);
    await act(() => notifyUserActivity());
    expect(result.current).toBe(false);
    await act(() => {
      jest.advanceTimersByTime(999);
    });
    expect(result.current).toBe(false);
    await act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toBe(true);
  });

  it('wakes when the app returns to the foreground or the keyboard opens', async () => {
    jest.useFakeTimers();
    let keyboardListener: () => void = () => undefined;
    jest.spyOn(Keyboard, 'addListener').mockImplementation((_event, listener) => {
      keyboardListener = listener as () => void;
      return { remove: jest.fn() } as never;
    });
    const { result } = await renderHook(() => useIdle(1000));
    await act(() => {
      jest.advanceTimersByTime(1000);
    });
    await emitAppState('active');
    expect(result.current).toBe(false);
    await act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(result.current).toBe(true);
    await act(() => keyboardListener());
    expect(result.current).toBe(false);
  });
});
