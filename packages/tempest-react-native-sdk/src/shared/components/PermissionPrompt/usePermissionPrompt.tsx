import { useCallback, useContext, useMemo } from 'react';

import type { PermissionAsk } from '../../../services/permissions/promptTypes';
import { loadPermissionDriver } from '../../../services/permissions/runtime';
import { MissingProviderError } from '../../utils/missingProviderError';

import { ModalsPresenterContext } from '../ui/ModalsManager/presenter';
import { askWith } from './askCore';

/** Value returned by {@link usePermissionPrompt}. */
export type UsePermissionPromptResult = {
  /** Shows the prompt for `kind` when needed and resolves the resulting status. */
  ask: PermissionAsk;
};

/**
 * Imperative pre-permission prompt for flows outside a screen (a button
 * handler, a push opt-in, a recorder): `ask(kind, options?)` shows a
 * `PermissionPrompt` through the nearest `ModalsProvider` and resolves the
 * status once it closes. The system dialog runs only after "Permitir"; an
 * already granted permission resolves `granted` without showing anything.
 *
 * Concurrent `ask` calls for the same `kind` under one provider share a
 * single prompt and promise. With `cooldownDays`, after "Agora não" the next
 * asks resolve the current status (`undetermined`/`denied`) without showing
 * the prompt for that many days; the dismissal is kept in `storage`
 * (default AsyncStorage, else memory with a development warning).
 *
 * `ask` rejects when the status cannot be read, e.g.
 * `PermissionModuleUnavailableError` when the peer is missing.
 *
 * @returns `{ ask }`, stable for the provider's lifetime.
 * @throws {MissingProviderError} Outside a `ModalsProvider`.
 *
 * @example
 * const { ask } = usePermissionPrompt();
 * const onScan = async () => { if ((await ask('camera')) === 'granted') router.push('/scan'); };
 */
export function usePermissionPrompt(): UsePermissionPromptResult {
  const presenter = useContext(ModalsPresenterContext);
  if (presenter === null) {
    throw new MissingProviderError('usePermissionPrompt', 'ModalsProvider');
  }
  const ask = useCallback<PermissionAsk>(
    (kind, options = {}) => askWith(presenter, kind, options, loadPermissionDriver),
    [presenter],
  );
  return useMemo(() => ({ ask }), [ask]);
}
