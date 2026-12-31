import type { MediaAccessError } from '../audio/microphone';

import { webRtcRuntime, WebRtcUnavailableError } from './runtime';
import type {
  WebRtcMediaConstraints,
  WebRtcMediaDeviceInfo,
  WebRtcMediaStreamLike,
} from './runtimeTypes';

/** Which device a capture error is about. */
export type MediaDeviceKindLabel = 'microphone' | 'camera' | 'screen';

/** Sentence fragment naming the device. */
const NOUN: Record<MediaDeviceKindLabel, string> = {
  microphone: 'Microphone',
  camera: 'Camera',
  screen: 'Screen',
};

/**
 * Map a `getUserMedia` failure into a {@link MediaAccessError}, the same shape
 * `/audio` reports. `"insecure"` never comes out: native apps have no
 * secure-context rule.
 *
 * `react-native-webrtc` rejects with plain `{ name, message }` objects (its
 * `MediaStreamError`), not `DOMException`s, so the `name` is read off any
 * object. The names collapse into kinds a UI can branch on: `SecurityError`
 * and `NotAllowedError` (the OS permission was refused), `NotFoundError` and
 * `OverconstrainedError` (no device matches), `NotReadableError` and
 * `AbortError` (another app holds the hardware). A missing native module is
 * `"unsupported"`.
 *
 * @param error - Whatever `getUserMedia` rejected with.
 * @param device - Which device was being opened, for the message.
 * @returns A stable kind plus a message.
 */
export function classifyMediaError(
  error: unknown,
  device: MediaDeviceKindLabel = 'camera'
): MediaAccessError {
  const noun = NOUN[device];
  if (
    error instanceof WebRtcUnavailableError ||
    (error instanceof Error && error.name === 'ScreenCaptureUnavailableError')
  ) {
    return { kind: 'unsupported', message: `${noun} capture is unavailable in this build.` };
  }
  const name =
    typeof error === 'object' && error !== null && 'name' in error
      ? String((error as { name: unknown }).name)
      : '';
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return {
        kind: 'permission-denied',
        message: `${noun} permission denied. Enable access in the system settings.`,
      };
    case 'NotFoundError':
    case 'OverconstrainedError':
      return { kind: 'not-found', message: `No ${device} available on this device.` };
    case 'NotReadableError':
    case 'AbortError':
      return {
        kind: 'in-use',
        message: `The ${device} is in use by another app. Close it and try again.`,
      };
    default: {
      const message =
        typeof error === 'object' && error !== null && 'message' in error
          ? (error as { message: unknown }).message
          : undefined;
      return {
        kind: 'unknown',
        message:
          typeof message === 'string' && message.length > 0
            ? message
            : `Unexpected error while accessing the ${device}.`,
      };
    }
  }
}

/**
 * Open the camera and/or microphone through `react-native-webrtc`.
 *
 * The library asks for the OS permissions itself (Android runtime permissions;
 * on iOS the usage strings come from the config plugin's
 * `cameraPermission`/`microphonePermission` options). A stream whose tracks
 * should be published goes to `PeerMesh.setLocalTrack`; to show it, use
 * `MediaStreamView`. Release it with {@link stopMediaStream}.
 *
 * @param constraints - What to capture; at least one of `audio` and `video`.
 * @returns The live stream.
 * @throws {WebRtcUnavailableError} When `react-native-webrtc` is not in the binary.
 * @throws The library's `{ name, message }` error when the capture fails;
 *   classify it with {@link classifyMediaError}.
 *
 * @example
 * const stream = await getUserMedia({ audio: true, video: { facingMode: 'user' } });
 * await mesh.setLocalTrack('mic', stream.getAudioTracks()[0] ?? null);
 */
export async function getUserMedia(
  constraints: WebRtcMediaConstraints
): Promise<WebRtcMediaStreamLike> {
  return webRtcRuntime().mediaDevices.getUserMedia(constraints);
}

/**
 * List the capture devices (cameras and microphones).
 *
 * @returns The devices, `[]` when the library reports none.
 * @throws {WebRtcUnavailableError} When `react-native-webrtc` is not in the binary.
 */
export async function enumerateMediaDevices(): Promise<WebRtcMediaDeviceInfo[]> {
  const devices = await webRtcRuntime().mediaDevices.enumerateDevices();
  return Array.isArray(devices) ? (devices as WebRtcMediaDeviceInfo[]) : [];
}

/**
 * Stop every track of a stream, releasing the camera and microphone.
 *
 * Pure: it only calls `stop()` on the tracks, so it works without loading the
 * native module and accepts `null` for a stream that never opened.
 *
 * @param stream - The stream to release.
 */
export function stopMediaStream(stream: WebRtcMediaStreamLike | null | undefined): void {
  if (!stream) return;
  for (const track of stream.getTracks()) track.stop();
}
