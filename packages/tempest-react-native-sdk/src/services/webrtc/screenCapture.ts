import { webRtcRuntime } from './runtime';
import type { WebRtcDisplayMediaConstraints, WebRtcMediaStreamLike } from './runtimeTypes';

/**
 * Thrown when screen capture is requested on a runtime that does not expose
 * `mediaDevices.getDisplayMedia`.
 *
 * When `react-native-webrtc` itself is missing from the binary,
 * {@link getDisplayMedia} throws `WebRtcUnavailableError` instead.
 */
export class ScreenCaptureUnavailableError extends Error {
  constructor(
    message = 'Screen capture is unavailable in this build: mediaDevices.getDisplayMedia is not supported.',
    options?: ErrorOptions
  ) {
    super(message, options);
    this.name = 'ScreenCaptureUnavailableError';
  }
}

/**
 * Whether screen capture can be invoked in this binary.
 *
 * Returns `false` when `react-native-webrtc` is missing or when its
 * `mediaDevices` object does not expose `getDisplayMedia`. Native OS setup
 * (Android `mediaProjection` foreground service and iOS Broadcast Upload
 * Extension) is still required in a development build.
 *
 * @returns `true` when {@link getDisplayMedia} can call the underlying runtime.
 */
export function isScreenCaptureSupported(): boolean {
  try {
    return typeof webRtcRuntime().mediaDevices.getDisplayMedia === 'function';
  } catch {
    return false;
  }
}

/**
 * Capture the device screen through `react-native-webrtc`.
 *
 * On Android this requires a foreground service with
 * `foregroundServiceType="mediaProjection"` configured in the native build;
 * on iOS it requires a signed Broadcast Upload Extension. Release the returned
 * stream with `stopMediaStream`.
 *
 * @param constraints - Optional platform constraints forwarded to `react-native-webrtc`.
 * @returns The live screen-capture stream.
 * @throws {WebRtcUnavailableError} When `react-native-webrtc` is not in the binary.
 * @throws {ScreenCaptureUnavailableError} When the loaded runtime lacks `getDisplayMedia`.
 */
export async function getDisplayMedia(
  constraints?: WebRtcDisplayMediaConstraints
): Promise<WebRtcMediaStreamLike> {
  const { mediaDevices } = webRtcRuntime();
  if (typeof mediaDevices.getDisplayMedia !== 'function') {
    throw new ScreenCaptureUnavailableError();
  }
  return mediaDevices.getDisplayMedia(constraints);
}
