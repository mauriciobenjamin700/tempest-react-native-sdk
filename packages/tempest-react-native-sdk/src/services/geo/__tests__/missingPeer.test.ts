import { renderHook, waitFor } from '@testing-library/react-native';

jest.mock('expo-location', () => {
  throw new Error("Cannot find module 'expo-location'");
});

type GeoEntry = typeof import('../../../sdk/geo');

describe('/geo without expo-location', () => {
  const geo = require('../../../sdk/geo') as GeoEntry;

  it('imports, and its pure helpers work', () => {
    const km = geo.haversineKm({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 1 });
    expect(km).toBeCloseTo(111.19, 1);
  });

  it('exports one code per GeolocationPositionError reason', () => {
    expect([geo.POSITION_PERMISSION_DENIED, geo.POSITION_UNAVAILABLE, geo.POSITION_TIMEOUT]).toEqual(
      [1, 2, 3],
    );
  });

  it('reports the missing peer through the tracker as POSITION_UNAVAILABLE', async () => {
    const onError = jest.fn();
    const tracker = geo.createPositionTracker({ onError });
    tracker.start();
    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(tracker.status).toBe('error');
    expect(onError.mock.calls[0]?.[0]).toMatchObject({
      code: geo.POSITION_UNAVAILABLE,
      message: expect.stringMatching(/npx expo install expo-location/),
    });
  });

  it('reports the missing peer through useGeolocation as POSITION_UNAVAILABLE', async () => {
    const { result } = await renderHook(() => geo.useGeolocation());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toMatchObject({
      code: geo.POSITION_UNAVAILABLE,
      message: expect.stringMatching(/expo-location/),
    });
  });
});
