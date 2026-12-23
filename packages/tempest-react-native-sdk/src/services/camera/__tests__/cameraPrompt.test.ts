import type { PermissionAsk } from '../../permissions/promptTypes';
import { createExpoImagePickerAdapter } from '../expoImagePickerAdapter';

const mockPicker = {
  CameraType: { back: 'back', front: 'front' },
  getCameraPermissionsAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  getMediaLibraryPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
};

const undetermined = { granted: false, status: 'undetermined', canAskAgain: true };
const granted = { granted: true, status: 'granted', canAskAgain: true };

beforeEach(() => {
  jest.clearAllMocks();
  mockPicker.getCameraPermissionsAsync.mockResolvedValue(undetermined);
  mockPicker.requestCameraPermissionsAsync.mockResolvedValue(granted);
  mockPicker.getMediaLibraryPermissionsAsync.mockResolvedValue(undetermined);
  mockPicker.requestMediaLibraryPermissionsAsync.mockResolvedValue(granted);
  mockPicker.launchImageLibraryAsync.mockResolvedValue({ canceled: true });
});

describe('createExpoImagePickerAdapter with prompt', () => {
  test('requestPermission does not ask the system when the prompt is dismissed', async () => {
    const ask: PermissionAsk = jest.fn(async () => 'undetermined' as const);
    const adapter = createExpoImagePickerAdapter(() => mockPicker as never, { prompt: ask });

    await expect(adapter.requestPermission()).resolves.toBe('undetermined');
    expect(ask).toHaveBeenCalledWith('camera', expect.objectContaining({ driver: expect.any(Object) }));
    expect(mockPicker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
  });

  test('pickFromLibrary asks mediaLibrary through the prompt and the system after "Permitir"', async () => {
    const ask: PermissionAsk = jest.fn(async (_kind, options) => {
      await options?.driver?.request();
      mockPicker.getMediaLibraryPermissionsAsync.mockResolvedValue(granted);
      return 'granted' as const;
    });
    const adapter = createExpoImagePickerAdapter(() => mockPicker as never, { prompt: ask });

    await expect(adapter.pickFromLibrary?.()).resolves.toBeNull();
    expect(ask).toHaveBeenCalledWith('mediaLibrary', expect.anything());
    expect(mockPicker.requestMediaLibraryPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  test('without prompt requests the system directly', async () => {
    const adapter = createExpoImagePickerAdapter(() => mockPicker as never);
    await expect(adapter.requestPermission()).resolves.toBe('granted');
    expect(mockPicker.requestCameraPermissionsAsync).toHaveBeenCalledTimes(1);
  });
});
