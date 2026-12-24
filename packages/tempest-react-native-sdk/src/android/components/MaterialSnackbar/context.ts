import type { SnackbarResult, SnackbarShowOptions } from '@expo/ui/jetpack-compose';
import { createContext, useContext } from 'react';

import { MissingProviderError } from '../../../shared/utils/missingProviderError';

import { assertAndroidPlatform } from '../../platform';

export type { SnackbarResult as MaterialSnackbarResult, SnackbarShowOptions as MaterialSnackbarOptions };

/** API returned by {@link useMaterialSnackbar}. */
export type MaterialSnackbarApi = {
  /**
   * Queues a snackbar. Resolves with `'actionPerformed'` when the action is
   * tapped, `'dismissed'` on timeout or close. Calls made while one is shown
   * wait their turn, as in Compose's `SnackbarHostState`.
   */
  show: (options: SnackbarShowOptions) => Promise<SnackbarResult>;
};

const fallbackApi: MaterialSnackbarApi = {
  show: () => Promise.resolve('dismissed'),
};

export const MaterialSnackbarContext = createContext<MaterialSnackbarApi | null>(null);

/**
 * Returns the API of the nearest {@link MaterialSnackbarProvider}.
 *
 * Android-only: throws in development on other platforms; in production it
 * returns an API whose `show` resolves `'dismissed'` without showing anything.
 *
 * @returns {@link MaterialSnackbarApi}.
 * @throws {MissingProviderError} When used outside a `MaterialSnackbarProvider` on Android.
 */
export function useMaterialSnackbar(): MaterialSnackbarApi {
  const supported = assertAndroidPlatform('useMaterialSnackbar');
  const api = useContext(MaterialSnackbarContext);
  if (!supported) {
    return fallbackApi;
  }
  if (!api) {
    throw new MissingProviderError(
      'useMaterialSnackbar',
      'MaterialSnackbarProvider',
      'useMaterialSnackbar must be used inside a MaterialSnackbarProvider.'
    );
  }
  return api;
}
