import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus, Platform } from 'react-native';
import { Camera } from 'expo-camera';

import {
  DEFAULT_PUSH_TO_TALK_KEY,
  PUSH_TO_TALK_KEYS,
  pushToTalkKeyLabel,
  pushToTalkKeys,
  usePushToTalk,
} from '../usePushToTalk';
import { useMediaDevices } from '../useMediaDevices';
import { useMediaPermission , toMediaPermissionState } from '../useMediaPermission';

jest.mock('expo-camera', () => ({
  Camera: {
    getCameraPermissionsAsync: jest.fn(),
    getMicrophonePermissionsAsync: jest.fn(),
  },
}));

const camera = jest.mocked(Camera);
let appStateListeners: ((state: AppStateStatus) => void)[] = [];

beforeEach(() => {
  jest.clearAllMocks();
  appStateListeners = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    appStateListeners.push(listener as (state: AppStateStatus) => void);
    return { remove: jest.fn() } as never;
  });
  camera.getMicrophonePermissionsAsync.mockResolvedValue({
    status: 'undetermined',
    granted: false,
    canAskAgain: true,
  } as never);
  camera.getCameraPermissionsAsync.mockResolvedValue({
    status: 'granted',
    granted: true,
    canAskAgain: true,
  } as never);
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function emitAppState(state: AppStateStatus): Promise<void> {
  await act(() => appStateListeners.forEach((listener) => listener(state)));
}

describe('useMediaPermission', () => {
  it('reads the state without asking for the device', async () => {
    const { result } = await renderHook(() => useMediaPermission('microphone'));
    await waitFor(() => expect(result.current.state).toBe('prompt'));
    expect(result.current.supported).toBe(true);
    expect(camera.getMicrophonePermissionsAsync).toHaveBeenCalled();
  });

  it('queries the camera when asked', async () => {
    const { result } = await renderHook(() => useMediaPermission('camera'));
    await waitFor(() => expect(result.current.state).toBe('granted'));
    expect(camera.getCameraPermissionsAsync).toHaveBeenCalled();
  });

  it('distinguishes a re-promptable denial from a permanent one', () => {
    expect(toMediaPermissionState({ status: 'denied', granted: false, canAskAgain: true } as never)).toBe(
      'prompt'
    );
    expect(
      toMediaPermissionState({ status: 'denied', granted: false, canAskAgain: false } as never)
    ).toBe('denied');
    expect(toMediaPermissionState(null)).toBe('unknown');
  });

  it('follows a change made in Settings when the app returns', async () => {
    const { result } = await renderHook(() => useMediaPermission('microphone'));
    await waitFor(() => expect(result.current.state).toBe('prompt'));
    camera.getMicrophonePermissionsAsync.mockResolvedValue({
      status: 'denied',
      granted: false,
      canAskAgain: false,
    } as never);
    await emitAppState('active');
    await waitFor(() => expect(result.current.state).toBe('denied'));
  });

  it('reports unknown when the read fails, and re-reads on refresh', async () => {
    camera.getMicrophonePermissionsAsync.mockRejectedValueOnce(new Error('nope'));
    const { result } = await renderHook(() => useMediaPermission('microphone'));
    await waitFor(() => expect(camera.getMicrophonePermissionsAsync).toHaveBeenCalledTimes(1));
    expect(result.current.state).toBe('unknown');
    expect(result.current.supported).toBe(false);
    await act(() => result.current.refresh());
    await waitFor(() => expect(result.current.state).toBe('prompt'));
  });
});

describe('useMediaDevices', () => {
  it('reports unsupported with empty lists on native', async () => {
    const { result } = await renderHook(() => useMediaDevices());
    expect(result.current.supported).toBe(false);
    expect(result.current.devices).toEqual([]);
    expect(result.current.labelsAvailable).toBe(false);
  });

  it('enumerates, splits by kind and re-enumerates on devicechange on the web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const target = new EventTarget();
    const enumerateDevices = jest.fn().mockResolvedValue([
      { deviceId: 'm1', label: 'Mic', kind: 'audioinput', groupId: 'g' },
      { deviceId: 's1', label: '', kind: 'audiooutput', groupId: 'g' },
      { deviceId: 'c1', label: '', kind: 'videoinput', groupId: 'h' },
    ]);
    const mediaDevices = {
      enumerateDevices,
      addEventListener: target.addEventListener.bind(target),
      removeEventListener: target.removeEventListener.bind(target),
    };
    jest.spyOn(globalThis, 'navigator', 'get').mockReturnValue({ mediaDevices } as never);
    const { result } = await renderHook(() => useMediaDevices());
    await waitFor(() => expect(result.current.devices).toHaveLength(3));
    expect(result.current.supported).toBe(true);
    expect(result.current.audioInputs.map((device) => device.deviceId)).toEqual(['m1']);
    expect(result.current.audioOutputs.map((device) => device.deviceId)).toEqual(['s1']);
    expect(result.current.videoInputs.map((device) => device.deviceId)).toEqual(['c1']);
    expect(result.current.labelsAvailable).toBe(true);
    await act(() => {
      target.dispatchEvent(new Event('devicechange'));
    });
    await waitFor(() => expect(enumerateDevices).toHaveBeenCalledTimes(2));
  });
});

