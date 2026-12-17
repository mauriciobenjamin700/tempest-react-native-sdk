import { readDeviceProfile } from '../device';

const mockDevice: { totalMemory: number | null } = { totalMemory: null };

jest.mock('expo-device', () => ({
  get totalMemory() {
    return mockDevice.totalMemory;
  },
}));

describe('readDeviceProfile', () => {
  afterEach(() => {
    mockDevice.totalMemory = null;
  });

  it('fills deviceMemoryGb from expo-device on Android and iOS', () => {
    mockDevice.totalMemory = 6 * 1024 ** 3;
    expect(readDeviceProfile().deviceMemoryGb).toBe(6);
  });

  it('rounds the native memory to one decimal GiB', () => {
    mockDevice.totalMemory = 3.75 * 1024 ** 3 + 12345;
    expect(readDeviceProfile().deviceMemoryGb).toBe(3.8);
  });

  it('keeps null when expo-device cannot tell', () => {
    expect(readDeviceProfile().deviceMemoryGb).toBeNull();
  });
});
