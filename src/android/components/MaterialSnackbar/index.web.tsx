import { assertAndroidPlatform } from '../../platform';
import type { MaterialSnackbarProviderProps } from './index';

export {
  type MaterialSnackbarApi,
  type MaterialSnackbarOptions,
  type MaterialSnackbarResult,
  useMaterialSnackbar,
} from './context';
export type { MaterialSnackbarProviderProps } from './index';
export { type AndroidToastDuration, showAndroidToast } from './showAndroidToast';

/**
 * Web build of `MaterialSnackbarProvider`. `@expo/ui/jetpack-compose` has no
 * web build, so this variant never imports it. Like the native provider off
 * Android, it throws in development and renders only `children` in
 * production, where `useMaterialSnackbar().show` resolves `'dismissed'`.
 *
 * @param props - {@link MaterialSnackbarProviderProps}; only `children` is used.
 */
export function MaterialSnackbarProvider({ children }: MaterialSnackbarProviderProps) {
  assertAndroidPlatform('MaterialSnackbarProvider');
  return <>{children}</>;
}
