import { act, render, screen, waitFor } from '@testing-library/react-native';
import { createRef } from 'react';
import { AppState } from 'react-native';

import type { CameraCaptureError, CameraPreviewHandle } from '../cameraCapture';
import { CameraPreview } from '../index';
import type { CameraPreviewProps } from '../types';

const mockTakePictureAsync = jest.fn();

let lastCameraViewProps: Record<string, unknown> | null = null;

jest.mock('expo-camera', () => {
  const React = require('react');
  const { View: RNView } = require('react-native');

  function MockCameraView({ ref, ...props }: Record<string, unknown>) {
    lastCameraViewProps = props;
    React.useImperativeHandle(ref, () => ({ takePictureAsync: mockTakePictureAsync }), []);
    return React.createElement(RNView, { testID: props.testID });
  }

  const granted = () =>
    Promise.resolve({ status: 'granted', granted: true, canAskAgain: true });

  return {
    CameraView: MockCameraView,
    Camera: { getCameraPermissionsAsync: granted, requestCameraPermissionsAsync: granted },
  };
});

const DIM_EXIF = { ExposureTime: 1 / 30, FNumber: 1.8, ISOSpeedRatings: [800] };
const BRIGHT_EXIF = { ExposureTime: 1 / 100, FNumber: 16, ISOSpeedRatings: 100 };

function nativePicture(exif?: Record<string, unknown>) {
  return { uri: 'file:///cache/Camera/meter.jpg', width: 4000, height: 3000, exif };
}

async function renderLive(props: Partial<CameraPreviewProps> = {}) {
  const ref = createRef<CameraPreviewHandle>();
  const view = await render(<CameraPreview ref={ref} {...props} />);
  await waitFor(() => expect(screen.getByTestId('camera-preview-view')).toBeTruthy());
  await act(async () => {
    (lastCameraViewProps?.onCameraReady as () => void)();
  });
  return { ref, view };
}

