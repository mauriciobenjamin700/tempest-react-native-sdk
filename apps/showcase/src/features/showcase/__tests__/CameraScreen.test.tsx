import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { BackHandler, StyleSheet } from 'react-native';

import { TempestProvider, createMemoryStorage, darkTheme, lightTheme } from 'tempest-react-native-sdk';
import { CameraScreen } from '../screens/CameraScreen';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockCanGoBack = jest.fn(() => true);

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    back: mockBack,
    replace: mockReplace,
    canGoBack: mockCanGoBack,
  }),
}));

jest.mock('expo-status-bar', () => ({
  StatusBar: () => null,
}));

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }: { children: unknown }) => children,
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 24, right: 0, bottom: 16, left: 0 }),
  };
});

const mockGetCameraPermissionsAsync = jest.fn();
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

  return {
    CameraView: MockCameraView,
    Camera: {
      getCameraPermissionsAsync: () => mockGetCameraPermissionsAsync(),
      requestCameraPermissionsAsync: () => mockGetCameraPermissionsAsync(),
    },
  };
});

const mockMeasurePhotoLuminance = jest.fn<Promise<number>, [string]>();

jest.mock('tempest-react-native-sdk/imaging', () => ({
  measurePhotoLuminance: (uri: string) => mockMeasurePhotoLuminance(uri),
}));

jest.mock('@solar-icons/react-native/bold/close', () => ({ CloseIcon: () => null }));
jest.mock('@solar-icons/react-native/bold/bolt', () => ({ BoltIcon: () => null }));
jest.mock('@solar-icons/react-native/bold/camera-rotate', () => ({
  CameraRotateIcon: () => null,
}));
jest.mock('@solar-icons/react-native/bold/qr-code', () => ({ QrCodeIcon: () => null }));

function renderCamera() {
  return render(
    <TempestProvider storage={createMemoryStorage()}>
      <CameraScreen />
    </TempestProvider>,
  );
}

async function waitReady() {
  await waitFor(() => expect(screen.getByTestId('camera-preview-view')).toBeTruthy());
  await act(async () => {
    (lastCameraViewProps?.onCameraReady as () => void)();
  });
}

