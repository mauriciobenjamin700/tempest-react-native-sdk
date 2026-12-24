import { createMemoryStorage } from '../../../storage/memoryStorage';
import { isPromptCoolingDown, markPromptDismissed } from '../cooldown';
import { loadPermissionDriver, normalizePermissionResponse, PermissionModuleUnavailableError } from '../runtime';

const mockGetMedia = jest.fn(async () => ({ status: 'granted', granted: true, accessPrivileges: 'limited' }));

jest.mock('expo-image-picker', () => ({
  getMediaLibraryPermissionsAsync: () => mockGetMedia(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
}));

jest.mock('expo-location', () => ({}));

describe('permission runtime', () => {
  it('reads the photo library through expo-image-picker', async () => {
    const driver = loadPermissionDriver('mediaLibrary');
    expect(normalizePermissionResponse(await driver.get())).toEqual({ status: 'granted', canAskAgain: true });
  });

  it('names the package when the module lacks the permission calls', () => {
    expect(() => loadPermissionDriver('location')).toThrow(PermissionModuleUnavailableError);
    expect(() => loadPermissionDriver('location')).toThrow(/expo-location/);
  });

  it('counts iOS provisional notification authorization as granted, like the push client', () => {
    expect(
      normalizePermissionResponse({ status: 'undetermined', granted: false, canAskAgain: true, ios: { status: 3 } })
    ).toEqual({ status: 'granted', canAskAgain: true });
    expect(
      normalizePermissionResponse({ status: 'undetermined', granted: false, canAskAgain: true, ios: { status: 0 } })
    ).toEqual({ status: 'undetermined', canAskAgain: true });
  });

  it('normalizes a permanent denial', () => {
    expect(normalizePermissionResponse({ status: 'denied', canAskAgain: false })).toEqual({
      status: 'denied',
      canAskAgain: false,
    });
  });
});

describe('prompt cooldown', () => {
  it('lasts the given number of days', async () => {
    const storage = createMemoryStorage();
    const day = 24 * 60 * 60 * 1000;
    await markPromptDismissed(storage, 'camera', 0);
    expect(await isPromptCoolingDown(storage, 'camera', 2, day)).toBe(true);
    expect(await isPromptCoolingDown(storage, 'camera', 2, 3 * day)).toBe(false);
    expect(await isPromptCoolingDown(storage, 'location', 2, day)).toBe(false);
  });

  it('treats an unreadable store as not dismissed', async () => {
    const storage = { ...createMemoryStorage(), getItem: () => Promise.reject(new Error('io')) };
    expect(await isPromptCoolingDown(storage, 'camera', 2)).toBe(false);
  });
});

describe('openAppSettings', () => {
  it('does nothing when the runtime has no openSettings (react-native-web)', () => {
    const { Linking } = jest.requireActual<typeof import('react-native')>('react-native');
    const original = Linking.openSettings;
    (Linking as { openSettings?: unknown }).openSettings = undefined;
    const { openAppSettings } = jest.requireActual<typeof import('../settings')>('../settings');
    expect(() => openAppSettings()).not.toThrow();
    Linking.openSettings = original;
  });
});
