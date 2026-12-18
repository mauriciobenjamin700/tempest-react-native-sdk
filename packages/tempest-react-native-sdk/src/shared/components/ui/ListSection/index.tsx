import type { PropsWithChildren } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { Card } from '../Card';
import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';

export type ListSectionProps = PropsWithChildren<{
  title?: string;
  footer?: string;
  style?: StyleProp<ViewStyle>;
}>;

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
