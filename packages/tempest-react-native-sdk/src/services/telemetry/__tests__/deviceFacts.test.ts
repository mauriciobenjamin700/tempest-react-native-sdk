import { Platform } from 'react-native';

import { createDeviceFacts, shapeDeviceModel } from '../deviceFacts';
import { parseUserAgent } from '../userAgent';

const mockDevice: { modelName: string | null } = { modelName: null };

jest.mock('expo-device', () => ({
  get modelName() {
    return mockDevice.modelName;
  },
}));

jest.mock('expo-crypto', () => ({
  randomUUID: () => '3b241101-e2bb-4255-8caf-4136c566a962',
}));

function setPlatform(os: string, version: unknown, constants: Record<string, unknown> = {}) {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
  Object.defineProperty(Platform, 'Version', { configurable: true, get: () => version });
  Object.defineProperty(Platform, 'constants', { configurable: true, get: () => constants });
}

describe('createDeviceFacts', () => {
  const original = { os: Platform.OS, version: Platform.Version, constants: Platform.constants };
  afterEach(() => {
    setPlatform(original.os, original.version, original.constants);
    mockDevice.modelName = null;
  });

  it('reports the iOS hardware model from expo-device', () => {
    setPlatform('ios', '17.2', {});
    mockDevice.modelName = 'iPhone 15 Pro';
    expect(createDeviceFacts({ platform: 'ios' })().device_model).toBe('iPhone 15 Pro');
  });

  it('falls back to the iOS family when expo-device returns no usable model', () => {
    setPlatform('ios', '17.2', {});
    mockDevice.modelName = 'user=alice@example.com';
    expect(createDeviceFacts({ platform: 'ios' })().device_model).toBe('iPhone');
  });

  it('falls back to expo-device on Android when Platform.constants has no model', () => {
    setPlatform('android', 34, { Release: '14' });
    mockDevice.modelName = 'Pixel 8';
    expect(createDeviceFacts({ platform: 'android' })().device_model).toBe('Pixel 8');
  });

  it('reads the Android release and model from Platform.constants', () => {
    setPlatform('android', 34, { Release: '14', Model: 'SM-A105M' });
    const facts = createDeviceFacts({ appVersion: '1.4.0', platform: 'android' })();
    expect(facts).toEqual({
      platform: 'android',
      os_version: 'Android 14',
      device_model: 'SM-A105M',
      app_version: '1.4.0',
      device_id: '3b241101-e2bb-4255-8caf-4136c566a962',
    });
  });

  it('drops a model that does not look like one', () => {
    setPlatform('android', 34, { Release: '14', Model: 'user=alice@example.com' });
    expect(createDeviceFacts({ platform: 'android' })().device_model).toBeUndefined();
  });

  it('reports the iOS version', () => {
    setPlatform('ios', '17.2', {});
    const facts = createDeviceFacts({ platform: 'ios' })();
    expect(facts.os_version).toBe('iOS 17.2');
    expect(facts.device_model).toBe('iPhone');
  });

  it('adopts a stored device id from an async storage', async () => {
    setPlatform('ios', '17.2', {});
    const stored = '9f1c2d3e-4b5a-4c6d-8e7f-0a1b2c3d4e5f';
    const storage = {
      getItem: jest.fn(async () => stored),
      setItem: jest.fn(async () => undefined),
      removeItem: jest.fn(async () => undefined),
    };
    const getter = createDeviceFacts({ storage });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(getter().device_id).toBe(stored);
    expect(storage.setItem).not.toHaveBeenCalled();
  });
});

describe('user agent helpers', () => {
  it('parses Android and iOS user agents coarsely', () => {
    expect(parseUserAgent('Mozilla/5.0 (Linux; Android 10; K) Chrome')).toEqual({
      os_version: 'Android',
    });
    expect(
      parseUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_2_1 like Mac OS X) Safari')
    ).toEqual({ os_version: 'iOS 17.2.1', device_model: 'iPhone' });
  });

  it('accepts only model-shaped strings', () => {
    expect(shapeDeviceModel(' Pixel 8 Pro ')).toBe('Pixel 8 Pro');
    expect(shapeDeviceModel('a'.repeat(41))).toBeUndefined();
  });
});
