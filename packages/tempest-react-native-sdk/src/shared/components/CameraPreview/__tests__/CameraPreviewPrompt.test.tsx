import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ModalsProvider } from '../../ui/ModalsManager';
import { CameraPreview } from '../index';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

const mockGet = jest.fn();
const mockRequest = jest.fn();

jest.mock('expo-camera', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    CameraView: View,
    Camera: {
      getCameraPermissionsAsync: () => mockGet(),
      requestCameraPermissionsAsync: () => mockRequest(),
    },
  };
});

beforeEach(() => {
  mockGet.mockReset();
  mockRequest.mockReset();
  mockGet.mockResolvedValue({ status: 'undetermined', granted: false, canAskAgain: true });
  mockRequest.mockResolvedValue({ status: 'granted', granted: true, canAskAgain: true });
});

describe('CameraPreview permissionPrompt', () => {
  it('opens the prompt from the gate and asks the system only after "Permitir"', async () => {
    await render(
      <ModalsProvider>
        <CameraPreview permissionPrompt={{ title: 'Escanear o QR' }} />
      </ModalsProvider>,
    );
    await waitFor(() => expect(screen.getByRole('button', { name: 'Permitir câmera' })).toBeTruthy());

    await fireEvent.press(screen.getByRole('button', { name: 'Permitir câmera' }));
    expect(screen.getByText('Escanear o QR')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Agora não' }));
    await act(async () => undefined);
    expect(mockRequest).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Permitir câmera' }));
    mockGet.mockResolvedValue({ status: 'granted', granted: true, canAskAgain: true });
    await fireEvent.press(screen.getByRole('button', { name: 'Permitir' }));
    await waitFor(() => expect(screen.getByTestId('camera-preview-view')).toBeTruthy());
    expect(mockRequest).toHaveBeenCalledTimes(1);
  });
});
