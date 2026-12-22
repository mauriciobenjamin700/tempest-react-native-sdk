import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AppState, Text } from 'react-native';

import { withLocale } from '../../ui/__testUtils__/i18n';
import { BarcodeScanner } from '../index';

type ScanEvent = {
  type: string;
  data: string;
  bounds?: { origin: { x: number; y: number }; size: { width: number; height: number } };
  cornerPoints?: { x: number; y: number }[];
};

let mockCameraProps: Record<string, unknown> = {};
const mockCameraState = { available: true };

jest.mock('expo-camera', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  function MockCameraView(props: Record<string, unknown>) {
    mockCameraProps = props;
    return React.createElement(View, { testID: 'camera' });
  }
  const granted = () => Promise.resolve({ status: 'granted', granted: true, canAskAgain: true });
  return {
    get CameraView() {
      return mockCameraState.available ? MockCameraView : undefined;
    },
    Camera: { getCameraPermissionsAsync: granted, requestCameraPermissionsAsync: granted },
  };
});

async function scan(event: ScanEvent): Promise<void> {
  await act(async () => {
    (mockCameraProps.onBarcodeScanned as (event: ScanEvent) => void)(event);
  });
}

describe('BarcodeScanner', () => {
  let now = 10_000;

  beforeEach(() => {
    mockCameraProps = {};
    mockCameraState.available = true;
    jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: jest.fn() } as never);
    jest.spyOn(Date, 'now').mockImplementation(() => now);
  });

  afterEach(() => jest.restoreAllMocks());

  test('keeps the scanner settings stable across reads and inline formats arrays', async () => {
    const onScan = jest.fn();
    const view = await render(<BarcodeScanner formats={['qr_code']} onScan={onScan} />);
    await waitFor(() => expect(screen.getByTestId('camera')).toBeTruthy());
    const initial = mockCameraProps.barcodeScannerSettings;
    await scan({ type: 'qr', data: 'abc' });
    expect(screen.getByText('Código lido: abc')).toBeTruthy();
    expect(mockCameraProps.barcodeScannerSettings).toBe(initial);
    await view.rerender(<BarcodeScanner formats={['qr_code']} onScan={onScan} />);
    expect(mockCameraProps.barcodeScannerSettings).toBe(initial);
    await view.rerender(<BarcodeScanner formats={['ean_13']} onScan={onScan} />);
    expect(mockCameraProps.barcodeScannerSettings).toEqual({ barcodeTypes: ['ean13'] });
  });

  test('maps formats, normalises reads and suppresses repeats', async () => {
    const onScan = jest.fn();
    await render(<BarcodeScanner formats={['qr_code', 'ean_13']} onScan={onScan} />);
    await waitFor(() => expect(screen.getByTestId('camera')).toBeTruthy());
    expect(mockCameraProps.barcodeScannerSettings).toEqual({ barcodeTypes: ['qr', 'ean13'] });
    expect(screen.getByText('Aponte a câmera para o código.')).toBeTruthy();

    await scan({
      type: 'ean13',
      data: '789',
      bounds: { origin: { x: 1, y: 2 }, size: { width: 3, height: 4 } },
      cornerPoints: [{ x: 1, y: 2 }],
    });
    expect(onScan).toHaveBeenLastCalledWith({
      rawValue: '789',
      format: 'ean_13',
      boundingBox: { x: 1, y: 2, width: 3, height: 4 },
      cornerPoints: [{ x: 1, y: 2 }],
    });
    expect(screen.getByText('Código lido: 789')).toBeTruthy();

    now += 1_000;
    await scan({ type: 'ean13', data: '789' });
    expect(onScan).toHaveBeenCalledTimes(1);

    now += 2_000;
    await scan({ type: 'qr', data: '789' });
    expect(onScan).toHaveBeenCalledTimes(2);
    expect(onScan).toHaveBeenLastCalledWith({ rawValue: '789', format: 'qr_code', boundingBox: null, cornerPoints: [] });
  });

  test('toggles the torch and stops reading while paused', async () => {
    const onScan = jest.fn();
    const view = await render(<BarcodeScanner locale="en" onScan={onScan} />);
    await waitFor(() => expect(screen.getByTestId('camera')).toBeTruthy());
    expect(mockCameraProps.enableTorch).toBe(false);
    await fireEvent.press(screen.getByRole('switch', { name: 'Turn torch on' }));
    expect(mockCameraProps.enableTorch).toBe(true);
    expect(screen.getByRole('switch', { name: 'Turn torch off' })).toBeChecked();

    await view.rerender(<BarcodeScanner locale="en" paused onScan={onScan} />);
    expect(screen.getByText('Scanning paused')).toBeTruthy();
    expect(mockCameraProps.onBarcodeScanned).toBeUndefined();
  });

  test('renders the unsupported slot without a camera', async () => {
    mockCameraState.available = false;
    await render(<BarcodeScanner onScan={jest.fn()} torch={false} unsupported={<Text>Digite o código</Text>} />);
    expect(screen.getByText('Digite o código')).toBeTruthy();
    expect(screen.queryByRole('switch')).toBeNull();
  });
});

describe('BarcodeScanner i18n', () => {
  beforeEach(() => {
    mockCameraState.available = true;
    jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: jest.fn() } as never);
  });

  afterEach(() => jest.restoreAllMocks());

  test('speaks pt-BR with no provider and English under an en provider', async () => {
    await render(<BarcodeScanner onScan={jest.fn()} />);
    await waitFor(() => expect(screen.getByText('Aponte a câmera para o código.')).toBeTruthy());
    await render(withLocale('en', <BarcodeScanner onScan={jest.fn()} />));
    await waitFor(() => expect(screen.getByText('Point the camera at the code.')).toBeTruthy());
    expect(screen.getByRole('switch', { name: 'Turn torch on' })).toBeTruthy();
  });

  test('lets the catalog, the locale prop and the labels win in that order', async () => {
    await render(withLocale('es', <BarcodeScanner onScan={jest.fn()} />, { es: { 'tempest.barcodeScanner.hint': 'Apunta al código.' } }));
    await waitFor(() => expect(screen.getByText('Apunta al código.')).toBeTruthy());
    await render(withLocale('pt-BR', <BarcodeScanner onScan={jest.fn()} locale="en" />));
    await waitFor(() => expect(screen.getByText('Point the camera at the code.')).toBeTruthy());
    await render(withLocale('en', <BarcodeScanner onScan={jest.fn()} labels={{ hint: 'Mire no código' }} />));
    await waitFor(() => expect(screen.getByText('Mire no código')).toBeTruthy());
  });

  test('hands the locale prop to the camera permission states', async () => {
    mockCameraState.available = false;
    await render(<BarcodeScanner onScan={jest.fn()} locale="en" />);
    expect(screen.getByText('Camera unavailable')).toBeTruthy();
  });
});
