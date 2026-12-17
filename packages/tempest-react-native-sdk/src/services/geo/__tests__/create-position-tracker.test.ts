import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createPositionTracker } from '../create-position-tracker';
import { usePositionTracker } from '../../../shared/hooks/usePositionTracker';

type Callback = (location: unknown) => void;
type ErrorCallback = (reason: string) => void;

const mockWatch: { callback: Callback | null; error: ErrorCallback | null; remove: jest.Mock } = {
  callback: null,
  error: null,
  remove: jest.fn(),
};

jest.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
  watchPositionAsync: jest.fn(async (_options: unknown, callback: Callback, error: ErrorCallback) => {
    mockWatch.callback = callback;
    mockWatch.error = error;
    return { remove: mockWatch.remove };
  }),
}));

const Location = jest.requireMock('expo-location') as {
  requestForegroundPermissionsAsync: jest.Mock;
  watchPositionAsync: jest.Mock;
};

function emit(latitude: number, longitude: number, extra: Record<string, number | null> = {}): void {
  mockWatch.callback?.({
    coords: { latitude, longitude, accuracy: 5, speed: null, heading: null, ...extra },
    timestamp: 1000,
  });
}

beforeEach(() => {
  mockWatch.callback = null;
  mockWatch.error = null;
  jest.clearAllMocks();
});

describe('createPositionTracker', () => {
  it('asks for permission, accumulates points and distance', async () => {
    const onPoint = jest.fn();
    const tracker = createPositionTracker({ minDistanceKm: 0, onPoint });
    tracker.start();
    expect(tracker.status).toBe('tracking');
    await waitFor(() => expect(mockWatch.callback).not.toBeNull());
    emit(0, 0);
    emit(0, 1, { speed: 3, heading: -1 });
    expect(tracker.points).toHaveLength(2);
    expect(tracker.distanceKm).toBeGreaterThan(100);
    expect(tracker.points[1]).toMatchObject({ speed: 3, heading: null, accuracy: 5 });
    expect(onPoint).toHaveBeenCalledTimes(2);
  });

  it('filters jitter and trims to maxPoints while keeping distance', async () => {
    const tracker = createPositionTracker({ minDistanceKm: 1, maxPoints: 1 });
    tracker.start();
    await waitFor(() => expect(mockWatch.callback).not.toBeNull());
    emit(0, 0);
    emit(0, 0.000001);
    expect(tracker.points).toHaveLength(1);
    emit(0, 1);
    expect(tracker.points).toHaveLength(1);
    expect(tracker.distanceKm).toBeGreaterThan(100);
  });

  it('reports a refused permission as terminal error code 1', async () => {
    Location.requestForegroundPermissionsAsync.mockResolvedValueOnce({ granted: false });
    const onError = jest.fn();
    const tracker = createPositionTracker({ onError });
    tracker.start();
    await waitFor(() => expect(tracker.status).toBe('error'));
    expect(tracker.lastError?.code).toBe(1);
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 1 }));
    expect(Location.watchPositionAsync).not.toHaveBeenCalled();
  });

  it('recovers from a lost signal on the next reading', async () => {
    const tracker = createPositionTracker({ minDistanceKm: 0 });
    tracker.start();
    await waitFor(() => expect(mockWatch.error).not.toBeNull());
    mockWatch.error?.('no signal');
    expect(tracker.status).toBe('error');
    expect(tracker.lastError).toEqual({ code: 2, message: 'no signal' });
    emit(1, 1);
    expect(tracker.status).toBe('tracking');
    expect(tracker.lastError).toBeNull();
  });

  it('stop removes the watch and clear drops the trajectory', async () => {
    const onUpdate = jest.fn();
    const tracker = createPositionTracker({ minDistanceKm: 0, onUpdate });
    tracker.start();
    await waitFor(() => expect(mockWatch.callback).not.toBeNull());
    emit(0, 0);
    await waitFor(() => expect(Location.watchPositionAsync).toHaveBeenCalled());
    tracker.clear();
    expect(mockWatch.remove).toHaveBeenCalled();
    expect(tracker.status).toBe('idle');
    expect(tracker.points).toHaveLength(0);
    expect(onUpdate).toHaveBeenLastCalledWith([]);
  });
});

describe('usePositionTracker', () => {
  it('exposes points and status as React state', async () => {
    const { result, unmount } = await renderHook(() => usePositionTracker({ minDistanceKm: 0 }));
    expect(result.current.status).toBe('idle');
    await act(async () => {
      result.current.start();
    });
    await waitFor(() => expect(mockWatch.callback).not.toBeNull());
    await act(async () => {
      emit(-23.5, -46.6);
    });
    expect(result.current.isTracking).toBe(true);
    expect(result.current.lastPoint).toMatchObject({ latitude: -23.5, longitude: -46.6 });
    await unmount();
    expect(mockWatch.remove).toHaveBeenCalled();
  });
});
