import type { StorageAdapter } from '../../storage/types';

import type { PermissionKind } from './types';

/** Prefix of the key holding when the user last answered "Agora não" to a prompt. */
export const PERMISSION_PROMPT_DISMISSED_KEY = '@tempest/permission-prompt-dismissed';

const DAY_MS = 24 * 60 * 60 * 1000;

function keyOf(kind: PermissionKind): string {
  return `${PERMISSION_PROMPT_DISMISSED_KEY}/${kind}`;
}

/**
 * Whether the prompt of `kind` was dismissed less than `days` days ago.
 * An unreadable store or a malformed value counts as "not dismissed", so the
 * prompt shows rather than silently staying hidden.
 *
 * @param storage Where the dismissal lives.
 * @param kind Which permission.
 * @param days Cooldown length.
 * @param now Current time in ms.
 * @returns `true` while the cooldown lasts.
 */
export async function isPromptCoolingDown(
  storage: StorageAdapter,
  kind: PermissionKind,
  days: number,
  now: number = Date.now(),
): Promise<boolean> {
  try {
    const raw = await storage.getItem(keyOf(kind));
    const at = raw === null ? Number.NaN : Number(raw);
    return Number.isFinite(at) && now - at < days * DAY_MS;
  } catch {
    return false;
  }
}

/**
 * Records that the user dismissed the prompt of `kind` now. A failing store
 * is ignored: the next `ask` just shows the prompt again.
 *
 * @param storage Where the dismissal lives.
 * @param kind Which permission.
 * @param now Current time in ms.
 */
export async function markPromptDismissed(
  storage: StorageAdapter,
  kind: PermissionKind,
  now: number = Date.now(),
): Promise<void> {
  try {
    await storage.setItem(keyOf(kind), String(now));
  } catch {
    return;
  }
}
