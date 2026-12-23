import { useContext, useMemo } from 'react';

import type { PermissionAsk } from '../../../services/permissions/promptTypes';
import type { PermissionDriver, PermissionKind } from '../../../services/permissions/types';

import { ModalsPresenterContext } from '../ui/ModalsManager/presenter';
import { askWith } from './askCore';

function driverRequired(kind: PermissionKind): PermissionDriver {
  throw new Error(`The "${kind}" prompt of an SDK integration needs a driver.`);
}

/**
 * The `ask` behind `usePermissionPrompt`, for the SDK integrations (push,
 * geolocation, recorder, camera) that reach for it only when the app opted
 * in with `prompt`, so they do not require a `ModalsProvider` otherwise.
 * Every integration passes its own `driver`, so this hook never loads the
 * Expo permission modules and keeps them out of the integration's subpath.
 *
 * @returns `ask`, or `null` outside a `ModalsProvider`.
 */
export function useOptionalPermissionAsk(): PermissionAsk | null {
  const presenter = useContext(ModalsPresenterContext);
  return useMemo<PermissionAsk | null>(
    () => (presenter ? (kind, options = {}) => askWith(presenter, kind, options, driverRequired) : null),
    [presenter],
  );
}
