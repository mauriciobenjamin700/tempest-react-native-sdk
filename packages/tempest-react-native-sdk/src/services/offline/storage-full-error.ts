import { STORAGE_FULL_MESSAGES } from '../i18n/messages/storageFull';

/** Error names a browser (react-native-web) gives a write refused for lack of space. */
const QUOTA_ERROR_NAMES: readonly string[] = ['QuotaExceededError', 'NS_ERROR_DOM_QUOTA_REACHED'];

/**
 * Messages the native storages use for a full disk: AsyncStorage on Android
 * sits on SQLite (`SQLITE_FULL`, "database or disk is full"), and iOS reports
 * `NSFileWriteOutOfSpaceError` / "No space left on device".
 */
const QUOTA_MESSAGE_PATTERN = /SQLITE_FULL|disk is full|no space left|out ?of ?space|quota/i;

/**
 * Thrown by `createOfflineSync(...).enqueue` when the device refuses to grow the
 * outbox for lack of space, so the app can say "storage is full, sync before
 * going on". The original error is kept in `cause`. The message is pt-BR; to
 * localize, show `t('tempest.storageFull.message')` (pt-BR and English in
 * `TEMPEST_MESSAGES`) when `code === 'storageFull'`.
 */
export class StorageFullError extends Error {
  /** Stable code, a native addition: `tempest.storageFull.message` in the catalog. */
  readonly code = 'storageFull' as const;

  /**
   * @param cause - The storage error.
   */
  constructor(cause: unknown) {
    super(STORAGE_FULL_MESSAGES['pt-BR']['tempest.storageFull.message'], { cause });
    this.name = 'StorageFullError';
  }
}

/**
 * Whether `error` — or an error it wraps in `cause`, `inner` or `failures` — is
 * a refused write for lack of space. Native divergence: besides the browser
 * error names, it recognises the SQLite / iOS file-system messages above.
 *
 * @param error - Anything thrown by a storage write.
 * @returns `true` for a quota error at any depth.
 */
export function isQuotaExceededError(error: unknown): boolean {
  const seen = new Set<unknown>();

  function check(value: unknown): boolean {
    if (typeof value !== 'object' || value === null || seen.has(value)) return false;
    seen.add(value);
    if (value instanceof StorageFullError) return true;
    const candidate = value as { name?: unknown; message?: unknown; inner?: unknown; cause?: unknown; failures?: unknown };
    if (typeof candidate.name === 'string' && QUOTA_ERROR_NAMES.includes(candidate.name)) return true;
    if (typeof candidate.message === 'string' && QUOTA_MESSAGE_PATTERN.test(candidate.message)) return true;
    if (check(candidate.inner) || check(candidate.cause)) return true;
    return Array.isArray(candidate.failures) && candidate.failures.some(check);
  }

  return check(error);
}
