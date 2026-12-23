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

/**
 * Props of {@link ListTile}.
 *
 * Divergence: the web SDK `ListTile` names its slots `leading`/`trailing`,
 * takes `onClick` and `selected`, and accepts nodes as `title`/`subtitle`;
 * this one takes strings, `leftSlot`/`rightSlot`, `value` and a chevron.
 */
export type ListTileProps = {
  /** Main line, in the `smallBold` text style. */
  title: string;
  /** Second line under the title, in the secondary text color. Hidden when empty. */
  subtitle?: string;
  /** Short value on the trailing side, before `rightSlot` (e.g. the current setting). Hidden when empty. */
  value?: string;
  /** Node before the text, e.g. an `<Icon>` or an `<Avatar>`. */
  leftSlot?: ReactNode;
  /** Node on the trailing side, after `value`, e.g. a `<Switch>`. */
  rightSlot?: ReactNode;
  /** Show a `›` chevron at the end. Ignored when `trailingIcon` is set. Default `false`. */
  showChevron?: boolean;
  /** Node at the very end, replacing the chevron. */
  trailingIcon?: ReactNode;
  /**
   * Makes the row a `Pressable` with `accessibilityRole="button"` and a
   * pressed background. Without it the row is a plain `View`.
   */
  onPress?: PressableProps['onPress'];
  /** Dims the row and ignores presses (`accessibilityState.disabled`). Default `false`. */
  disabled?: boolean;
  /** Style of the inner row (padding, background), not of the pressable wrapper. */
  style?: StyleProp<ViewStyle>;
  /** Test id of the outer `View`/`Pressable`. */
  testID?: string;
};

/**
 * One settings-style row: optional leading node, a title with an optional
 * subtitle, and a trailing area with a value, a custom node and a chevron.
 * Group rows inside a {@link ListSection}.
 *
 * @param props - {@link ListTileProps}.
 * @returns The row, pressable when `onPress` is set.
 *
 * @example
 * <ListTile title="Notificações" subtitle="Push e e-mail" showChevron onPress={openNotifications} />
 * <ListTile title="Tema" value="Escuro" leftSlot={<Icon name="moon" />} />
 */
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
