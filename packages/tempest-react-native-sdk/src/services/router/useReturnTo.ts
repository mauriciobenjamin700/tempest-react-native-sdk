import { type Href, useLocalSearchParams } from 'expo-router';

import { safeReturnPath } from './returnPath';

/**
 * Where the login screen should send the user back to after signing in.
 *
 * Reads the `from` search parameter that `<RouteGuard preserveFrom>` writes and
 * returns it only when it is an in-app path; anything else (missing, an
 * absolute URL, `//host`) yields `fallback`, so the value is safe to hand to
 * `router.replace`. Divergence: the web SDK reads `location.state.from`; Expo
 * Router has no navigation state, so the value travels as a search parameter.
 *
 * The result is typed `Href & string`: plain `string` without typed routes,
 * and the app's route strings with Expo Router typed routes, so it goes
 * straight into `router.replace` either way. It is a cast, like
 * `RouteGuard`'s `redirectTo`: the path is only checked to be in-app, not to
 * match one of the app's routes.
 *
 * @example
 * const returnTo = useReturnTo('/home');
 * const onSignedIn = () => router.replace(returnTo);
 *
 * @param fallback Destination when there is no valid `from` (default: `"/"`).
 * @returns An in-app path to navigate to.
 */
export function useReturnTo(fallback: string = '/'): Href & string {
  const { from } = useLocalSearchParams<{ from?: string | string[] }>();
  const value = Array.isArray(from) ? from[0] : from;
  return (safeReturnPath(value) ?? fallback) as Href & string;
}
