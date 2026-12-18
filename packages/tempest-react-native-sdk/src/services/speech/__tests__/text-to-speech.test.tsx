import { act, renderHook } from '@testing-library/react-native';

import { getSpeechVoices, pauseSpeaking, speak, stopSpeaking } from '../text-to-speech';
import { useTextToSpeech } from '../../../shared/hooks/useTextToSpeech';

jest.mock('expo-speech', () => ({
  maxSpeechInputLength: 5,
  speak: jest.fn(),
  stop: jest.fn(async () => undefined),
  pause: jest.fn(async () => undefined),
  resume: jest.fn(async () => undefined),
  isSpeakingAsync: jest.fn(async () => false),
  getAvailableVoicesAsync: jest.fn(async () => [
    { identifier: 'a', language: 'pt-BR', name: 'Luciana', quality: 'Default' },
    { identifier: 'b', language: 'en_US', name: 'Samantha', quality: 'Default' },
  ]),
}));

const Speech = jest.requireMock('expo-speech') as Record<string, jest.Mock>;

beforeEach(() => jest.clearAllMocks());

describe('text-to-speech', () => {
  it('cuts text at the platform limit and forwards options', () => {
    speak('Olá mundo', { language: 'pt-BR', rate: 1.2 });
    expect(Speech.speak).toHaveBeenCalledWith('Olá m', { language: 'pt-BR', rate: 1.2 });
  });

  it('filters voices by language prefix, tolerating underscores', async () => {
    expect((await getSpeechVoices('pt')).map((voice) => voice.identifier)).toEqual(['a']);
    expect((await getSpeechVoices('en-us')).map((voice) => voice.identifier)).toEqual(['b']);
    expect(await getSpeechVoices()).toHaveLength(2);
  });

  it('stops and pauses through expo-speech on iOS', async () => {
    await stopSpeaking();
    await pauseSpeaking();
    expect(Speech.stop).toHaveBeenCalled();
    expect(Speech.pause).toHaveBeenCalled();
  });
});

describe('useTextToSpeech', () => {
  it('tracks speaking, paused and done', async () => {
    const onDone = jest.fn();
    const { result, unmount } = await renderHook(() => useTextToSpeech({ language: 'pt-BR' }));
    await act(async () => result.current.speak('Oi', { onDone }));
    expect(result.current.status).toBe('speaking');
    expect(Speech.speak).toHaveBeenCalledWith('Oi', expect.objectContaining({ language: 'pt-BR' }));

    await act(async () => result.current.pause());
    expect(result.current.status).toBe('paused');
    await act(async () => result.current.resume());
    expect(result.current.status).toBe('speaking');

    const options = Speech.speak.mock.calls[0][1] as { onDone: () => void };
    await act(async () => options.onDone());
    expect(result.current.status).toBe('idle');
    expect(onDone).toHaveBeenCalled();

    await unmount();
    expect(Speech.stop).toHaveBeenCalled();
  });

  it('surfaces engine errors', async () => {
    const { result } = await renderHook(() => useTextToSpeech());
    await act(async () => result.current.speak('x'));
    const options = Speech.speak.mock.calls[0][1] as { onError: (error: Error) => void };
    await act(async () => options.onError(new Error('no engine')));
    expect(result.current.error?.message).toBe('no engine');
    expect(result.current.speaking).toBe(false);
  });
});
