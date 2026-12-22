import { act, render, screen, waitFor } from '@testing-library/react-native';
import { createRef } from 'react';
import { AppState } from 'react-native';

import { CameraCaptureError, type CameraPreviewHandle } from '../cameraCapture';
import { CameraPreview } from '../index';

type MockPermissionResponse = { status: string; granted: boolean; canAskAgain: boolean };

const mockGetCameraPermissionsAsync = jest.fn<Promise<MockPermissionResponse>, []>();
const mockTakePictureAsync = jest.fn();
const mockCameraModuleState = { throwOnLoad: false };

let lastCameraViewProps: Record<string, unknown> | null = null;

jest.mock('expo-camera', () => {
  const React = require('react');
  const { View: RNView } = require('react-native');

  function MockCameraView({ ref, ...props }: Record<string, unknown>) {
    lastCameraViewProps = props;
    React.useImperativeHandle(ref, () => ({ takePictureAsync: mockTakePictureAsync }), []);
    return React.createElement(RNView, { testID: props.testID });
  }

  return {
    get CameraView() {
      if (mockCameraModuleState.throwOnLoad) {
        throw new Error('Native module ExpoCamera is unavailable');
      }
      return MockCameraView;
    },
    Camera: {
      getCameraPermissionsAsync: () => mockGetCameraPermissionsAsync(),
      requestCameraPermissionsAsync: () => mockGetCameraPermissionsAsync(),
    },
  };
});

const GRANTED = { status: 'granted', granted: true, canAskAgain: true };

async function renderLive(props: Partial<Parameters<typeof CameraPreview>[0]> = {}) {
  const ref = createRef<CameraPreviewHandle>();
  const view = await render(<CameraPreview ref={ref} {...props} />);
  await waitFor(() => expect(screen.getByTestId('camera-preview-view')).toBeTruthy());
  return { ref, view };
}

async function fireCameraReady() {
  await act(async () => {
    (lastCameraViewProps?.onCameraReady as () => void)();
  });
}

async function captureError(promise: Promise<unknown>): Promise<CameraCaptureError> {
  try {
    await promise;
  } catch (error) {
    return error as CameraCaptureError;
  }
  throw new Error('expected the capture to reject');
}

