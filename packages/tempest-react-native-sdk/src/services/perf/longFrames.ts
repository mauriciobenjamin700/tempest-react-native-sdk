import { AppState, type NativeEventSubscription } from 'react-native';

/**
 * Gap between two animation frames, in milliseconds, from which the JS thread
 * counts as blocked. Same 50 ms threshold the browser uses for long tasks.
 */
const LONG_FRAME_MS = 50;
const MAX_PLAUSIBLE_GAP_MS = 1000;
const BACKGROUND_STATES = new Set<string | null | undefined>(['background', 'inactive']);

/** A frame (or task) that kept the main thread for 50 ms or more. */
interface LongFrame {
  start: number;
  end: number;
}

/** Long-frame time overlapping a window. */
export interface LongFrameCost {
  ms: number;
  count: number;
}

/** Keeps the recent long frames and answers how much of a window they took. */
export interface LongFrameRecorder {
  /**
   * Entry type observed, `"animation-frame"` for the frame-gap sampler used
   * on Android and iOS, or `null` when nothing can be observed.
   */
  readonly source: 'long-animation-frame' | 'longtask' | 'animation-frame' | null;
  /**
   * Long-frame time overlapping `[from, to]`, counting only the overlapping
   * part of a frame that straddles an edge.
   *
   * @param from Window start, `performance.now()` scale.
   * @param to Window end, `performance.now()` scale.
   * @returns The cost, or `null` when `source` is `null`.
   */
  costBetween(from: number, to: number): LongFrameCost | null;
  stop(): void;
}

/**
 * Whether `PerformanceObserver` accepts an entry type here.
 *
 * @param type Entry type, e.g. `"long-animation-frame"`.
 * @returns `true` when observable.
 */
export function supportsEntryType(type: string): boolean {
  if (typeof PerformanceObserver === 'undefined') return false;
  return (PerformanceObserver.supportedEntryTypes ?? []).includes(type);
}

/**
 * Start recording long frames.
 *
 * Prefers `long-animation-frame` (Chromium 123+), which covers the rendering
 * work after a task too, and falls back to `longtask`, which sees only the
 * script task. Both stop at the main thread: work in a Worker or in
 * onnxruntime's WASM threads never shows up here, which is the point — it is
 * the cost the user feels as a frozen screen, not the CPU total.
 *
 * On Android and iOS neither entry type exists, so the recorder samples
 * `requestAnimationFrame` instead: a gap of 50 ms or more between two frames
 * is recorded as one long frame. That measures the **JS thread** stalls the
 * user feels as jank; UI-thread and native work are not in it. The sampler
 * keeps one rAF callback scheduled until `stop()`. `requestAnimationFrame` is
 * suspended while the app is in the background, so a gap that spans an
 * `AppState` change is discarded instead of being counted as seconds of jank.
 * The `change` event crosses the bridge asynchronously and may arrive after
 * the first frame on resume (or let a frame through after `background`), so
 * a gap is also discarded when `AppState.currentState` is `background` or
 * `inactive` at tick time (`unknown`, reported before the first update,
 * still counts), or when it exceeds 1000 ms — longer than any stall the user sat
 * through on screen, and the signature of a suspended rAF.
 *
 * Observes with `buffered: true`, so frames from before the recorder existed
 * (up to the browser's buffer) still count.
 *
 * @param capacity Frames kept; older ones are dropped first.
 * @returns The recorder.
 */
export function createLongFrameRecorder(capacity: number): LongFrameRecorder {
  const observed: LongFrameRecorder['source'] = supportsEntryType('long-animation-frame')
    ? 'long-animation-frame'
    : supportsEntryType('longtask')
      ? 'longtask'
      : null;
  const sampled = observed === null && typeof requestAnimationFrame === 'function';
  const source: LongFrameRecorder['source'] = observed ?? (sampled ? 'animation-frame' : null);
  const frames: LongFrame[] = [];
  let observer: PerformanceObserver | null = null;

  const ingest = (entries: readonly PerformanceEntry[]): void => {
    for (const entry of entries) {
      frames.push({ start: entry.startTime, end: entry.startTime + entry.duration });
    }
    if (frames.length > capacity) frames.splice(0, frames.length - capacity);
  };

  let frameHandle: number | null = null;
  let appStateSubscription: NativeEventSubscription | null = null;
  if (observed) {
    observer = new PerformanceObserver((list) => ingest(list.getEntries()));
    observer.observe({ type: observed, buffered: true });
  } else if (sampled) {
    let last = performance.now();
    let interrupted = false;
    appStateSubscription = AppState.addEventListener('change', () => {
      interrupted = true;
    });
    const tick = (): void => {
      const now = performance.now();
      const gap = now - last;
      if (interrupted) {
        interrupted = false;
      } else if (gap >= LONG_FRAME_MS && gap <= MAX_PLAUSIBLE_GAP_MS && !BACKGROUND_STATES.has(AppState.currentState)) {
        frames.push({ start: last, end: now });
        if (frames.length > capacity) frames.splice(0, frames.length - capacity);
      }
      last = now;
      frameHandle = requestAnimationFrame(tick);
    };
    frameHandle = requestAnimationFrame(tick);
  }

  return {
    source,
    costBetween(from: number, to: number): LongFrameCost | null {
      if (!source) return null;
      if (observer) ingest(observer.takeRecords());
      let ms = 0;
      let count = 0;
      for (const frame of frames) {
        const overlap = Math.min(frame.end, to) - Math.max(frame.start, from);
        if (overlap > 0) {
          ms += overlap;
          count += 1;
        }
      }
      return { ms, count };
    },
    stop(): void {
      observer?.disconnect();
      observer = null;
      if (frameHandle !== null) cancelAnimationFrame(frameHandle);
      frameHandle = null;
      appStateSubscription?.remove();
      appStateSubscription = null;
    },
  };
}
