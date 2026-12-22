import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { isWebRtcAvailable, webRtcRuntime } from '../../../services/webrtc/runtime';
import type { WebRtcMediaStreamLike } from '../../../services/webrtc/runtimeTypes';

/** Props of {@link MediaStreamView}. */
export interface MediaStreamViewProps {
  /**
   * The stream to show; `null` renders nothing (or `fallback`, when the
   * library is missing) without loading `react-native-webrtc`.
   */
  stream: WebRtcMediaStreamLike | null;
  /** Flip the picture horizontally — what a front-camera self view expects. Default `false`. */
  mirror?: boolean;
  /** `"cover"` crops to fill the view, `"contain"` letterboxes. Default `"cover"`. */
  objectFit?: 'contain' | 'cover';
  /** Stacking order when video surfaces overlap (Android), e.g. `1` for a self view over a remote one. */
  zOrder?: number;
  /**
   * Rendered instead when `react-native-webrtc` is not in the binary (Expo
   * Go). Without it the view throws `WebRtcUnavailableError` once it has a
   * stream to show, so the missing setup surfaces in development.
   */
  fallback?: ReactNode;
  /** Layout style; give the view a size, the native surface has none of its own. */
  style?: StyleProp<ViewStyle>;
  /** Test id. */
  testID?: string;
}

/**
 * Render a local or remote WebRTC stream with `react-native-webrtc`'s
 * `RTCView`, loaded lazily. The RN counterpart of the `<video srcObject>` the
 * web SDK hands streams to.
 *
 * @param props - See {@link MediaStreamViewProps}.
 * @returns The native video surface, the fallback, or `null` without a stream.
 * @throws {WebRtcUnavailableError} When the library is missing, a `stream` was given and no `fallback`.
 *
 * @example
 * <MediaStreamView stream={peer.streams.cam} style={{ flex: 1 }} />
 */
export function MediaStreamView({
  stream,
  mirror = false,
  objectFit = 'cover',
  zOrder,
  fallback,
  style,
  testID,
}: MediaStreamViewProps): ReactNode {
  if (fallback !== undefined && !isWebRtcAvailable()) return fallback;
  if (stream === null) return null;
  const { RTCView } = webRtcRuntime();
  return (
    <RTCView
      streamURL={stream.toURL()}
      mirror={mirror}
      objectFit={objectFit}
      zOrder={zOrder}
      style={style}
      testID={testID}
    />
  );
}
