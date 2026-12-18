import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { AppState, type AppStateStatus, Linking, Text, View } from 'react-native';

import { CameraPreview } from '../index';

type MockPermissionResponse = {
  status: string;
  granted: boolean;
  canAskAgain: boolean;
};

const mockGetCameraPermissionsAsync = jest.fn<Promise<MockPermissionResponse>, []>();
const mockRequestCameraPermissionsAsync = jest.fn<
  Promise<MockPermissionResponse>,
  []
>();

const mockCameraModuleState = {
  available: true,
  throwOnLoad: false,
};

let lastCameraViewProps: Record<string, unknown> | null = null;

jest.mock('expo-camera', () => {
  const React = require('react');
  const { View: RNView } = require('react-native');

  function MockCameraView(props: Record<string, unknown>) {
    lastCameraViewProps = props;
    return React.createElement(RNView, {
      testID: (props.testID as string) ?? 'mock-camera-view',
      accessibilityLabel: 'camera-view',
    });
  }

  return {
    get CameraView() {
      if (mockCameraModuleState.throwOnLoad) {
        throw new Error('Native module ExpoCamera is unavailable');
      }
      return mockCameraModuleState.available ? MockCameraView : undefined;
    },
    Camera: {
      getCameraPermissionsAsync: () => mockGetCameraPermissionsAsync(),
      requestCameraPermissionsAsync: () => mockRequestCameraPermissionsAsync(),
    },
  };
});

