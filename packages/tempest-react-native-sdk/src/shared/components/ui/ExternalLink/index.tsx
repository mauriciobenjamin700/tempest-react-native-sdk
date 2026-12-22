import { type Href, Link } from 'expo-router';
import { openBrowserAsync, WebBrowserPresentationStyle } from 'expo-web-browser';
import type { ComponentProps } from 'react';

import { useStyles } from '../../../hooks/useStyles';

import { createStyles, resolveExternalLinkStyle } from './styles.module';

/** Props for {@link ExternalLink}: every Expo Router `Link` prop, with a string `href`. */
export type ExternalLinkProps = Omit<ComponentProps<typeof Link>, 'href'> & {
  href: Href & string;
};

/**
 * Link to an external URL. On web it is a `target="_blank"` anchor; on Android
 * and iOS the press opens the URL in the in-app browser
 * (`expo-web-browser`) instead of leaving the app.
 *
 * The app's `onPress` runs first, with the press event. Calling
 * `event.preventDefault()` there cancels the default action: the in-app
 * browser is not opened on native, and the anchor does not navigate on web.
 *
 * @param props - {@link ExternalLinkProps}.
 * @returns The link element.
 */
export function ExternalLink({ href, style, onPress, ...rest }: ExternalLinkProps) {
  const styles = useStyles(createStyles);

  return (
    <Link
      target="_blank"
      style={resolveExternalLinkStyle(rest.asChild, style, styles.link)}
      {...rest}
      href={href}
      onPress={async (event) => {
        onPress?.(event);
        if (event.defaultPrevented) return;
        if (process.env.EXPO_OS !== 'web') {
          event.preventDefault();
          await openBrowserAsync(href, {
            presentationStyle: WebBrowserPresentationStyle.AUTOMATIC,
          });
        }
      }}
    />
  );
}
