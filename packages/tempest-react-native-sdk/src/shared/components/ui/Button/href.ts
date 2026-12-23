import type { Href } from 'expo-router';
import { Linking } from 'react-native';

import { vettedHref } from '../../../../services/utils/safe-url';

/**
 * The destination a `Button` may navigate to, or `undefined` when it must
 * render as a disabled link.
 *
 * Uses the SDK's `vettedHref` allowlist (`http:`, `https:`, `mailto:`,
 * `tel:`, `sms:` and relative URLs), the same one the web `Button` applies.
 * A protocol-relative URL (`//host/path`) is refused too: a native app has
 * no page scheme for it to inherit, so neither the router nor `Linking` can
 * open it.
 *
 * @param raw - The `href` prop as the app passed it.
 * @returns The vetted destination, or `undefined`.
 */
export function resolveButtonHref(raw: string | undefined): string | undefined {
  const href = vettedHref(raw);
  if (href === undefined || href.trim().startsWith('//')) return undefined;
  return href;
}

/**
 * Opens a destination already vetted by {@link resolveButtonHref}: a URL with
 * a scheme goes to the system through `Linking.openURL` (a refusal is
 * swallowed, the press simply does nothing), anything else is an in-app route
 * pushed through Expo Router.
 *
 * `expo-router` is required here, at press time, not imported at the top of
 * the module: `Button` is rendered by charts, forms and states that never
 * navigate, and a top-level import would load the router (and the Expo
 * modules it pulls in) for every one of them.
 *
 * @param href - A vetted destination.
 */
export function openButtonHref(href: string): void {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href.trim())) {
    Linking.openURL(href).catch(() => undefined);
    return;
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { router } = require('expo-router') as typeof import('expo-router');
  router.push(href as Href);
}
