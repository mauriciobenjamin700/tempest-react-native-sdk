import { CameraCaptureError } from '../../../sdk/camera';
import { createExpoImagePickerAdapter } from '../expoImagePickerAdapter';
import { createMockCameraAdapter } from '../mockCameraAdapter';

const picker = {
  CameraType: { back: 'back', front: 'front' },
  getCameraPermissionsAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  getMediaLibraryPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
};

/**
 * Await a rejection and return its reason.
 *
 * @param promise The call expected to reject (`undefined` for a missing optional method).
 * @returns What it rejected with.
 */
async function reason(promise: Promise<unknown> | undefined): Promise<unknown> {
  return promise?.then(
    () => undefined,
    (error: unknown) => error,
  );
}

beforeEach(() => {
  jest.resetAllMocks();
});

describe('camera adapter errors', () => {
  it('reports a missing picker module as unavailable', async () => {
    const adapter = createExpoImagePickerAdapter(() => null);
    expect(await reason(adapter.capturePhoto())).toMatchObject({
      name: 'CameraCaptureError',
      code: 'unavailable',
    });
    expect(await reason(adapter.pickFromLibrary?.())).toMatchObject({ code: 'unavailable' });
  });

  it('tells a blocked permission from a denied one', async () => {
    const adapter = createExpoImagePickerAdapter(() => picker as never);
    picker.getCameraPermissionsAsync.mockResolvedValue({
      granted: false,
      status: 'denied',
      canAskAgain: false,
    });
    const blocked = await reason(adapter.capturePhoto());
    expect(blocked).toBeInstanceOf(CameraCaptureError);
    expect(blocked).toMatchObject({ code: 'permission-blocked' });

    picker.getCameraPermissionsAsync.mockResolvedValue({
      granted: false,
      status: 'undetermined',
      canAskAgain: true,
    });
    picker.requestCameraPermissionsAsync.mockResolvedValue({
      granted: false,
      status: 'denied',
      canAskAgain: true,
    });
    expect(await reason(adapter.capturePhoto())).toMatchObject({ code: 'permission' });

    picker.getMediaLibraryPermissionsAsync.mockResolvedValue({
      granted: false,
      status: 'denied',
      canAskAgain: false,
    });
    expect(await reason(adapter.pickFromLibrary?.())).toMatchObject({ code: 'permission-blocked' });
  });

  it('uses the same codes in the mock adapter', async () => {
    expect(
      await reason(createMockCameraAdapter({ available: false }).capturePhoto()),
    ).toMatchObject({
      code: 'unavailable',
    });
    expect(
      await reason(createMockCameraAdapter({ initialStatus: 'blocked' }).capturePhoto()),
    ).toMatchObject({ code: 'permission-blocked' });
    expect(
      await reason(createMockCameraAdapter({ initialStatus: 'denied' }).capturePhoto()),
    ).toMatchObject({ code: 'permission' });
  });
});
