import type { PropsWithChildren } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { Card } from '../Card';
import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';

/** Props of {@link ListSection}. Native-only component: the web SDK has no counterpart. */
export type ListSectionProps = PropsWithChildren<{
  /** Caption above the card, in the muted text color. Hidden when empty. */
  title?: string;
  /** Caption below the card, e.g. an explanation of the rows. Hidden when empty. */
  footer?: string;
  /** Style of the outer wrapper (title, card and footer). */
  style?: StyleProp<ViewStyle>;
}>;

/**
 * A titled group of rows: an optional caption, the children inside an
 * elevated `Card` with no padding, and an optional footer caption. Built for
 * {@link ListTile} rows, like a settings screen section.
 *
 * @param props - {@link ListSectionProps}.
 * @returns The section.
 *
 * @example
 * <ListSection title="Conta" footer="Os dados ficam só neste aparelho.">
 *   <ListTile title="Perfil" showChevron onPress={openProfile} />
 *   <ListTile title="Sair" onPress={signOut} />
 * </ListSection>
 */
export function ListSection({ title, footer, children, style }: ListSectionProps) {
  const styles = useStyles(createStyles);

  return (
    <View style={[styles.wrapper, style]}>
      {title ? (
        <ThemedText type="caption" themeColor="textMuted" style={styles.sectionTitle}>
          {title}
        </ThemedText>
      ) : null}

      <Card variant="elevated" padding="none" style={styles.card}>
        {children}
      </Card>

      {footer ? (
        <ThemedText type="caption" themeColor="textMuted" style={styles.footer}>
          {footer}
        </ThemedText>
      ) : null}
    </View>
  );
}