describe('CameraPreview capture', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCameraModuleState.throwOnLoad = false;
    lastCameraViewProps = null;
    mockGetCameraPermissionsAsync.mockResolvedValue(GRANTED);
    mockTakePictureAsync.mockResolvedValue({
      uri: 'file:///cache/Camera/a.jpg',
      width: 3024,
      height: 4032,
      format: 'jpg',
    });
    jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: jest.fn() } as never);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('takes a picture after onCameraReady with processing on', async () => {
    const { ref } = await renderLive();
    await fireCameraReady();

    expect(ref.current?.isReady()).toBe(true);
    const picture = await ref.current!.takePicture({ quality: 0.7, base64: true });

    expect(mockTakePictureAsync).toHaveBeenCalledWith({
      quality: 0.7,
      base64: true,
      exif: false,
      shutterSound: true,
      skipProcessing: false,
    });
    expect(picture).toEqual({ uri: 'file:///cache/Camera/a.jpg', width: 3024, height: 4032 });
  });

  it('returns base64 and exif when the platform provides them', async () => {
    mockTakePictureAsync.mockResolvedValue({
      uri: 'file:///x.jpg',
      width: 1,
      height: 2,
      base64: 'AAA',
      exif: { Orientation: 6 },
    });
    const { ref } = await renderLive();
    await fireCameraReady();

    await expect(ref.current!.takePicture({ exif: true, base64: true })).resolves.toEqual({
      uri: 'file:///x.jpg',
      width: 1,
      height: 2,
      base64: 'AAA',
      exif: { Orientation: 6 },
    });
  });

  it('rejects with not-ready before onCameraReady', async () => {
    const { ref } = await renderLive();

    const error = await captureError(ref.current!.takePicture());

    expect(error).toBeInstanceOf(CameraCaptureError);
    expect(error.code).toBe('not-ready');
    expect(mockTakePictureAsync).not.toHaveBeenCalled();
  });

  it('rejects with not-ready once the preview is paused', async () => {
    const { ref, view } = await renderLive();
    await fireCameraReady();

    await view.rerender(<CameraPreview ref={ref} active={false} />);

    expect((await captureError(ref.current!.takePicture())).code).toBe('not-ready');
  });

  it('needs a new onCameraReady after the preview comes back', async () => {
    const { ref, view } = await renderLive();
    await fireCameraReady();
    await view.rerender(<CameraPreview ref={ref} active={false} />);
    await view.rerender(<CameraPreview ref={ref} active />);

    expect(ref.current?.isReady()).toBe(false);
    await fireCameraReady();
    await expect(ref.current!.takePicture()).resolves.toBeDefined();
  });

  it('rejects with permission when access is denied', async () => {
    mockGetCameraPermissionsAsync.mockResolvedValue({
      status: 'denied',
      granted: false,
      canAskAgain: true,
    });
    const ref = createRef<CameraPreviewHandle>();
    await render(<CameraPreview ref={ref} />);
    await waitFor(() => expect(screen.getByText('Permitir câmera')).toBeTruthy());

    expect((await captureError(ref.current!.takePicture())).code).toBe('permission');
  });

  it('rejects with unavailable without expo-camera', async () => {
    mockCameraModuleState.throwOnLoad = true;
    const ref = createRef<CameraPreviewHandle>();
    await render(<CameraPreview ref={ref} />);

    expect((await captureError(ref.current!.takePicture())).code).toBe('unavailable');
  });

  it('rejects with unavailable after onMountError', async () => {
    const { ref } = await renderLive();
    await fireCameraReady();
    await act(async () => {
      (lastCameraViewProps?.onMountError as (event: { message: string }) => void)({
        message: 'Camera in use',
      });
    });

    const error = await captureError(ref.current!.takePicture());
    expect(error.code).toBe('unavailable');
    expect(error.message).toContain('Camera in use');
  });

  it('wraps a native failure as capture-failed with the cause', async () => {
    const nativeError = new Error('E_TAKING_PICTURE_FAILED');
    mockTakePictureAsync.mockRejectedValue(nativeError);
    const { ref } = await renderLive();
    await fireCameraReady();

    const error = await captureError(ref.current!.takePicture());

    expect(error.code).toBe('capture-failed');
    expect(error.cause).toBe(nativeError);
  });

  it('treats an empty native result as capture-failed', async () => {
    mockTakePictureAsync.mockResolvedValue(undefined);
    const { ref } = await renderLive();
    await fireCameraReady();

    expect((await captureError(ref.current!.takePicture())).code).toBe('capture-failed');
  });

  it('serializes captures so the native camera never sees two at once', async () => {
    const resolvers: (() => void)[] = [];
    mockTakePictureAsync.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvers.push(() => resolve({ uri: 'file:///x.jpg', width: 1, height: 1 }));
        })
    );
    const { ref } = await renderLive();
    await fireCameraReady();

    const first = ref.current!.takePicture();
    const second = ref.current!.takePicture();
    await act(async () => {});

    expect(mockTakePictureAsync).toHaveBeenCalledTimes(1);
    await act(async () => resolvers[0]());
    await first;
    expect(mockTakePictureAsync).toHaveBeenCalledTimes(2);
    await act(async () => resolvers[1]());
    await expect(second).resolves.toBeDefined();
  });

  it('forwards flash to CameraView, off by default and separate from the torch', async () => {
    const { ref, view } = await renderLive();

    expect(lastCameraViewProps?.flash).toBe('off');
    expect(lastCameraViewProps?.enableTorch).toBe(false);

    await view.rerender(<CameraPreview ref={ref} flash="auto" />);
    expect(lastCameraViewProps?.flash).toBe('auto');
    expect(lastCameraViewProps?.enableTorch).toBe(false);
  });
});