describe('CameraScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    lastCameraViewProps = null;
    mockCanGoBack.mockReturnValue(true);
    mockGetCameraPermissionsAsync.mockResolvedValue({
      status: 'granted',
      granted: true,
      canAskAgain: true,
    });
    mockTakePictureAsync.mockResolvedValue({
      uri: 'file:///cache/photo-1.jpg',
      width: 1200,
      height: 1600,
    });
    mockMeasurePhotoLuminance.mockResolvedValue(120);
  });

  it('opens photo review after capture and warns when luminance is low (40)', async () => {
    mockMeasurePhotoLuminance.mockResolvedValue(40);
    await renderCamera();
    await waitReady();

    await fireEvent.press(screen.getByLabelText('Tirar foto'));

    expect(
      await screen.findByText('Foto escura (40 de 255). Procure mais luz e tire outra.'),
    ).toBeTruthy();
    expect(screen.getByText('1200 × 1600')).toBeTruthy();
    const review = screen.getByTestId('camera-photo-review');
    expect(review.props.accessibilityViewIsModal).toBe(true);
    expect(review.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
        }),
      ]),
    );
  });

  it('shows good light feedback when luminance is acceptable (120)', async () => {
    mockMeasurePhotoLuminance.mockResolvedValue(120);
    await renderCamera();
    await waitReady();

    await fireEvent.press(screen.getByLabelText('Tirar foto'));

    expect(await screen.findByText('Luz boa (120 de 255)')).toBeTruthy();
  });

  it('keeps photo usable when luminance measurement fails', async () => {
    mockMeasurePhotoLuminance.mockRejectedValue(new Error('decode failed'));
    await renderCamera();
    await waitReady();

    await fireEvent.press(screen.getByLabelText('Tirar foto'));

    expect(await screen.findByText('Não foi possível medir a luz.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Usar foto'));
    expect(await screen.findByLabelText('Ver última foto')).toBeTruthy();
  });

  it('guards against double-tap on shutter so takePictureAsync runs once', async () => {
    let resolveCapture: (val: unknown) => void = () => {};
    mockTakePictureAsync.mockImplementation(
      () => new Promise((resolve) => (resolveCapture = resolve)),
    );
    await renderCamera();
    await waitReady();

    const shutter = screen.getByLabelText('Tirar foto');
    await fireEvent.press(shutter);
    await fireEvent.press(shutter);

    await waitFor(() => expect(mockTakePictureAsync).toHaveBeenCalledTimes(1));
    await act(async () => {
      resolveCapture({ uri: 'file:///cache/photo-1.jpg', width: 800, height: 600 });
    });
    expect(await screen.findByText('Luz boa (120 de 255)')).toBeTruthy();
    expect(mockTakePictureAsync).toHaveBeenCalledTimes(1);
  });

  it('discards stale luminance result when retaking photo before measurement finishes', async () => {
    let resolveFirst: (val: number) => void = () => {};
    let resolveSecond: (val: number) => void = () => {};
    mockMeasurePhotoLuminance
      .mockImplementationOnce(() => new Promise((resolve) => (resolveFirst = resolve)))
      .mockImplementationOnce(() => new Promise((resolve) => (resolveSecond = resolve)));
    mockTakePictureAsync
      .mockResolvedValueOnce({ uri: 'file:///cache/photo-1.jpg', width: 800, height: 600 })
      .mockResolvedValueOnce({ uri: 'file:///cache/photo-2.jpg', width: 800, height: 600 });

    await renderCamera();
    await waitReady();

    await fireEvent.press(screen.getByLabelText('Tirar foto'));
    expect(await screen.findByText('Medindo a luz...')).toBeTruthy();

    await fireEvent.press(screen.getByText('Tirar outra'));
    await waitReady();
    await fireEvent.press(screen.getByLabelText('Tirar foto'));
    expect(await screen.findByText('Medindo a luz...')).toBeTruthy();

    await act(async () => {
      resolveFirst(30);
    });
    expect(screen.queryByText(/30 de 255/)).toBeNull();

    await act(async () => {
      resolveSecond(140);
    });
    expect(await screen.findByText('Luz boa (140 de 255)')).toBeTruthy();
  });

  it('cycles flash through off, on and auto, and toggles camera facing', async () => {
    await renderCamera();
    await waitReady();

    expect(lastCameraViewProps?.flash).toBe('off');
    expect(lastCameraViewProps?.facing).toBe('back');

    await fireEvent.press(screen.getByLabelText('Flash: desligado'));
    expect(screen.getByLabelText('Flash: ligado')).toBeTruthy();
    expect(lastCameraViewProps?.flash).toBe('on');

    await fireEvent.press(screen.getByLabelText('Flash: ligado'));
    expect(screen.getByLabelText('Flash: automático')).toBeTruthy();
    expect(lastCameraViewProps?.flash).toBe('auto');

    await fireEvent.press(screen.getByLabelText('Flash: automático'));
    expect(screen.getByLabelText('Flash: desligado')).toBeTruthy();
    expect(lastCameraViewProps?.flash).toBe('off');

    await fireEvent.press(screen.getByLabelText('Virar câmera'));
    expect(lastCameraViewProps?.facing).toBe('front');
  });

  it('hides shutter and flash and shows scanned QR code in QR mode', async () => {
    await renderCamera();
    await waitReady();

    await fireEvent.press(screen.getByText('QR'));
    expect(screen.queryByLabelText('Tirar foto')).toBeNull();
    expect(screen.queryByLabelText(/^Flash/)).toBeNull();
    expect(screen.getByText('Aponte para um QR')).toBeTruthy();

    await act(async () => {
      (lastCameraViewProps?.onBarcodeScanned as (res: { type: string; data: string }) => void)({
        type: 'qr',
        data: 'https://tempest.example/qr',
      });
    });
    expect(await screen.findByText('https://tempest.example/qr')).toBeTruthy();

    await fireEvent.press(screen.getByText('Ler outro'));
    expect(screen.queryByText('https://tempest.example/qr')).toBeNull();
  });

  it('disables flip camera while a capture is in flight', async () => {
    let resolveCapture: (val: unknown) => void = () => {};
    mockTakePictureAsync.mockImplementation(
      () => new Promise((resolve) => (resolveCapture = resolve)),
    );
    await renderCamera();
    await waitReady();

    await fireEvent.press(screen.getByLabelText('Tirar foto'));
    await waitFor(() => expect(mockTakePictureAsync).toHaveBeenCalledTimes(1));

    const flip = screen.getByLabelText('Virar câmera');
    expect(flip.props.accessibilityState?.disabled).toBe(true);
    await fireEvent.press(flip);
    expect(lastCameraViewProps?.facing).toBe('back');

    await act(async () => {
      resolveCapture({ uri: 'file:///cache/photo-1.jpg', width: 800, height: 600 });
    });
    expect(await screen.findByTestId('camera-photo-review')).toBeTruthy();
  });

  it('shows PT-BR message when shutter is pressed without permission', async () => {
    mockGetCameraPermissionsAsync.mockResolvedValue({
      status: 'denied',
      granted: false,
      canAskAgain: true,
    });
    await renderCamera();
    await waitFor(() => expect(screen.getByText('Permitir câmera')).toBeTruthy());

    await fireEvent.press(screen.getByLabelText('Tirar foto'));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Permita o uso da câmera para tirar fotos.');
  });

  it('shows PT-BR message for not-ready error', async () => {
    await renderCamera();
    await waitFor(() => expect(screen.getByTestId('camera-preview-view')).toBeTruthy());

    await fireEvent.press(screen.getByLabelText('Tirar foto'));

    expect(
      await screen.findByText('A câmera ainda está abrindo. Tente de novo.'),
    ).toBeTruthy();
  });

  it('uses router.replace when closing without navigation history', async () => {
    mockCanGoBack.mockReturnValue(false);
    await renderCamera();

    await fireEvent.press(screen.getByLabelText('Fechar câmera'));

    expect(mockReplace).toHaveBeenCalledWith('/(tabs)');
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('handles Android back button in review as retake', async () => {
    let handler: (() => boolean) | undefined;
    const spy = jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, cb) => {
      handler = cb as () => boolean;
      return { remove: jest.fn() };
    });

    await renderCamera();
    await waitReady();
    await fireEvent.press(screen.getByLabelText('Tirar foto'));
    expect(await screen.findByText('Tirar outra')).toBeTruthy();

    await act(async () => {
      expect(handler?.()).toBe(true);
    });
    expect(screen.queryByText('Tirar outra')).toBeNull();
    spy.mockRestore();
  });
});

describe('CameraScreen theme', () => {
  it('renders the camera gate texts with the dark theme over the black screen in a light app', async () => {
    mockGetCameraPermissionsAsync.mockReturnValue(new Promise(() => undefined));
    await renderCamera();
    const checking = await screen.findByText('Verificando câmera...');
    const color = StyleSheet.flatten(checking.props.style).color;
    expect(Object.values(lightTheme.colors)).not.toContain(color);
    expect(Object.values(darkTheme.colors)).toContain(color);
  });
});
