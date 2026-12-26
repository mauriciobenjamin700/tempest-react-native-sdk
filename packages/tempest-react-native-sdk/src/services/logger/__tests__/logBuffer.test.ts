import {
  createBufferSink,
  createLogBuffer,
  filterLogEntries,
  formatLogEntry,
  formatLogTimestamp,
  serializeLogContext,
} from '../logBuffer';
import { createLogger } from '../logger';

describe('createLogBuffer', () => {
  it('assigns monotonic ids and returns new snapshots on mutation', () => {
    const buffer = createLogBuffer({ maxEntries: 10 });
    const initial = buffer.getEntries();
    const first = buffer.push({ level: 'info', message: 'a', timestamp: 1 });
    const afterFirst = buffer.getEntries();
    const second = buffer.push({ level: 'warn', message: 'b', timestamp: 2 });

    expect(first.id).toBe(1);
    expect(second.id).toBe(2);
    expect(afterFirst).not.toBe(initial);
    expect(buffer.size).toBe(2);
  });

  it('evicts the oldest entries when maxEntries is reached', () => {
    const buffer = createLogBuffer({ maxEntries: 2 });
    buffer.push({ level: 'debug', message: 'one', timestamp: 1 });
    buffer.push({ level: 'info', message: 'two', timestamp: 2 });
    buffer.push({ level: 'warn', message: 'three', timestamp: 3 });

    expect(buffer.size).toBe(2);
    expect(buffer.getEntries().map((entry) => entry.message)).toEqual(['two', 'three']);
  });

  it('notifies subscribers on push and clear, and stops after unsubscribe', () => {
    const buffer = createLogBuffer();
    const listener = jest.fn();
    const unsubscribe = buffer.subscribe(listener);

    buffer.clear();
    expect(listener).not.toHaveBeenCalled();

    buffer.push({ level: 'info', message: 'hello', timestamp: 1 });
    expect(listener).toHaveBeenCalledTimes(1);

    buffer.clear();
    expect(listener).toHaveBeenCalledTimes(2);
    expect(buffer.size).toBe(0);

    unsubscribe();
    buffer.push({ level: 'info', message: 'after', timestamp: 2 });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('integrates with createLogger via createBufferSink', () => {
    const buffer = createLogBuffer();
    const logger = createLogger({ level: 'debug', sinks: [createBufferSink(buffer)], namespace: 'auth' });
    logger.debug('refreshing', { attempt: 1 });
    logger.error('failed');

    expect(buffer.size).toBe(2);
    expect(buffer.getEntries()[0]).toMatchObject({
      level: 'debug',
      message: '[auth] refreshing',
      context: { attempt: 1 },
    });
  });
});

describe('filterLogEntries', () => {
  const buffer = createLogBuffer();
  const entries = [
    buffer.push({ level: 'debug', message: '[http] GET /orders', timestamp: 1 }),
    buffer.push({ level: 'info', message: '[auth] signed in', context: { userId: 42 }, timestamp: 2 }),
    buffer.push({ level: 'warn', message: '[http] slow response', context: { ms: 950 }, timestamp: 3 }),
    buffer.push({ level: 'error', message: '[sync] upload failed', context: { code: 'E_NET' }, timestamp: 4 }),
  ];

  it('filters by minimum level', () => {
    expect(filterLogEntries(entries, { level: 'warn' }).map((e) => e.level)).toEqual(['warn', 'error']);
  });

  it('filters by namespace prefix', () => {
    expect(filterLogEntries(entries, { namespace: 'HTTP' }).map((e) => e.id)).toEqual([1, 3]);
  });

  it('filters by query against message and serialized context', () => {
    expect(filterLogEntries(entries, { query: 'signed' }).map((e) => e.id)).toEqual([2]);
    expect(filterLogEntries(entries, { query: 'e_net' }).map((e) => e.id)).toEqual([4]);
  });
});

describe('formatting helpers', () => {
  it('formats timestamps, contexts and single lines', () => {
    const ts = new Date(2026, 0, 1, 9, 5, 7, 42).getTime();
    expect(formatLogTimestamp(ts)).toBe('09:05:07.042');
    expect(formatLogEntry({ level: 'info', message: 'ok', context: { a: 1 }, timestamp: ts })).toBe(
      '09:05:07.042 [INFO ] ok {"a":1}'
    );
    expect(formatLogEntry({ level: 'warn', message: 'bare', timestamp: ts })).toBe(
      '09:05:07.042 [WARN ] bare'
    );
  });

  it('returns a placeholder for circular context objects', () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(serializeLogContext(circular)).toBe('[unserializable context]');
  });
});
