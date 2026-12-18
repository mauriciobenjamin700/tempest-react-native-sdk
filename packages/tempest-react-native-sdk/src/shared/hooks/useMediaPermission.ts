import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { Camera, type PermissionResponse } from 'expo-camera';

/** Which capture permission to observe. */
export type MediaPermissionName = 'microphone' | 'camera';

/**
 * Permission state, the same values as the web SDK's.
 *
 * - `"unknown"`: the state could not be read.
 * - `"prompt"`: asking now shows the system prompt.
 * - `"granted"` / `"denied"`: settled. `"denied"` means the OS will not
 *   prompt again; the user has to change it in Settings.
 */
export type MediaPermissionState = 'unknown' | 'prompt' | 'granted' | 'denied';

/** Value returned by {@link useMediaPermission}. */
export interface UseMediaPermissionResult {
  /** Current state. Re-read whenever the app returns to the foreground. */
  state: MediaPermissionState;
  /** Whether the state could be read at all. */
  supported: boolean;
  /** Re-reads the permission. */
  refresh: () => void;
}

/**
 * Maps an Expo permission response to the web SDK's states. Internal.
 *
 * @param response The response from `expo-camera`.
 * @returns The matching state.
 */
export function toMediaPermissionState(
  response: Pick<PermissionResponse, 'status' | 'canAskAgain' | 'granted'> | null | undefined
): MediaPermissionState {
  if (!response) return 'unknown';
  if (response.granted || response.status === 'granted') return 'granted';
  if (response.status === 'undetermined') return 'prompt';
  if (response.status === 'denied') return response.canAskAgain ? 'prompt' : 'denied';
  return 'unknown';
}

/**
 * Reads a capture permission without triggering the prompt, so the screen
 * can explain why it needs the camera or microphone before asking.
 *
 * Native port of the web SDK's `useMediaPermission`, built on `expo-camera`'s
 * `Camera.getCameraPermissionsAsync` / `getMicrophonePermissionsAsync` (on the
 * web those use the Permissions API, so they never prompt either). A denial
 * the OS will still re-prompt for (Android's first refusal,
 * `canAskAgain: true`) is `"prompt"`; a permanent one is `"denied"`, which
 * needs a "open Settings" path (`Linking.openSettings()`) instead of a
 * button. There is no change event on native, so the hook re-reads when the
 * app returns to the foreground, where a change made in Settings lands.
 *
 * @param name Which permission to observe.
 * @returns The state, whether it could be read, and `refresh()`.
 */
export function useMediaPermission(name: MediaPermissionName): UseMediaPermissionResult {
  const [state, setState] = useState<MediaPermissionState>('unknown');
  const [supported, setSupported] = useState(false);
  const [token, setToken] = useState(0);

  const refresh = useCallback(() => setToken((value) => value + 1), []);

  useEffect(() => {
    let cancelled = false;
    const read = async () => {
      try {
        const response =
          name === 'camera'
            ? await Camera.getCameraPermissionsAsync()
            : await Camera.getMicrophonePermissionsAsync();
        if (cancelled) return;
        const next = toMediaPermissionState(response);
        setSupported(next !== 'unknown');
        setState(next);
      } catch {
        if (cancelled) return;
        setSupported(false);
        setState('unknown');
      }
    };
    void read();
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') void read();
    });
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, [name, token]);

  return { state, supported, refresh };
}
