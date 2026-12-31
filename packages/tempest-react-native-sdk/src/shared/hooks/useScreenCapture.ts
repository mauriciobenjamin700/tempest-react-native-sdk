import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { MediaAccessError } from '../../services/audio/microphone';
import { classifyMediaError, stopMediaStream } from '../../services/webrtc/capture';
import {
  getDisplayMedia,
  isScreenCaptureSupported,
} from '../../services/webrtc/screenCapture';
import type {
  WebRtcDisplayMediaConstraints,
  WebRtcMediaStreamLike,
  WebRtcMediaStreamTrackLike,
} from '../../services/webrtc/runtimeTypes';

/** Lifecycle status of a {@link useScreenCapture} session. */
export type ScreenCaptureStatus = 'idle' | 'requesting' | 'sharing' | 'error';

/** Options of {@link useScreenCapture}. */
export interface UseScreenCaptureOptions {
  /** Platform constraints forwarded to `getDisplayMedia`. */
  constraints?: WebRtcDisplayMediaConstraints;
  /** Called when the OS stops the screen-sharing track externally. */
  onEnded?: () => void;
  /** Called when the user dismisses the system capture prompt (`NotAllowedError`). */
  onCancelled?: (reason: unknown) => void;
  /** Replaces the English `error.message` per error kind; the `kind` is untouched. */
  messages?: Partial<Record<MediaAccessError['kind'], string>>;
}

/** Value returned by {@link useScreenCapture}. */
export interface UseScreenCaptureResult {
  /** Current lifecycle status. */
  status: ScreenCaptureStatus;
  /** The active screen-capture stream, or `null`. */
  stream: WebRtcMediaStreamLike | null;
  /** Classified error, or `null` when not in the `error` state. */
  error: MediaAccessError | null;
  /** Whether the captured stream includes an audio track. */
  hasAudio: boolean;
  /** Whether `react-native-webrtc` exposes `getDisplayMedia` in this binary. */
  supported: boolean;
  /** Prompt for and begin screen capture. No-op while already sharing or requesting. */
  start: () => void;
  /** Stop screen capture and release the stream. */
  stop: () => void;
}

/**
 * Whether a `getDisplayMedia` rejection represents the user dismissing the
 * system capture prompt rather than a runtime or configuration failure.
 *
 * @param error - Whatever `getDisplayMedia` rejected with.
 * @returns `true` when the error name is `NotAllowedError`.
 */
function isCancellation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    String((error as { name: unknown }).name) === 'NotAllowedError'
  );
}

/**
 * Manage a screen-capture session through `react-native-webrtc`.
 *
 * Mirrors the lifecycle of `tempest-react-sdk`'s `useScreenCapture`: tracks
 * `status`, stops the stream on `stop()` or unmount, listens for the video
 * track ending externally (`onEnded`), and reports prompt dismissal via
 * `onCancelled` instead of `error`.
 *
 * @param options - See {@link UseScreenCaptureOptions}.
 * @returns Session state, `start` and `stop`.
 */
export function useScreenCapture(options: UseScreenCaptureOptions = {}): UseScreenCaptureResult {
  const { constraints, onEnded, onCancelled, messages } = options;

  const [status, setStatus] = useState<ScreenCaptureStatus>('idle');
  const [stream, setStream] = useState<WebRtcMediaStreamLike | null>(null);
  const [caught, setCaught] = useState<MediaAccessError | null>(null);
  const [hasAudio, setHasAudio] = useState<boolean>(false);
  const [supported] = useState<boolean>(isScreenCaptureSupported);

  const streamRef = useRef<WebRtcMediaStreamLike | null>(null);
  const trackRef = useRef<WebRtcMediaStreamTrackLike | null>(null);
  const previousOnEndedRef = useRef<WebRtcMediaStreamTrackLike['onended']>(null);
  const inFlightRef = useRef<boolean>(false);
  const generationRef = useRef<number>(0);
  const onEndedRef = useRef(onEnded);
  const onCancelledRef = useRef(onCancelled);
  const constraintsRef = useRef(constraints);

  useEffect(() => {
    onEndedRef.current = onEnded;
  }, [onEnded]);

  useEffect(() => {
    onCancelledRef.current = onCancelled;
  }, [onCancelled]);

  useEffect(() => {
    constraintsRef.current = constraints;
  }, [constraints]);

  const release = useCallback((): void => {
    if (trackRef.current) {
      trackRef.current.onended = previousOnEndedRef.current;
      trackRef.current = null;
      previousOnEndedRef.current = null;
    }
    stopMediaStream(streamRef.current);
    streamRef.current = null;
  }, []);

  const reset = useCallback((): void => {
    setStream(null);
    setHasAudio(false);
  }, []);

  const stop = useCallback((): void => {
    generationRef.current += 1;
    inFlightRef.current = false;
    release();
    reset();
    setCaught(null);
    setStatus('idle');
  }, [release, reset]);

  const start = useCallback((): void => {
    if (streamRef.current || inFlightRef.current) return;
    const run = (generationRef.current += 1);
    inFlightRef.current = true;
    setCaught(null);
    setStatus('requesting');

    void getDisplayMedia(constraintsRef.current)
      .then((next) => {
        if (run !== generationRef.current) {
          stopMediaStream(next);
          return;
        }
        inFlightRef.current = false;
        streamRef.current = next;
        const videoTrack = next.getVideoTracks()[0] ?? null;
        if (videoTrack) {
          previousOnEndedRef.current = videoTrack.onended;
          trackRef.current = videoTrack;
          videoTrack.onended = (): void => {
            if (run !== generationRef.current) return;
            release();
            reset();
            setStatus('idle');
            onEndedRef.current?.();
          };
        }
        setStream(next);
        setHasAudio(next.getAudioTracks().length > 0);
        setStatus('sharing');
      })
      .catch((failure: unknown) => {
        if (run !== generationRef.current) return;
        inFlightRef.current = false;
        if (isCancellation(failure)) {
          setStatus('idle');
          onCancelledRef.current?.(failure);
          return;
        }
        setCaught(classifyMediaError(failure, 'screen'));
        setStatus('error');
      });
  }, [release, reset]);

  useEffect(() => {
    return () => {
      generationRef.current += 1;
      inFlightRef.current = false;
      release();
    };
  }, [release]);

  const override = caught ? messages?.[caught.kind] : undefined;
  const error = useMemo<MediaAccessError | null>(
    () => (caught && override !== undefined ? { kind: caught.kind, message: override } : caught),
    [caught, override]
  );

  return { status, stream, error, hasAudio, supported, start, stop };
}
