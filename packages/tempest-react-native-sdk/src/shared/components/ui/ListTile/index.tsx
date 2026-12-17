import type { ReactNode } from 'react';
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';

export type ListTileProps = {
  title: string;
  subtitle?: string;
  value?: string;
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  showChevron?: boolean;
  trailingIcon?: ReactNode;
  onPress?: PressableProps['onPress'];
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function ListTile({
  title,
  subtitle,
  value,
  leftSlot,
  rightSlot,
  showChevron = false,
  trailingIcon,
  onPress,
  disabled = false,
  style,
  testID,
}: ListTileProps) {
  const styles = useStyles(createStyles);

  const content = (
    <View style={[styles.row, disabled && styles.disabled, style]}>
      {leftSlot ? <View style={styles.leftSlot}>{leftSlot}</View> : null}

      <View style={styles.textGroup}>
        <ThemedText type="smallBold">{title}</ThemedText>
        {subtitle ? (
          <ThemedText type="caption" themeColor="textSecondary">
            {subtitle}
          </ThemedText>
        ) : null}
      </View>

      <View style={styles.trailing}>
        {value ? (
          <ThemedText type="small" themeColor="textSecondary">
            {value}
          </ThemedText>
        ) : null}
        {rightSlot}
        {trailingIcon ??
          (showChevron ? (
            <ThemedText
              type="small"
              themeColor="textMuted"
              style={styles.chevron}>
              ›
            </ThemedText>
          ) : null)}
      </View>
    </View>
  );

  if (!onPress) {
    return (
      <View testID={testID} accessibilityState={{ disabled }}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => pressed && !disabled && styles.rowPressed}>
      {content}
    </Pressable>
  );
}
