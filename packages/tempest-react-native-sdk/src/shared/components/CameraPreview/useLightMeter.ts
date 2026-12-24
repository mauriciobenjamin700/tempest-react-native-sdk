import { useEffect } from 'react';

import { useLatestRef } from '../../hooks/useLatestRef';

import { CameraCaptureError } from './cameraCapture';
import type { CameraLightReading } from './lightMeter';

/** Default pause between two metering captures. */
export const DEFAULT_LIGHT_METER_INTERVAL_MS = 3000;

/** Shortest pause allowed: each capture costs CPU, battery and a cache file. */
export const MIN_LIGHT_METER_INTERVAL_MS = 1000;

/** Wait after the preview becomes ready, so auto-exposure settles first. */
export const LIGHT_METER_SETTLE_MS = 750;

type UseLightMeterParams = {
  enabled: boolean;
  intervalMs?: number;
  measure: () => Promise<CameraLightReading>;
  onReading?: (reading: CameraLightReading) => void;
  onError?: (error: CameraCaptureError) => void;
};

/**
 * Runs `measure` periodically while `enabled`.
 *
 * The next capture is scheduled only after the previous one settles, so
 * captures never overlap and a slow device simply reads less often. The
 * loop stops when `enabled` turns false (preview paused, app in background,
 * flash or torch on, `onLightLevel` removed) and on unmount; a reading that
 * lands after that is dropped. A `no-exposure-data` failure stops the loop
 * for good, since every later capture would fail the same way.
 */
export function useLightMeter({
  enabled,
  intervalMs = DEFAULT_LIGHT_METER_INTERVAL_MS,
  measure,
  onReading,
  onError,
}: UseLightMeterParams): void {
  const measureRef = useLatestRef(measure);
  const onReadingRef = useLatestRef(onReading);
  const onErrorRef = useLatestRef(onError);
  const pauseMs = Math.max(intervalMs, MIN_LIGHT_METER_INTERVAL_MS);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const tick = async () => {
      try {
        const reading = await measureRef.current();
        if (cancelled) {
          return;
        }
        onReadingRef.current?.(reading);
      } catch (error) {
        if (cancelled) {
          return;
        }
        const captureError =
          error instanceof CameraCaptureError
            ? error
            : new CameraCaptureError('capture-failed', 'Light reading failed.', { cause: error });
        onErrorRef.current?.(captureError);
        if (captureError.code === 'no-exposure-data') {
          return;
        }
      }
      timer = setTimeout(() => void tick(), pauseMs);
    };

    timer = setTimeout(() => void tick(), LIGHT_METER_SETTLE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [enabled, measureRef, onErrorRef, onReadingRef, pauseMs]);
}