describe('usePushToTalk', () => {
  it('fires down once and up once for a press of the talk button', async () => {
    const onDown = jest.fn();
    const onUp = jest.fn();
    const { result } = await renderHook(() => usePushToTalk({ onDown, onUp }));
    await act(() => result.current.onPressIn());
    await act(() => result.current.onPressIn());
    await act(() => result.current.onPressOut());
    await act(() => result.current.onPressOut());
    expect(onDown).toHaveBeenCalledTimes(1);
    expect(onUp).toHaveBeenCalledTimes(1);
  });

  it('releases when the app leaves the foreground or the component unmounts', async () => {
    const onUp = jest.fn();
    const { result, unmount } = await renderHook(() => usePushToTalk({ onDown: jest.fn(), onUp }));
    await act(() => result.current.onPressIn());
    await emitAppState('background');
    expect(onUp).toHaveBeenCalledTimes(1);
    await act(() => result.current.onPressIn());
    await unmount();
    expect(onUp).toHaveBeenCalledTimes(2);
  });

  it('does nothing while disabled, and releases when turned off', async () => {
    const onDown = jest.fn();
    const onUp = jest.fn();
    const { result, rerender } = await renderHook(
      ({ enabled }: { enabled: boolean }) => usePushToTalk({ onDown, onUp, enabled }),
      { initialProps: { enabled: true } }
    );
    await act(() => result.current.onPressIn());
    await rerender({ enabled: false });
    expect(onUp).toHaveBeenCalledTimes(1);
    await act(() => result.current.onPressIn());
    expect(onDown).toHaveBeenCalledTimes(1);
  });

  it('binds the keyboard on the web, ignoring auto-repeat and other keys', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const target = new EventTarget();
    jest.replaceProperty(globalThis, 'window', {
      addEventListener: target.addEventListener.bind(target),
      removeEventListener: target.removeEventListener.bind(target),
    } as never);
    const key = (type: string, code: string, repeat = false) =>
      act(() => {
        target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { code, repeat }));
      });
    const onDown = jest.fn();
    const onUp = jest.fn();
    await renderHook(() => usePushToTalk({ onDown, onUp }));
    await key('keydown', 'Space');
    await key('keydown', 'Space', true);
    await key('keyup', 'KeyA');
    expect(onDown).toHaveBeenCalledTimes(1);
    expect(onUp).not.toHaveBeenCalled();
    await key('keyup', 'Space');
    expect(onUp).toHaveBeenCalledTimes(1);
    await key('keydown', 'Space');
    await act(() => {
      target.dispatchEvent(new Event('blur'));
    });
    await key('keyup', 'Space');
    expect(onUp).toHaveBeenCalledTimes(2);
  });

  it('names the keys a settings screen offers', () => {
    expect(DEFAULT_PUSH_TO_TALK_KEY).toBe('Space');
    expect(pushToTalkKeyLabel('Space')).toBe('Espaço');
    expect(pushToTalkKeyLabel('F13')).toBe('F13');
    PUSH_TO_TALK_KEYS.forEach((key) => expect(key.label).not.toBe(''));
  });

  it('labels the keys in English on request, keeping pt-BR by default', () => {
    expect(pushToTalkKeyLabel('ControlLeft', 'en')).toBe('Left Ctrl');
    expect(pushToTalkKeyLabel('ControlLeft')).toBe('Ctrl esquerdo');
    expect(pushToTalkKeys('en-US').map((key) => key.code)).toEqual(PUSH_TO_TALK_KEYS.map((key) => key.code));
    expect(pushToTalkKeys('es')[0].label).toBe('Espaço');
  });
});
