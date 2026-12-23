import { useCallback, useEffect, useRef, useState } from 'react';

import {
  createPositionTracker,
  type CreatePositionTrackerOptions,
  type PositionTracker,
  type PositionTrackerError,
  type TrackerStatus,
} from '../../services/geo/create-position-tracker';
import { type TrackPoint } from '../../services/geo/types';
import { askThroughGate, gateFromSetting } from '../../services/permissions/gate';
import type { PermissionAsk, PermissionPromptSetting } from '../../services/permissions/promptTypes';
import { useOptionalPermissionAsk } from '../components/PermissionPrompt/useOptionalPermissionAsk';

/**
 * Options of {@link usePositionTracker}: the tracker's, minus the two callbacks
 * the hook turns into state. `onPoint` and `onError` are read from the latest
 * render.
 */
export interface UsePositionTrackerOptions
  extends Omit<CreatePositionTrackerOptions, 'onUpdate' | 'onStatusChange' | 'prompt'> {
  /**
   * Native addition: show the styled pre-permission prompt before the system
   * dialog on `start()` (`true` or prompt options; needs a `ModalsProvider`).
   * "Agora não" is a refused permission and the system is not asked. Turning
   * it on after mount has no effect (the tracker is built once).
   */
  prompt?: PermissionPromptSetting;
  /** Start tracking automatically on mount. Default: `false`. */
  autoStart?: boolean;
}

/** What {@link usePositionTracker} returns. */
export interface UsePositionTrackerResult {
  /** Recorded trajectory (newest last). */
  points: readonly TrackPoint[];
  /** Most recent point, or `null` before the first fix. */
  lastPoint: TrackPoint | null;
  /** Total distance of the trajectory in kilometers. */
  distanceKm: number;
  /** Current tracker status. */
  status: TrackerStatus;
  /** The error behind the current `"error"` status (`code === 1` is a refusal). */
  lastError: PositionTrackerError | null;
  /** True while `status === "tracking"`. */
  isTracking: boolean;
  /** Begin watching position (asks for permission first). */
  start: () => void;
  /** Stop watching, keeping the trajectory. */
  stop: () => void;
  /** Stop and discard the trajectory. */
  clear: () => void;
}

/**
 * React hook wrapping {@link createPositionTracker}. Records a live GPS
 * trajectory tied to the component lifecycle — the watch is torn down on
 * unmount. Same API as the web SDK; `lastError` is a
 * {@link PositionTrackerError} instead of the browser `GeolocationPositionError`
 * (same `code` values).
 *
 * Tracker options are read once, on mount: changing them mid-track would drop
 * the recorded trajectory.
 *
 * @param options - Tracker options plus `autoStart`.
 * @returns Trajectory state and `start`/`stop`/`clear`.
 */
export function usePositionTracker(options: UsePositionTrackerOptions = {}): UsePositionTrackerResult {
  const [points, setPoints] = useState<readonly TrackPoint[]>([]);
  const [distanceKm, setDistanceKm] = useState<number>(0);
  const [status, setStatus] = useState<TrackerStatus>('idle');
  const [lastError, setLastError] = useState<PositionTrackerError | null>(null);
  const trackerRef = useRef<PositionTracker | null>(null);
  const optionsRef = useRef<UsePositionTrackerOptions>(options);
  const ask = useOptionalPermissionAsk();
  const askRef = useRef<PermissionAsk | null>(ask);

  useEffect(() => {
    optionsRef.current = options;
    askRef.current = ask;
  });

  useEffect(() => {
    const { autoStart = false, prompt, ...trackerOptions } = optionsRef.current;
    const tracker = createPositionTracker({
      ...trackerOptions,
      prompt: prompt
        ? (kind, promptOptions) => {
            const gate = gateFromSetting(optionsRef.current.prompt ?? prompt, askRef.current, 'usePositionTracker');
            return gate ? askThroughGate(gate, kind, promptOptions?.driver) : Promise.resolve('denied');
          }
        : undefined,
      onUpdate: (next) => {
        setPoints([...next]);
        setDistanceKm(tracker.distanceKm);
      },
      onPoint: (point) => optionsRef.current.onPoint?.(point),
      onStatusChange: (next) => {
        setStatus(next);
        setLastError(tracker.lastError);
      },
      onError: (error) => {
        setLastError(error);
        optionsRef.current.onError?.(error);
      },
    });
    trackerRef.current = tracker;
    if (autoStart) tracker.start();
    return () => {
      tracker.stop();
      trackerRef.current = null;
    };
  }, []);

  const start = useCallback((): void => trackerRef.current?.start(), []);
  const stop = useCallback((): void => trackerRef.current?.stop(), []);
  const clear = useCallback((): void => {
    trackerRef.current?.clear();
    setDistanceKm(0);
  }, []);

  return {
    points,
    lastPoint: points.length > 0 ? points[points.length - 1] : null,
    distanceKm,
    status,
    lastError,
    isTracking: status === 'tracking',
    start,
    stop,
    clear,
  };
}
