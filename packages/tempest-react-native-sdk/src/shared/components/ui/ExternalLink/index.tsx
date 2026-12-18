import { type Href, Link } from 'expo-router';
import { openBrowserAsync, WebBrowserPresentationStyle } from 'expo-web-browser';
import type { ComponentProps } from 'react';

import { useStyles } from '../../../hooks/useStyles';

import { createStyles, resolveExternalLinkStyle } from './styles.module';

export type ExternalLinkProps = Omit<ComponentProps<typeof Link>, 'href'> & {
  href: Href & string;
};

export function ExternalLink({ href, style, ...rest }: ExternalLinkProps) {
  const styles = useStyles(createStyles);

  return (
    <Link
      target="_blank"
      style={resolveExternalLinkStyle(rest.asChild, style, styles.link)}
      {...rest}
      href={href}
      onPress={async (event) => {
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
