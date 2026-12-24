import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { AudioRecorder } from '../AudioRecorder';
import { ModalsProvider } from '../ModalsManager';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

const mockRecorder = {
  prepareToRecordAsync: jest.fn(() => Promise.resolve()),
  record: jest.fn(),
  pause: jest.fn(),
  stop: jest.fn(() => Promise.resolve()),
  uri: null as string | null,
};
const mockPermission = { granted: false, canAskAgain: true, status: 'undetermined' };
const mockRequestPermission = jest.fn(() => Promise.resolve({ granted: true, canAskAgain: true, status: 'granted' }));

jest.mock('expo-audio', () => ({
  useAudioPlayer: () => ({ play: jest.fn(), pause: jest.fn(), seekTo: jest.fn(), loop: false }),
  useAudioPlayerStatus: () => ({ playing: false, currentTime: 0, duration: 0, didJustFinish: false, isLoaded: true }),
  useAudioRecorder: () => mockRecorder,
  useAudioRecorderState: () => ({ durationMillis: 0, metering: -30 }),
  RecordingPresets: { HIGH_QUALITY: { extension: '.m4a' } },
  getRecordingPermissionsAsync: () => Promise.resolve(mockPermission),
  requestRecordingPermissionsAsync: () => mockRequestPermission(),
  setAudioModeAsync: () => Promise.resolve(),
}));

beforeEach(() => {
  jest.clearAllMocks();
});

describe('AudioRecorder permissionPrompt', () => {
  test('"Agora não" keeps the recorder idle without asking the system; "Permitir" records', async () => {
    await render(
      <ModalsProvider>
        <AudioRecorder permissionPrompt />
      </ModalsProvider>,
    );
    await act(async () => undefined);

    await fireEvent.press(screen.getByRole('button', { name: 'Gravar' }));
    expect(screen.getByText('Acesso ao microfone')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Agora não' }));
    await act(async () => undefined);

    expect(mockRequestPermission).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Gravar' })).toBeEnabled();

    await fireEvent.press(screen.getByRole('button', { name: 'Gravar' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Permitir' }));
    await act(async () => undefined);

    expect(mockRequestPermission).toHaveBeenCalledTimes(1);
    expect(mockRecorder.record).toHaveBeenCalledTimes(1);
  });

  test('without permissionPrompt asks the system on Record', async () => {
    await render(<AudioRecorder />);
    await act(async () => undefined);
    await fireEvent.press(screen.getByRole('button', { name: 'Gravar' }));
    await act(async () => undefined);
    expect(mockRequestPermission).toHaveBeenCalledTimes(1);
  });
});
