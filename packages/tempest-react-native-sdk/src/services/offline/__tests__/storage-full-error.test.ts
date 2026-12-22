import { STORAGE_FULL_MESSAGES } from '../../i18n/messages/storageFull';
import { isQuotaExceededError, StorageFullError } from '../storage-full-error';

describe('StorageFullError', () => {
  it('is an Error named StorageFullError that keeps the original as cause', () => {
    const cause = new Error('database or disk is full (code 13 SQLITE_FULL)');
    const error = new StorageFullError(cause);
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('StorageFullError');
    expect(error.cause).toBe(cause);
  });

  it('keeps the pt-BR message and carries a code the catalog translates', () => {
    const error = new StorageFullError(null);
    expect(error.message).toBe('O armazenamento do dispositivo está cheio.');
    expect(error.code).toBe('storageFull');
    expect(STORAGE_FULL_MESSAGES.en['tempest.storageFull.message']).toBe('The device storage is full.');
  });
});

describe('isQuotaExceededError', () => {
  it.each([
    ['an Android SQLite full error', new Error('database or disk is full (code 13 SQLITE_FULL)')],
    ['an iOS out-of-space error', new Error('No space left on device')],
    ['a browser quota error', Object.assign(new Error('q'), { name: 'QuotaExceededError' })],
    ['a wrapped cause', new Error('write failed', { cause: new Error('SQLITE_FULL') })],
    ['a bulk failure', Object.assign(new Error('bulk'), { failures: [new Error('ok'), new Error('disk is full')] })],
    ['a StorageFullError', new StorageFullError(null)],
  ])('recognises %s', (_label, error) => {
    expect(isQuotaExceededError(error)).toBe(true);
  });

  it('rejects unrelated errors and non-objects', () => {
    expect(isQuotaExceededError(new Error('network down'))).toBe(false);
    expect(isQuotaExceededError('quota')).toBe(false);
    expect(isQuotaExceededError(null)).toBe(false);
  });

  it('terminates on an error that wraps itself', () => {
    const error = new Error('loop') as Error & { cause?: unknown };
    error.cause = error;
    expect(isQuotaExceededError(error)).toBe(false);
  });
});
