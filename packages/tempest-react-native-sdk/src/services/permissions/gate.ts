import { MissingProviderError } from '../../shared/utils/missingProviderError';

import type { PermissionAsk, PermissionPromptGate, PermissionPromptSetting } from './promptTypes';
import type { PermissionDriver, PermissionKind, PermissionStatus } from './types';

/**
 * Runs an integration's permission request through the prompt.
 *
 * @param gate The `ask`, alone or with prompt options.
 * @param kind Which permission.
 * @param driver The integration's own read/request pair (e.g. push creates the
 *   Android channel before the system dialog); options' `driver` wins.
 * @returns The status the prompt resolved.
 */
export function askThroughGate(
  gate: PermissionPromptGate,
  kind: PermissionKind,
  driver?: PermissionDriver,
): Promise<PermissionStatus> {
  if (typeof gate === 'function') return gate(kind, driver ? { driver } : undefined);
  const { ask, ...options } = gate;
  return ask(kind, { ...options, driver: options.driver ?? driver });
}

/**
 * Turns a hook's `prompt` setting into a gate.
 *
 * @param setting `true`, prompt options, or off (`false`/`undefined`).
 * @param ask The `ask` of the nearest `ModalsProvider`, or `null`.
 * @param hook Name of the hook, for the error.
 * @returns The gate, or `null` when the prompt is off.
 * @throws {MissingProviderError} When the prompt is on outside a `ModalsProvider`.
 */
export function gateFromSetting(
  setting: PermissionPromptSetting | undefined,
  ask: PermissionAsk | null,
  hook: string,
): PermissionPromptGate | null {
  if (!setting) return null;
  if (!ask) {
    throw new MissingProviderError(hook, 'ModalsProvider', `${hook} with \`prompt\` must be used within a <ModalsProvider>`);
  }
  return setting === true ? ask : { ...setting, ask };
}