async function advance(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

describe('CameraPreview light measurement', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    lastCameraViewProps = null;
    mockTakePictureAsync.mockResolvedValue(nativePicture(DIM_EXIF));
    jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: jest.fn() } as never);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('measureLight', () => {
    it('takes a silent metering capture and estimates the light from EXIF', async () => {
      const discardCapture = jest.fn();
      const { ref } = await renderLive({ lightMeter: { discardCapture } });

      const reading = await ref.current!.measureLight();

      expect(mockTakePictureAsync).toHaveBeenCalledWith({
        quality: 0,
        base64: false,
        exif: true,
        shutterSound: false,
        skipProcessing: true,
      });
      expect(reading.source).toBe('exposure');
      expect(reading.lux).toBeCloseTo(30.38, 1);
      expect(reading.isLow).toBe(true);
      expect(discardCapture).toHaveBeenCalledWith('file:///cache/Camera/meter.jpg');
    });

    it('uses lightMeter.lowLightLux', async () => {
      const { ref } = await renderLive({ lightMeter: { lowLightLux: 20 } });

      expect((await ref.current!.measureLight()).isLow).toBe(false);
    });

    it('ignores a failing discardCapture', async () => {
      const discardCapture = jest.fn().mockRejectedValue(new Error('EACCES'));
      const { ref } = await renderLive({ lightMeter: { discardCapture } });

      await expect(ref.current!.measureLight()).resolves.toBeDefined();
    });

    it.each([
      [{ flash: 'on' as const }],
      [{ flash: 'auto' as const }],
      [{ enableTorch: true }],
    ])('refuses with flash-active for %p', async (props) => {
      const { ref } = await renderLive(props);

      await expect(ref.current!.measureLight()).rejects.toMatchObject({
        code: 'flash-active',
      });
      expect(mockTakePictureAsync).not.toHaveBeenCalled();
    });

    it('rejects with no-exposure-data when EXIF has no exposure fields', async () => {
      mockTakePictureAsync.mockResolvedValue(nativePicture({ width: 640 }));
      const discardCapture = jest.fn();
      const { ref } = await renderLive({ lightMeter: { discardCapture } });

      await expect(ref.current!.measureLight()).rejects.toMatchObject({
        code: 'no-exposure-data',
      });
      expect(discardCapture).toHaveBeenCalledTimes(1);
    });
  });

  describe('onLightLevel', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    it('turns the shutter animation off only while metering', async () => {
      const { ref, view } = await renderLive();
      expect(lastCameraViewProps?.animateShutter).toBe(true);

      await view.rerender(<CameraPreview ref={ref} onLightLevel={jest.fn()} />);
      expect(lastCameraViewProps?.animateShutter).toBe(false);
    });

    it('reports a first reading after the exposure settles, then every intervalMs', async () => {
      const onLightLevel = jest.fn();
      await renderLive({ onLightLevel, lightMeter: { intervalMs: 2000 } });

      await advance(700);
      expect(onLightLevel).not.toHaveBeenCalled();
      await advance(100);
      expect(onLightLevel).toHaveBeenCalledTimes(1);
      expect(onLightLevel.mock.calls[0][0]).toMatchObject({ isLow: true, source: 'exposure' });

      mockTakePictureAsync.mockResolvedValue(nativePicture(BRIGHT_EXIF));
      await advance(2000);
      expect(onLightLevel).toHaveBeenCalledTimes(2);
      expect(onLightLevel.mock.calls[1][0]).toMatchObject({ isLow: false });
    });

    it('never overlaps metering captures', async () => {
      mockTakePictureAsync.mockImplementation(() => new Promise(() => {}));
      await renderLive({ onLightLevel: jest.fn(), lightMeter: { intervalMs: 1000 } });

      await advance(10000);

      expect(mockTakePictureAsync).toHaveBeenCalledTimes(1);
    });

    it('clamps intervalMs to 1000 ms', async () => {
      await renderLive({ onLightLevel: jest.fn(), lightMeter: { intervalMs: 10 } });

      await advance(750);
      await advance(999);
      expect(mockTakePictureAsync).toHaveBeenCalledTimes(1);
      await advance(1);
      expect(mockTakePictureAsync).toHaveBeenCalledTimes(2);
    });

    it('pauses with the preview and stops on unmount', async () => {
      const onLightLevel = jest.fn();
      const { ref, view } = await renderLive({ onLightLevel });
      await advance(750);
      expect(onLightLevel).toHaveBeenCalledTimes(1);

      await view.rerender(<CameraPreview ref={ref} onLightLevel={onLightLevel} active={false} />);
      await advance(20000);
      expect(mockTakePictureAsync).toHaveBeenCalledTimes(1);

      await view.unmount();
      await advance(20000);
      expect(mockTakePictureAsync).toHaveBeenCalledTimes(1);
    });

    it('drops a reading that lands after unmount', async () => {
      let resolveCapture: (value: unknown) => void = () => {};
      mockTakePictureAsync.mockImplementation(
        () => new Promise((resolve) => (resolveCapture = resolve))
      );
      const onLightLevel = jest.fn();
      const { view } = await renderLive({ onLightLevel });
      await advance(750);

      await view.unmount();
      await act(async () => resolveCapture(nativePicture(DIM_EXIF)));

      expect(onLightLevel).not.toHaveBeenCalled();
    });

    it('does not meter while the flash or the torch is on', async () => {
      const onLightLevel = jest.fn();
      const { ref, view } = await renderLive({ onLightLevel, flash: 'auto' });
      await advance(10000);
      expect(mockTakePictureAsync).not.toHaveBeenCalled();

      await view.rerender(<CameraPreview ref={ref} onLightLevel={onLightLevel} enableTorch />);
      await advance(10000);
      expect(mockTakePictureAsync).not.toHaveBeenCalled();

      await view.rerender(<CameraPreview ref={ref} onLightLevel={onLightLevel} />);
      await advance(750);
      expect(onLightLevel).toHaveBeenCalledTimes(1);
    });

    it('reports errors and keeps going, but stops for no-exposure-data', async () => {
      const onError = jest.fn();
      mockTakePictureAsync.mockRejectedValueOnce(new Error('busy'));
      mockTakePictureAsync.mockResolvedValue(nativePicture({}));
      await renderLive({ onLightLevel: jest.fn(), lightMeter: { onError, intervalMs: 1000 } });

      await advance(750);
      expect((onError.mock.calls[0][0] as CameraCaptureError).code).toBe('capture-failed');
      await advance(1000);
      expect((onError.mock.calls[1][0] as CameraCaptureError).code).toBe('no-exposure-data');

      await advance(10000);
      expect(mockTakePictureAsync).toHaveBeenCalledTimes(2);
      expect(onError).toHaveBeenCalledTimes(2);
    });
  });
});
