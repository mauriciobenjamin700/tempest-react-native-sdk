import { render, screen, waitFor } from '@testing-library/react-native';

import { withLocale } from '../../ui/__testUtils__/i18n';
import { CameraPreview } from '../index';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

const mockCamera = { available: false };

jest.mock('expo-camera', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    get CameraView() {
      return mockCamera.available ? View : undefined;
    },
    Camera: {
      getCameraPermissionsAsync: () => Promise.resolve({ status: 'undetermined', granted: false, canAskAgain: true }),
      requestCameraPermissionsAsync: () => Promise.resolve({ status: 'undetermined', granted: false, canAskAgain: true }),
    },
  };
});

describe('CameraPreview i18n', () => {
  beforeEach(() => {
    mockCamera.available = false;
  });

  it('speaks pt-BR with no provider', async () => {
    await render(<CameraPreview />);
    expect(screen.getByText('Câmera indisponível')).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', <CameraPreview />));
    expect(screen.getByText('Camera unavailable')).toBeTruthy();
    mockCamera.available = true;
    await render(withLocale('en', <CameraPreview />));
    await waitFor(() => expect(screen.getByText('Allow camera')).toBeTruthy());
  });

  it('lets the app catalog override the tempest key', async () => {
    await render(withLocale('es', <CameraPreview />, { es: { 'tempest.cameraPreview.unavailableTitle': 'Cámara no disponible' } }));
    expect(screen.getByText('Cámara no disponible')).toBeTruthy();
  });

  it('gives the locale prop and the label props precedence', async () => {
    await render(withLocale('pt-BR', <CameraPreview locale="en" />));
    expect(screen.getByText('Camera unavailable')).toBeTruthy();
    mockCamera.available = true;
    await render(withLocale('en', <CameraPreview labels={{ allow: 'Liberar' }} />));
    await waitFor(() => expect(screen.getByText('Liberar')).toBeTruthy());
  });
});
