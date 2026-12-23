import { combineTelemetryAdapters } from '../combineAdapters';
import type { TelemetryAdapter } from '../types';

function spyAdapter(): jest.Mocked<Required<TelemetryAdapter>> {
  return {
    init: jest.fn(async () => undefined),
    identify: jest.fn(),
    track: jest.fn(),
    captureException: jest.fn(),
    flush: jest.fn(async () => undefined),
  };
}

describe('combineTelemetryAdapters', () => {
  let warn: jest.SpyInstance;

  beforeEach(() => {
    warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warn.mockRestore();
  });

  it('fans every call out to every adapter', async () => {
    const a = spyAdapter();
    const b = spyAdapter();
    const combined = combineTelemetryAdapters(a, b);
    const user = { id: 'u1' };
    const event = { name: 'signup' };
    const error = new Error('boom');

    await combined.init?.();
    combined.identify(user);
    combined.track(event);
    combined.captureException(error, { step: 'x' });
    await combined.flush?.();

    for (const adapter of [a, b]) {
      expect(adapter.init).toHaveBeenCalledTimes(1);
      expect(adapter.identify).toHaveBeenCalledWith(user);
      expect(adapter.track).toHaveBeenCalledWith(event);
      expect(adapter.captureException).toHaveBeenCalledWith(error, { step: 'x' });
      expect(adapter.flush).toHaveBeenCalledTimes(1);
    }
  });

  it('keeps calling the others when one adapter throws or rejects', async () => {
    const broken = spyAdapter();
    broken.track.mockImplementation(() => {
      throw new Error('track down');
    });
    broken.init.mockRejectedValue(new Error('init down'));
    broken.flush.mockImplementation(() => {
      throw new Error('flush down');
    });
    const healthy = spyAdapter();
    const combined = combineTelemetryAdapters(broken, healthy);

    expect(() => combined.track({ name: 'x' })).not.toThrow();
    await expect(combined.init?.()).resolves.toBeUndefined();
    await expect(combined.flush?.()).resolves.toBeUndefined();
    expect(healthy.track).toHaveBeenCalledTimes(1);
    expect(healthy.init).toHaveBeenCalledTimes(1);
    expect(healthy.flush).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalled();
  });

  it('skips the optional members an adapter leaves out', async () => {
    const minimal: TelemetryAdapter = {
      identify: jest.fn(),
      track: jest.fn(),
      captureException: jest.fn(),
    };
    const combined = combineTelemetryAdapters(minimal);
    await expect(combined.init?.()).resolves.toBeUndefined();
    await expect(combined.flush?.()).resolves.toBeUndefined();
  });
});
