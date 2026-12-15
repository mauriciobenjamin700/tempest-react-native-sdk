import 'react-native-gesture-handler/jestSetup';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppState, Image } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { FilesShareDemo } from '../components/demos/FilesShareDemo';
import { MediaCaptureDemo } from '../components/demos/MediaCaptureDemo';

jest.mock('expo-audio', () => {
  const player = { play: jest.fn(), pause: jest.fn(), seekTo: jest.fn(() => Promise.resolve()), loop: false };
  const recorder = { prepareToRecordAsync: jest.fn(), record: jest.fn(), pause: jest.fn(), stop: jest.fn(), uri: null };
  const status = { playing: false, currentTime: 0, duration: 0, didJustFinish: false, isLoaded: false };
  return {
    useAudioPlayer: () => player,
    useAudioPlayerStatus: () => status,
    useAudioRecorder: () => recorder,
    useAudioRecorderState: () => ({ durationMillis: 0 }),
    RecordingPresets: { HIGH_QUALITY: {} },
    getRecordingPermissionsAsync: () => Promise.resolve({ granted: true, canAskAgain: true }),
  };
});

jest.mock('expo-video', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const player = { play: jest.fn(), pause: jest.fn(), addListener: () => ({ remove: jest.fn() }) };
  return { useVideoPlayer: () => player, VideoView: View };
});

jest.mock('expo-camera', () => ({ CameraView: undefined }));

describe('media showcase demos', () => {
  beforeEach(() => {
    jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: jest.fn() } as never);
    jest.spyOn(Image, 'getSize').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  test('renders the media & barcode playground and opens the scanner fallback', async () => {
    await render(<MediaCaptureDemo />);
    expect(screen.getByTestId('playground-media-capture')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Tocar' })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Gravar' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir BarcodeScanner' }));
    expect(screen.getByText('Câmera indisponível: digite o código.')).toBeTruthy();
  });

  test('renders the files, signature and share playground', async () => {
    await render(<FilesShareDemo />, { wrapper: GestureHandlerRootView });
    expect(screen.getByTestId('playground-files-share')).toBeTruthy();
    expect(screen.getByText('Anexos')).toBeTruthy();
    expect(screen.getByLabelText('Área de recorte')).toBeTruthy();
    expect(screen.getByLabelText('Assinatura')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copiar link' })).toBeTruthy();
  });
});