describe('CameraPreview', () => {
  let appStateListener: ((state: AppStateStatus) => void) | null = null;
  let addEventListenerSpy: jest.SpyInstance;
  let openSettingsSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockCameraModuleState.available = true;
    mockCameraModuleState.throwOnLoad = false;
    lastCameraViewProps = null;
    appStateListener = null;

    addEventListenerSpy = jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((_event, listener) => {
        appStateListener = listener as (state: AppStateStatus) => void;
        return { remove: jest.fn() };
      });

    openSettingsSpy = jest
      .spyOn(Linking, 'openSettings')
      .mockResolvedValue(undefined);
  });

  afterEach(() => {
    addEventListenerSpy.mockRestore();
    openSettingsSpy.mockRestore();
    jest.restoreAllMocks();
  });

  it('renders EmptyState fallback without crashing when expo-camera is unavailable', async () => {
    mockCameraModuleState.throwOnLoad = true;

    await render(
      <CameraPreview
        unavailableTitle="Sem suporte à câmera"
        unavailableDescription="Use um dispositivo físico para testar."
      />
    );

    expect(screen.getByText('Sem suporte à câmera')).toBeTruthy();
    expect(
      screen.getByText('Use um dispositivo físico para testar.')
    ).toBeTruthy();
    expect(screen.queryByTestId('camera-preview-view')).toBeNull();
  });

  it('shows permission request gate and activates preview once permission is granted', async () => {
    mockGetCameraPermissionsAsync.mockResolvedValue({
      status: 'undetermined',
      granted: false,
      canAskAgain: true,
    });
    mockRequestCameraPermissionsAsync.mockResolvedValue({
      status: 'granted',
      granted: true,
      canAskAgain: true,
    });

    await render(<CameraPreview />);

    await waitFor(() => {
      expect(screen.getByText('Permitir câmera')).toBeTruthy();
    });
    expect(screen.queryByTestId('camera-preview-view')).toBeNull();

    await fireEvent.press(screen.getByText('Permitir câmera'));

    expect(mockRequestCameraPermissionsAsync).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(screen.getByTestId('camera-preview-view')).toBeTruthy();
    });
  });

  it('shows blocked state and opens device settings when canAskAgain is false', async () => {
    mockGetCameraPermissionsAsync.mockResolvedValue({
      status: 'denied',
      granted: false,
      canAskAgain: false,
    });

    await render(<CameraPreview />);

    await waitFor(() => {
      expect(screen.getByText('Abrir Configurações')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Abrir Configurações'));
    expect(openSettingsSpy).toHaveBeenCalledTimes(1);
  });

  it('renders active CameraView with facing, overlay, and throttled barcode scanning', async () => {
    mockGetCameraPermissionsAsync.mockResolvedValue({
      status: 'granted',
      granted: true,
      canAskAgain: true,
    });

    const onBarcodeScanned = jest.fn();
    let currentTime = 10_000;
    const dateNowSpy = jest.spyOn(Date, 'now').mockImplementation(() => currentTime);

    await render(
      <CameraPreview
        facing="front"
        enableBarcodeScanner
        barcodeTypes={['qr', 'ean13']}
        onBarcodeScanned={onBarcodeScanned}
        overlay={
          <View>
            <Text>Moldura QR</Text>
          </View>
        }
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('camera-preview-view')).toBeTruthy();
    });

    expect(screen.getByText('Moldura QR')).toBeTruthy();
    expect(lastCameraViewProps?.facing).toBe('front');
    expect(lastCameraViewProps?.barcodeScannerSettings).toEqual({
      barcodeTypes: ['qr', 'ean13'],
    });

    const scanHandler = lastCameraViewProps?.onBarcodeScanned as
      | ((event: { type: string; data: string }) => void)
      | undefined;
    expect(scanHandler).toBeDefined();

    await act(async () => {
      scanHandler?.({ type: 'qr', data: 'https://tempest.sdk' });
      // Rapid duplicate within throttle window should be ignored
      currentTime += 200;
      scanHandler?.({ type: 'qr', data: 'https://tempest.sdk' });
    });

    expect(onBarcodeScanned).toHaveBeenCalledTimes(1);
    expect(onBarcodeScanned).toHaveBeenCalledWith({
      type: 'qr',
      data: 'https://tempest.sdk',
    });

    await act(async () => {
      currentTime += 1_000;
      scanHandler?.({ type: 'ean13', data: '7891234567890' });
    });

    expect(onBarcodeScanned).toHaveBeenCalledTimes(2);
    expect(onBarcodeScanned).toHaveBeenLastCalledWith({
      type: 'ean13',
      data: '7891234567890',
    });

    dateNowSpy.mockRestore();
  });

  it('pauses and unmounts CameraView when active is false and remounts when active is true', async () => {
    mockGetCameraPermissionsAsync.mockResolvedValue({
      status: 'granted',
      granted: true,
      canAskAgain: true,
    });

    const { rerender } = await render(
      <CameraPreview active={false} overlay={<Text>Overlay ativo</Text>} />
    );

    await waitFor(() => {
      expect(screen.getByText('Câmera pausada')).toBeTruthy();
    });
    expect(screen.queryByTestId('camera-preview-view')).toBeNull();
    expect(screen.queryByText('Overlay ativo')).toBeNull();

    await rerender(
      <CameraPreview active overlay={<Text>Overlay ativo</Text>} />
    );

    await waitFor(() => {
      expect(screen.getByTestId('camera-preview-view')).toBeTruthy();
    });
    expect(screen.getByText('Overlay ativo')).toBeTruthy();
  });

  it('unmounts CameraView when AppState goes to background and remounts when active again', async () => {
    mockGetCameraPermissionsAsync.mockResolvedValue({
      status: 'granted',
      granted: true,
      canAskAgain: true,
    });

    await render(<CameraPreview active />);

    await waitFor(() => {
      expect(screen.getByTestId('camera-preview-view')).toBeTruthy();
    });

    await act(async () => {
      appStateListener?.('background');
    });

    expect(screen.queryByTestId('camera-preview-view')).toBeNull();
    expect(screen.getByText('Câmera pausada')).toBeTruthy();

    await act(async () => {
      appStateListener?.('active');
    });

    await waitFor(() => {
      expect(screen.getByTestId('camera-preview-view')).toBeTruthy();
    });
  });
  it('keeps the camera available when a later permission check rejects transiently', async () => {
    mockGetCameraPermissionsAsync.mockResolvedValueOnce({
      status: 'granted',
      granted: true,
      canAskAgain: true,
    });

    await render(<CameraPreview active />);

    await waitFor(() => {
      expect(screen.getByTestId('camera-preview-view')).toBeTruthy();
    });

    mockGetCameraPermissionsAsync.mockRejectedValueOnce(
      new Error('transient permission failure')
    );

    await act(async () => {
      appStateListener?.('background');
    });
    await act(async () => {
      appStateListener?.('active');
    });

    expect(mockGetCameraPermissionsAsync).toHaveBeenCalledTimes(2);
    await waitFor(() => {
      expect(screen.getByTestId('camera-preview-view')).toBeTruthy();
    });
    expect(screen.queryByText('Câmera indisponível')).toBeNull();
  });

  it('renders the unavailable fallback when the first permission check rejects', async () => {
    mockGetCameraPermissionsAsync.mockRejectedValueOnce(
      new Error('native module missing')
    );

    await render(<CameraPreview />);

    await waitFor(() => {
      expect(screen.getByText('Câmera indisponível')).toBeTruthy();
    });
  });

  it('renders the unavailable fallback when expo-camera exposes no permission getter', async () => {
    const { Camera } = jest.requireMock<{
      Camera: { getCameraPermissionsAsync?: unknown };
    }>('expo-camera');
    const original = Camera.getCameraPermissionsAsync;
    Camera.getCameraPermissionsAsync = undefined;

    try {
      await render(<CameraPreview />);

      expect(screen.getByText('Câmera indisponível')).toBeTruthy();
      expect(mockGetCameraPermissionsAsync).not.toHaveBeenCalled();
    } finally {
      Camera.getCameraPermissionsAsync = original;
    }
  });
});
