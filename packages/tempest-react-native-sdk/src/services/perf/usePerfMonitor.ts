import { useSyncExternalStore } from 'react';
import type { PerfMonitor, PerfSnapshot } from './monitorTypes';

/**
 * Subscribe a component to a {@link PerfMonitor}.
 *
 * The monitor is created by the app (once, at start) and passed in, not
 * created here: a hook-owned monitor would start observing on mount and miss
 * everything before it, and two components would get two monitors.
 *
 * @param monitor The app's monitor.
 * @returns The live snapshot; the component re-renders on every change.
 *
 * @example
 * ```tsx
 * import { createPerfMonitor, usePerfMonitor } from "tempest-react-native-sdk";
 *
 * const perf = createPerfMonitor();
 *
 * export function DevOverlay() {
 *     const snapshot = usePerfMonitor(perf);
 *     return <Text>{snapshot.reports[0]?.totalMs ?? "—"}</Text>;
 * }
 * ```
 */
export function usePerfMonitor(monitor: PerfMonitor): PerfSnapshot {
  return useSyncExternalStore(monitor.subscribe, monitor.getSnapshot, monitor.getSnapshot);
}
