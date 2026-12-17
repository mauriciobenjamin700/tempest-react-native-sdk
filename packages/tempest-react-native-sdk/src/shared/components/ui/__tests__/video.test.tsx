import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { VideoPlayer } from '../VideoPlayer';

type Listener = (payload: Record<string, unknown>) => void;

const mockListeners = new Map<string, Listener>();
const mockAddListener = jest.fn();
const mockEnterFullscreen = jest.fn(() => Promise.resolve());
const mockPlayer = {
  play: jest.fn(),
  pause: jest.fn(),
  loop: false,
  muted: false,
  playbackRate: 1,
  preservesPitch: true,
  currentTime: 0,
  timeUpdateEventInterval: 0,
  addListener: (event: string, listener: Listener) => {
    mockAddListener(event);
    mockListeners.set(event, listener);
    return { remove: () => mockListeners.delete(event) };
  },
};

jest.mock('expo-video', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    useVideoPlayer: () => mockPlayer,
    VideoView: (props: { ref?: unknown }) => {
      React.useImperativeHandle(props.ref as never, () => ({ enterFullscreen: mockEnterFullscreen }));
      return React.createElement(View, { testID: 'video-view' });
    },
  };
});

async function emit(event: string, payload: Record<string, unknown> = {}): Promise<void> {
  await act(async () => {
    mockListeners.get(event)?.(payload);
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockListeners.clear();
  Object.assign(mockPlayer, { loop: false, muted: false, playbackRate: 1, preservesPitch: true, currentTime: 0 });
});

describe('VideoPlayer', () => {
  test('drives play/pause from the player events and shows the loaded duration', async () => {
    await render(<VideoPlayer src="https://cdn/x.mp4" />);
    await emit('sourceLoad', { duration: 90 });
    expect(screen.getByText('0:00 / 1:30')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Tocar' }));
    expect(mockPlayer.play).toHaveBeenCalledTimes(1);
    await emit('playingChange', { isPlaying: true });
    await emit('timeUpdate', { currentTime: 12 });
    expect(screen.getByText('0:12 / 1:30')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Pausar' }));
    expect(mockPlayer.pause).toHaveBeenCalledTimes(1);
  });

  test('seeks, mutes, cycles the rate and opens full screen', async () => {
    const onRateChange = jest.fn();
    await render(<VideoPlayer src="x.mp4" durationMs={60_000} rates={[1, 1.5]} onRateChange={onRateChange} shiftPitch />);
    expect(mockPlayer.preservesPitch).toBe(false);

    await fireEvent(screen.getByRole('adjustable', { name: 'Posição' }), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    expect(mockPlayer.currentTime).toBe(5);

    await fireEvent.press(screen.getByRole('button', { name: 'Silenciar' }));
    expect(mockPlayer.muted).toBe(true);
    expect(screen.getByRole('button', { name: 'Ativar som' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Velocidade: 1×' }));
    expect(onRateChange).toHaveBeenCalledWith(1.5);
    expect(mockPlayer.playbackRate).toBe(1.5);
    expect(screen.getByText('1,5×')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Tela cheia' }));
    expect(mockEnterFullscreen).toHaveBeenCalled();
  });

  test('reports end and errors, and hides optional controls', async () => {
    const onEnded = jest.fn();
    const onError = jest.fn();
    await render(
      <VideoPlayer src="x.mp4" locale="en" rates={[]} fullscreen={false} loop onEnded={onEnded} onError={onError} />
    );
    expect(mockPlayer.loop).toBe(true);
    expect(screen.queryByRole('button', { name: /Speed/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Full screen' })).toBeNull();
    await emit('playToEnd');
    await emit('statusChange', { status: 'error', error: { message: 'decode' } });
    expect(onEnded).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith({ message: 'decode' });
  });

  test('subscribes once and calls the latest inline handlers', async () => {
    const calls: string[] = [];
    const view = await render(<VideoPlayer src="x.mp4" onEnded={() => calls.push('first')} onError={() => undefined} />);
    expect(mockAddListener).toHaveBeenCalledTimes(5);
    await emit('timeUpdate', { currentTime: 1 });
    await emit('timeUpdate', { currentTime: 2 });
    await view.rerender(<VideoPlayer src="x.mp4" onEnded={() => calls.push('second')} onError={() => undefined} />);
    expect(mockAddListener).toHaveBeenCalledTimes(5);
    await emit('playToEnd');
    expect(calls).toEqual(['second']);
  });

  test('shows the poster again and resets the transport when src changes', async () => {
    const posters = () => JSON.stringify(screen.toJSON()).match(/poster\.jpg/g) ?? [];
    const view = await render(<VideoPlayer src="a.mp4" poster="poster.jpg" />);
    expect(posters()).toHaveLength(1);
    await emit('playingChange', { isPlaying: true });
    expect(posters()).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeTruthy();

    await view.rerender(<VideoPlayer src="b.mp4" poster="poster.jpg" />);
    expect(posters()).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Tocar' })).toBeTruthy();
  });

  test('disables the transport without a source', async () => {
    await render(<VideoPlayer src={null} />);
    expect(screen.getByRole('button', { name: 'Tocar' })).toBeDisabled();
  });
});
