import { consoleSink, createLogger, type LogEntry } from '@/services/logger';

describe('createLogger', () => {
  it('respects the level threshold', () => {
    const sink = jest.fn();
    const logger = createLogger({ level: 'warn', sinks: [sink] });
    logger.debug('d');
    logger.info('i');
    logger.warn('w');
    logger.error('e');
    expect(sink.mock.calls.map(([entry]: [LogEntry]) => entry.level)).toEqual(['warn', 'error']);
  });

  it('nests child namespaces with a colon', () => {
    const lines: string[] = [];
    const root = createLogger({ sinks: [(entry) => lines.push(entry.message)], namespace: 'app' });
    root.child('db').info('oi');
    createLogger({ sinks: [(entry) => lines.push(entry.message)] }).child('http').info('x');
    expect(lines).toEqual(['[app:db] oi', '[http] x']);
  });

  it('keeps the context and a timestamp on the entry', () => {
    const sink = jest.fn();
    createLogger({ level: 'debug', sinks: [sink] }).debug('m', { id: 1 });
    expect(sink).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'debug', message: 'm', context: { id: 1 }, timestamp: expect.any(Number) })
    );
  });

  it('keeps calling later sinks when one throws', () => {
    const after = jest.fn();
    const logger = createLogger({
      sinks: [
        () => {
          throw new Error('boom');
        },
        after,
      ],
    });
    expect(() => logger.error('x')).not.toThrow();
    expect(after).toHaveBeenCalledTimes(1);
  });
});

describe('consoleSink', () => {
  it('maps debug to console.log and forwards context', () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    consoleSink({ level: 'debug', message: 'trace', timestamp: 0 });
    consoleSink({ level: 'warn', message: 'ctx', context: { k: 'v' }, timestamp: 0 });
    expect(log).toHaveBeenCalledWith('trace');
    expect(warn).toHaveBeenCalledWith('ctx', { k: 'v' });
    log.mockRestore();
    warn.mockRestore();
  });
});
