import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { useStyles } from '../../hooks/useStyles';

import { ThemedText } from '../ui/ThemedText';
import { createStyles } from './styles.module';

/** Props of {@link SheetHeader}. */
export type SheetHeaderProps = {
  title?: string;
  subtitle?: string;
  headerRight?: ReactNode;
  closeIcon?: ReactNode;
  /** Resolved accessible name of the close button. */
  closeLabel: string;
  onClose: () => void;
};

/**
 * Title row of `BottomSheet`: title and subtitle on the left, `headerRight`
 * and the close button on the right. Internal.
 */
export function SheetHeader({ title, subtitle, headerRight, closeIcon, closeLabel, onClose }: SheetHeaderProps) {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.headerRow}>
      <View style={styles.headerText}>
        {title ? <ThemedText type="heading">{title}</ThemedText> : null}
        {subtitle ? (
          <ThemedText type="caption" themeColor="textSecondary">
            {subtitle}
          </ThemedText>
        ) : null}
      </View>

      <View style={styles.headerActions}>
        {headerRight}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          hitSlop={8}
          onPress={onClose}
          style={({ pressed }) => [styles.closeButton, pressed && styles.closeButtonPressed]}>
          {closeIcon ?? (
            <ThemedText type="heading" themeColor="textMuted" style={styles.closeGlyph}>
              ×
            </ThemedText>
          )}
        </Pressable>
      </View>
    </View>
  );
}
