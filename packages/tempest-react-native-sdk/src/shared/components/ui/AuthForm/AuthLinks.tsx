import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Linking, Pressable, type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { createStyles } from './styles.module';

/**
 * Accepts in-app routes (`/login`) and `http(s)` URLs only, the native
 * counterpart of the web `safeLinkUrl` allowlist: a `javascript:` or unknown
 * scheme renders no link, which is the same outcome as an unset route.
 */
export function vetAuthHref(to: string | undefined): string | undefined {
  if (to === undefined) return undefined;
  const value = to.trim();
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  return /^https?:\/\//i.test(value) ? value : undefined;
}

/** Opens a vetted destination: external URLs in the browser, routes through Expo Router. */
export function navigateAuthHref(href: string): void {
  if (/^https?:/i.test(href)) {
    void Linking.openURL(href);
    return;
  }
  router.push(href as Href);
}

/** An inline auth action rendered as a link; `null` for an unsafe destination. */
export function AuthLink({
  to,
  children,
  style,
}: {
  to: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useStyles(createStyles);
  const href = vetAuthHref(to);
  if (href === undefined) return null;
  return (
    <Pressable accessibilityRole="link" onPress={() => navigateAuthHref(href)} style={style}>
      {renderTextChildren(children, styles.link)}
    </Pressable>
  );
}

/** The "Não tem uma conta? Cadastre-se" line; `null` without a safe destination. */
export function AuthPrompt({ prompt, label, to }: { prompt: ReactNode; label: ReactNode; to: string | undefined }) {
  const styles = useStyles(createStyles);
  const href = vetAuthHref(to);
  if (href === undefined) return null;
  return (
    <View style={styles.prompt}>
      {renderTextChildren(prompt, styles.promptText)}
      <AuthLink to={href}>{label}</AuthLink>
    </View>
  );
}

/** Divider with a centered word, drawn above the social buttons. */
export function AuthDivider({ label }: { label: string }) {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.dividerRow} accessibilityRole="none">
      <View style={styles.dividerLine} />
      <Text style={styles.dividerText}>{label}</Text>
      <View style={styles.dividerLine} />
    </View>
  );
}
