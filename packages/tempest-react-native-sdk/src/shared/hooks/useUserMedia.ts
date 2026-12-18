import { useEffect, useRef, useState } from 'react';

import type { MediaAccessError } from '../../services/audio/microphone';
import {
  classifyMediaError,
  getUserMedia,
  stopMediaStream,
  type MediaDeviceKindLabel,
} from '../../services/webrtc/capture';
import type {
  WebRtcMediaConstraints,
  WebRtcMediaStreamLike,
} from '../../services/webrtc/runtimeTypes';

/** Lifecycle status of a {@link useUserMedia} stream. Same values as the web `useCameraStream`. */
export type UserMediaStatus = 'idle' | 'loading' | 'ready' | 'error';

/** Options of {@link useUserMedia}. */
export interface UseUserMediaOptions {
  /**
   * What to capture. Default: the front camera plus the microphone. Read when
   * the stream (re)starts — change it and call `retry()` to apply.
   */
  constraints?: WebRtcMediaConstraints;
  /**
   * Hold off acquiring the devices until this is `true`. Default `true`.
   * Flipping it to `false` releases a stream that is already live, so a
   * screen can render without prompting for permissions.
   */
  enabled?: boolean;
  /** Replaces the English `error.message` per error kind; the `kind` is untouched. */
  messages?: Partial<Record<MediaAccessError['kind'], string>>;
}

/** Value returned by {@link useUserMedia}. */
export interface UseUserMediaApi {
  /** Current lifecycle status. */
  status: UserMediaStatus;
  /** The classified error, or `null` while not in the `error` status. */
  error: MediaAccessError | null;
  /** The live stream, or `null`. Render it with `MediaStreamView`, publish its tracks with `PeerMesh.setLocalTrack`. */
  stream: WebRtcMediaStreamLike | null;
  /** Release the stream and acquire it again. */
  retry: () => void;
}

/** Front camera plus microphone. */
const DEFAULT_CONSTRAINTS: WebRtcMediaConstraints = {
  audio: true,
  video: { facingMode: 'user' },
};

/**
 * Which device a failure is attributed to: the camera when video was asked
 * for, the microphone otherwise.
 *
 * @param constraints - What was being captured.
 * @returns The device label for the error message.
 */
function deviceOf(constraints: WebRtcMediaConstraints): MediaDeviceKindLabel {
  return constraints.video ? 'camera' : 'microphone';
}

/**
 * Acquire a camera/microphone stream through `react-native-webrtc` and expose
 * status and a classified error. The RN counterpart of the web
 * `useCameraStream` for calls: there is no `<video>` to attach, so it returns
 * the stream for `MediaStreamView` instead of a `videoRef`.
 *
 * The stream is stopped on unmount, on `retry()` and when `enabled` turns
 * `false`. Without `react-native-webrtc` in the binary the hook does not throw:
 * it reports `status: "error"` with `error.kind === "unsupported"`.
 *
 * @param options - See {@link UseUserMediaOptions}.
 * @returns Status, error, the live stream and `retry`.
 *
 * @example
 * const { stream, status } = useUserMedia({ constraints: { audio: true, video: true } });
 * useEffect(() => {
 *   void mesh.setLocalTrack('cam', stream?.getVideoTracks()[0] ?? null);
 * }, [stream]);
 */
export function useUserMedia(options: UseUserMediaOptions = {}): UseUserMediaApi {
  const enabled = options.enabled ?? true;
  const [status, setStatus] = useState<UserMediaStatus>(enabled ? 'loading' : 'idle');
  const [caught, setCaught] = useState<MediaAccessError | null>(null);
  const [stream, setStream] = useState<WebRtcMediaStreamLike | null>(null);
  const [retryToken, setRetryToken] = useState<number>(0);
  const constraintsRef = useRef<WebRtcMediaConstraints>(options.constraints ?? DEFAULT_CONSTRAINTS);
  const constraints = options.constraints ?? DEFAULT_CONSTRAINTS;

  useEffect(() => {
    constraintsRef.current = constraints;
  }, [constraints]);

  useEffect(() => {
    let cancelled = false;
    let acquired: WebRtcMediaStreamLike | null = null;

    /** Opens the devices unless disabled, honouring cancellation across the await. */
    async function start(): Promise<void> {
      setCaught(null);
      if (!enabled) {
        setStatus('idle');
        return;
      }
      setStatus('loading');
      const constraints = constraintsRef.current;
      try {
        acquired = await getUserMedia(constraints);
        if (cancelled) {
          stopMediaStream(acquired);
          return;
        }
        setStream(acquired);
        setStatus('ready');
      } catch (failure) {
        if (cancelled) return;
        setCaught(classifyMediaError(failure, deviceOf(constraints)));
        setStatus('error');
      }
    }

    void start();

    return () => {
      cancelled = true;
      stopMediaStream(acquired);
      setStream(null);
    };
  }, [enabled, retryToken]);

  const override = caught ? options.messages?.[caught.kind] : undefined;
  const error = caught && override !== undefined ? { kind: caught.kind, message: override } : caught;

  return {
    status,
    error,
    stream,
    retry: () => setRetryToken((token) => token + 1),
  };
}
