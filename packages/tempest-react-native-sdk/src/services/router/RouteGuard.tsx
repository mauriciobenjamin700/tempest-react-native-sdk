import {
  type Href,
  useFocusEffect,
  useGlobalSearchParams,
  usePathname,
  useRouter,
  useSegments,
} from 'expo-router';
import { type ReactNode, useCallback } from 'react';

import { currentLocation } from './returnPath';
import type { RouteGuardResult } from './types';

/** Props of {@link RouteGuard}. Same as `tempest-react-sdk`. */
export interface RouteGuardProps {
  /** Whether access is allowed; `"pending"` renders {@link fallback}. */
  when: RouteGuardResult;
  /** Rendered while `when` is `"pending"`. Defaults to nothing. */
  fallback?: ReactNode;
  /** Where to redirect when `when` is `false` (default: `"/"`). */
  redirectTo?: string;
  /** Replace the current screen instead of pushing one (default: `true`). */
  replace?: boolean;
  /**
   * Send the blocked location along with the redirect so the login screen can
   * return there with `useReturnTo`. Default `false`.
   */
  preserveFrom?: boolean;
  /** Protected content, usually `<Slot />` or `<Stack />` in a guarded layout. */
  children: ReactNode;
}

/**
 * Declarative route guard for Expo Router: renders its children when `when` is
 * `true`, redirects when it is `false` and holds on `"pending"`.
 *
 * Divergences from the web SDK: Expo Router has no navigation state, so
 * `preserveFrom` sends the blocked location as the `from` search parameter
 * (`/login?from=%2Forders%3Fpage%3D2`), which `useReturnTo` reads back and
 * validates. The redirect runs when the screen gains focus, like Expo Router's
 * own `<Redirect>`. For guards on whole groups, Expo Router's `Stack.Protected`
 * is the native alternative; this component keeps the web API.
 *
 * @example
 * <RouteGuard when={isAuthenticated} redirectTo="/login" preserveFrom>
 *   <Slot />
 * </RouteGuard>
 */
export function RouteGuard({
  when,
  fallback = null,
  redirectTo = '/',
  replace = true,
  preserveFrom = false,
  children,
}: RouteGuardProps) {
  if (when === 'pending') return <>{fallback}</>;
  if (when) return <>{children}</>;
  return preserveFrom ? (
    <RedirectWithFrom to={redirectTo} replace={replace} />
  ) : (
    <GuardRedirect to={redirectTo} replace={replace} />
  );
}

/**
 * Navigates to the guard target on focus. `redirectTo` is a plain string, as in
 * the web SDK, so it is cast to `Href`: apps with Expo Router typed routes would
 * otherwise reject any path that is not one of their own literal routes.
 */
function GuardRedirect({ to, replace, from }: { to: string; replace: boolean; from?: string }) {
  const router = useRouter();
  useFocusEffect(
    useCallback(() => {
      const href = (from === undefined ? to : { pathname: to, params: { from } }) as Href;
      if (replace) router.replace(href);
      else router.push(href);
    }, [router, to, replace, from])
  );
  return null;
}

function RedirectWithFrom({ to, replace }: { to: string; replace: boolean }) {
  const pathname = usePathname();
  const segments = useSegments();
  const params = useGlobalSearchParams();
  return <GuardRedirect to={to} replace={replace} from={currentLocation(pathname, segments, params)} />;
}
