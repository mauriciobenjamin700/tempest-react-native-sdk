import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

/** Kind of a media device, the web `MediaDeviceKind` values. */
export type MediaDeviceKindName = 'audioinput' | 'audiooutput' | 'videoinput';

/** One device the platform reports. */
export interface MediaDeviceOption {
  deviceId: string;
  /** Human label, or `""` until a capture permission was granted (web). */
  label: string;
  kind: MediaDeviceKindName;
  groupId: string;
}

/** Value returned by {@link useMediaDevices}. Same shape as the web SDK's. */
export interface UseMediaDevicesResult {
  devices: MediaDeviceOption[];
  audioInputs: MediaDeviceOption[];
  audioOutputs: MediaDeviceOption[];
  videoInputs: MediaDeviceOption[];
  /** Whether labels are filled in (needs a granted capture permission). */
  labelsAvailable: boolean;
  /** Whether device enumeration exists on this platform. */
  supported: boolean;
  /** Re-enumerates. The hook already does it on `devicechange`. */
  refresh: () => void;
}

const EMPTY: MediaDeviceOption[] = [];

function webMediaDevices(): MediaDevices | null {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return null;
  const media = navigator.mediaDevices;
  return media && typeof media.enumerateDevices === 'function' ? media : null;
}

/**
 * Lists capture and playback devices and keeps the list fresh.
 *
 * On the web (react-native-web) it is the web SDK's `useMediaDevices`:
 * `enumerateDevices` plus `devicechange`, labels gated behind a capture
 * permission. **Android and iOS have no device enumeration API** reachable
 * from the installed Expo modules, so there the hook reports
 * `supported: false` and empty lists. Choose the camera with `CameraView`'s
 * `facing` prop and let the OS route audio (expo-audio's recorder exposes
 * `getAvailableInputs()` once a recording is prepared).
 *
 * @returns The device lists, whether labels are filled, and `refresh()`.
 */
export function useMediaDevices(): UseMediaDevicesResult {
  const [devices, setDevices] = useState<MediaDeviceOption[]>(EMPTY);
  const [token, setToken] = useState(0);
  const supported = webMediaDevices() !== null;

  const refresh = useCallback(() => setToken((value) => value + 1), []);

  useEffect(() => {
    const media = webMediaDevices();
    if (!media) return;
    let cancelled = false;
    const read = async () => {
      try {
        const list = await media.enumerateDevices();
        if (cancelled) return;
        setDevices(
          list.map((device) => ({
            deviceId: device.deviceId,
            label: device.label,
            kind: device.kind as MediaDeviceKindName,
            groupId: device.groupId,
          }))
        );
      } catch {
        if (!cancelled) setDevices(EMPTY);
      }
    };
    void read();
    const onChange = () => void read();
    media.addEventListener?.('devicechange', onChange);
    return () => {
      cancelled = true;
      media.removeEventListener?.('devicechange', onChange);
    };
  }, [token]);

  const list = supported ? devices : EMPTY;
  return {
    devices: list,
    audioInputs: list.filter((device) => device.kind === 'audioinput'),
    audioOutputs: list.filter((device) => device.kind === 'audiooutput'),
    videoInputs: list.filter((device) => device.kind === 'videoinput'),
    labelsAvailable: list.length > 0 && list.some((device) => device.label !== ''),
    supported,
    refresh,
  };
}
