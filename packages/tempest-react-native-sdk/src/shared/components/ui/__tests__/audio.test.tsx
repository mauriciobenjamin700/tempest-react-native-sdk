import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { AudioPlayer } from '../AudioPlayer';
import { AudioRecorder } from '../AudioRecorder';
import { withLocale } from '../__testUtils__/i18n';

const mockPlayer = {
  play: jest.fn(),
  pause: jest.fn(),
  seekTo: jest.fn(() => Promise.resolve()),
  loop: false,
};
const mockStatus = {
  playing: false,
  currentTime: 0,
  duration: 0,
  didJustFinish: false,
  isLoaded: true,
};
const mockLifecycle = { released: false, stopsOnLiveRecorder: 0 };
const mockRecorder = {
  prepareToRecordAsync: jest.fn(() => Promise.resolve()),
  record: jest.fn(),
  pause: jest.fn(),
  stop: jest.fn(() => {
    if (mockLifecycle.released) {
      return Promise.reject(new Error('released'));
    }
    mockLifecycle.stopsOnLiveRecorder += 1;
    return Promise.resolve();
  }),
  uri: 'file:///cache/note.m4a' as string | null,
};
const mockRequestPermission = jest.fn(() => Promise.resolve(mockPermission));
const mockRecorderState = { durationMillis: 0, metering: -30 as number | undefined };
const mockSetAudioMode = jest.fn((_mode: unknown) => Promise.resolve());
const mockPermission = { granted: true, canAskAgain: true, status: 'granted' };

jest.mock('expo-audio', () => ({
  useAudioPlayer: () => mockPlayer,
  useAudioPlayerStatus: () => ({ ...mockStatus }),
  useAudioRecorder: () => {
    const { useEffect } = jest.requireActual<typeof import('react')>('react');
    useEffect(
      () => () => {
        void Promise.resolve().then(() => {
          mockLifecycle.released = true;
        });
      },
      [],
    );
    return mockRecorder;
  },
  useAudioRecorderState: () => ({ ...mockRecorderState }),
  RecordingPresets: { HIGH_QUALITY: { extension: '.m4a' } },
  getRecordingPermissionsAsync: () => Promise.resolve(mockPermission),
  requestRecordingPermissionsAsync: () => mockRequestPermission(),
  setAudioModeAsync: (mode: unknown) => mockSetAudioMode(mode),
}));

