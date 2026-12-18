import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { Button } from '../Button';
import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';

export type EmptyStateProps = {
  icon?: ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  style,
}: EmptyStateProps) {
  const styles = useStyles(createStyles);

  return (
    <View style={[styles.container, style]}>
      {icon ? <View style={styles.iconWrapper}>{icon}</View> : null}

      <View style={styles.textGroup}>
        <ThemedText type="heading" style={styles.title}>
          {title}
        </ThemedText>
        {description ? (
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={styles.description}>
            {description}
          </ThemedText>
        ) : null}
      </View>

      {actionLabel && onAction ? (
        <Button
          label={actionLabel}
          onPress={onAction}
          variant="primary"
          size="md"
          style={styles.action}
        />
      ) : null}
    </View>
  );
}
