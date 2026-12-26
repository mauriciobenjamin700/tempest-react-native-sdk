import { useMemo, useSyncExternalStore } from 'react';

import {
  filterLogEntries,
  type LogBuffer,
  type LogFilter,
  type StoredLogEntry,
} from './logBuffer';

/**
 * Subscribes a React component to live updates from a {@link LogBuffer}.
 *
 * Uses `useSyncExternalStore` so concurrent renders always observe a consistent
 * snapshot without manual effect wiring.
 *
 * @param buffer - Buffer fed by {@link createBufferSink}.
 * @param filter - Optional minimum level, namespace or text query filter.
 * @returns Filtered entries in insertion order.
 */
export function useLogEntries(
  buffer: LogBuffer,
  filter?: LogFilter
): readonly StoredLogEntry[] {
  const entries = useSyncExternalStore(
    buffer.subscribe,
    buffer.getEntries,
    buffer.getEntries
  );
  const level = filter?.level;
  const namespace = filter?.namespace;
  const query = filter?.query;

  return useMemo(() => {
    if (!level && !namespace && !query) return entries;
    return filterLogEntries(entries, { level, namespace, query });
  }, [entries, level, namespace, query]);
}