beforeEach(() => {
  jest.clearAllMocks();
  Object.assign(mockStatus, { playing: false, currentTime: 0, duration: 0, didJustFinish: false });
  Object.assign(mockRecorderState, { durationMillis: 0, metering: -30 });
  Object.assign(mockPermission, { granted: true, canAskAgain: true });
  mockRecorder.uri = 'file:///cache/note.m4a';
  Object.assign(mockLifecycle, { released: false, stopsOnLiveRecorder: 0 });
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe('AudioPlayer', () => {
  test('plays, pauses and shows the caller duration', async () => {
    const view = await render(<AudioPlayer src="https://a.b/x.mp3" durationMs={65_000} />);
    expect(screen.getByText('1:05')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Tocar' }));
    expect(mockPlayer.play).toHaveBeenCalledTimes(1);

    mockStatus.playing = true;
    mockStatus.currentTime = 7;
    await view.rerender(<AudioPlayer src="https://a.b/x.mp3" durationMs={65_000} />);
    expect(screen.getByText('0:07')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Pausar' }));
    expect(mockPlayer.pause).toHaveBeenCalledTimes(1);
  });

  test('seeks through the adjustable seek bar and applies loop', async () => {
    await render(<AudioPlayer src="x.mp3" durationMs={60_000} loop locale="en" />);
    expect(mockPlayer.loop).toBe(true);
    const seek = screen.getByRole('adjustable', { name: 'Seek' });
    await fireEvent(seek, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(mockPlayer.seekTo).toHaveBeenCalledWith(5);
  });

  test('fires onEnded when playback finishes and autoPlays once', async () => {
    const onEnded = jest.fn();
    mockStatus.didJustFinish = true;
    await render(<AudioPlayer src="x.mp3" autoPlay onEnded={onEnded} />);
    expect(onEnded).toHaveBeenCalledTimes(1);
    expect(mockPlayer.play).toHaveBeenCalledTimes(1);
  });

  test('fires onEnded once per finish even when the parent re-renders with a new inline callback', async () => {
    const calls: number[] = [];
    mockStatus.didJustFinish = true;
    const view = await render(<AudioPlayer src="x.mp3" onEnded={() => calls.push(1)} />);
    await view.rerender(<AudioPlayer src="x.mp3" onEnded={() => calls.push(2)} />);
    await view.rerender(<AudioPlayer src="x.mp3" onEnded={() => calls.push(3)} />);
    expect(calls).toEqual([1]);
    expect(mockPlayer.seekTo).toHaveBeenCalledTimes(1);

    mockStatus.didJustFinish = false;
    await view.rerender(<AudioPlayer src="x.mp3" onEnded={() => calls.push(4)} />);
    mockStatus.didJustFinish = true;
    await view.rerender(<AudioPlayer src="x.mp3" onEnded={() => calls.push(5)} />);
    expect(calls).toEqual([1, 5]);
  });

  test('disables the transport without a source', async () => {
    await render(<AudioPlayer src={null} />);
    expect(screen.getByRole('button', { name: 'Tocar' })).toBeDisabled();
    expect(screen.getByText('--:--')).toBeTruthy();
  });
});

describe('AudioRecorder', () => {
  test('records, stops and hands the recording over with a review player', async () => {
    const onRecorded = jest.fn();
    const view = await render(<AudioRecorder onRecorded={onRecorded} />);
    expect(screen.getByText('Toque em Gravar para começar.')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Gravar' }));
    await waitFor(() => expect(mockRecorder.record).toHaveBeenCalled());
    expect(await screen.findByText('Gravando')).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Nível do microfone' })).toHaveAccessibilityValue({ now: 50 });

    await fireEvent.press(screen.getByRole('button', { name: 'Pausar' }));
    expect(mockRecorder.pause).toHaveBeenCalled();
    expect(await screen.findByText('Pausado')).toBeTruthy();

    mockRecorderState.durationMillis = 4_000;
    await view.rerender(<AudioRecorder onRecorded={onRecorded} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Parar' }));
    expect(onRecorded).toHaveBeenCalledWith({
      uri: 'file:///cache/note.m4a',
      mimeType: 'audio/mp4',
      durationMs: 4_000,
    });
    expect(screen.getByRole('button', { name: 'Gravar de novo' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tocar' })).toBeTruthy();
  });

  test('stops by itself at maxDurationMs', async () => {
    const onRecorded = jest.fn();
    const view = await render(<AudioRecorder maxDurationMs={1_000} onRecorded={onRecorded} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Gravar' }));
    await screen.findByText('Gravando');
    mockRecorderState.durationMillis = 1_000;
    await view.rerender(<AudioRecorder maxDurationMs={1_000} onRecorded={onRecorded} />);
    await waitFor(() => expect(onRecorded).toHaveBeenCalledTimes(1));
    expect(mockRecorder.stop).toHaveBeenCalledTimes(1);
  });

  test('stops the recording and restores the audio mode when unmounted mid-recording', async () => {
    const view = await render(<AudioRecorder />);
    await fireEvent.press(screen.getByRole('button', { name: 'Gravar' }));
    await screen.findByText('Gravando');
    mockSetAudioMode.mockClear();
    await view.unmount();
    expect(mockRecorder.stop).toHaveBeenCalledTimes(1);
    expect(mockLifecycle.stopsOnLiveRecorder).toBe(1);
    expect(mockSetAudioMode).toHaveBeenCalledWith({ allowsRecording: false });
  });

  test('bails out without touching the recorder when unmounted during the permission prompt', async () => {
    const onError = jest.fn();
    const prompt = deferred<typeof mockPermission>();
    mockRequestPermission.mockImplementationOnce(() => prompt.promise);
    const view = await render(<AudioRecorder onError={onError} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Gravar' }));
    await view.unmount();
    prompt.resolve(mockPermission);
    await waitFor(() => expect(mockLifecycle.released).toBe(true));
    await Promise.resolve();
    expect(mockRecorder.prepareToRecordAsync).not.toHaveBeenCalled();
    expect(mockRecorder.record).not.toHaveBeenCalled();
    expect(mockSetAudioMode).not.toHaveBeenCalledWith(expect.objectContaining({ allowsRecording: true }));
    expect(onError).not.toHaveBeenCalled();
  });

  test('closes the recording session when unmounted while preparing', async () => {
    const onError = jest.fn();
    const preparing = deferred<void>();
    mockRecorder.prepareToRecordAsync.mockImplementationOnce(() => preparing.promise);
    const view = await render(<AudioRecorder onError={onError} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Gravar' }));
    await waitFor(() => expect(mockRecorder.prepareToRecordAsync).toHaveBeenCalled());
    await view.unmount();
    preparing.resolve();
    await waitFor(() => expect(mockSetAudioMode).toHaveBeenLastCalledWith({ allowsRecording: false }));
    expect(mockRecorder.record).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  test('leaves the audio mode alone when unmounted while idle', async () => {
    const view = await render(<AudioRecorder />);
    await view.unmount();
    expect(mockRecorder.stop).not.toHaveBeenCalled();
    expect(mockSetAudioMode).not.toHaveBeenCalled();
  });

  test('forwards pause and resume failures to onError', async () => {
    const onError = jest.fn();
    await render(<AudioRecorder onError={onError} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Gravar' }));
    await screen.findByText('Gravando');
    const failure = new Error('pause');
    mockRecorder.pause.mockImplementationOnce(() => {
      throw failure;
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Pausar' }));
    expect(onError).toHaveBeenCalledWith(failure);
    expect(screen.getByText('Gravando')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Pausar' }));
    await screen.findByText('Pausado');
    const resumeFailure = new Error('resume');
    mockRecorder.record.mockImplementationOnce(() => {
      throw resumeFailure;
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
    expect(onError).toHaveBeenCalledWith(resumeFailure);
    expect(screen.getByText('Pausado')).toBeTruthy();
  });

  test('explains a blocked microphone and disables Record', async () => {
    Object.assign(mockPermission, { granted: false, canAskAgain: false });
    await render(<AudioRecorder locale="en" />);
    expect(await screen.findByText('Microphone access blocked. Allow it in the device settings.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Record' })).toBeDisabled();
  });
});

describe('AudioPlayer and AudioRecorder i18n', () => {
  test('speak pt-BR with no provider', async () => {
    await render(<AudioPlayer src="file:///a.m4a" />);
    expect(screen.getByRole('button', { name: 'Tocar' })).toBeTruthy();
    await render(<AudioRecorder />);
    expect(screen.getByRole('button', { name: 'Gravar' })).toBeTruthy();
  });

  test('read the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', <AudioPlayer src="file:///a.m4a" />));
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
    await render(withLocale('en', <AudioRecorder />));
    expect(screen.getByRole('button', { name: 'Record' })).toBeTruthy();
    expect(screen.getByText('Press Record to start.')).toBeTruthy();
  });

  test('let the app catalog override the tempest keys', async () => {
    await render(withLocale('es', <AudioPlayer src="file:///a.m4a" />, { es: { 'tempest.audioPlayer.play': 'Reproducir' } }));
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeTruthy();
  });

  test('give the locale prop and the labels precedence', async () => {
    await render(withLocale('pt-BR', <AudioRecorder locale="en" />));
    expect(screen.getByRole('button', { name: 'Record' })).toBeTruthy();
    await render(withLocale('en', <AudioPlayer src="file:///a.m4a" labels={{ play: 'Ouvir' }} />));
    expect(screen.getByRole('button', { name: 'Ouvir' })).toBeTruthy();
  });
});
