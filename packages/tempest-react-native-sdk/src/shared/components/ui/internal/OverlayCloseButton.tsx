import { Pressable, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '../../../hooks/useTheme';

/** Props of {@link OverlayCloseButton}. */
export type OverlayCloseButtonProps = {
  /** Accessible name, e.g. `"Fechar"`. */
  label: string;
  onPress: () => void;
  /** Glyph size in px. Default `18`. */
  size?: number;
  /** Glyph color. Default: the theme's secondary text. */
  color?: string;
  testID?: string;
};

/**
 * The "×" button shared by the SDK overlays (Modal, Drawer, Toast). Same
 * glyph as the web SDK's `CloseIcon`, drawn with `react-native-svg`, with an
 * 8px hit slop so it meets the touch-target size on phones.
 */
export function OverlayCloseButton({
  label,
  onPress,
  size = 18,
  color,
  testID,
}: OverlayCloseButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        { borderRadius: theme.radius.sm, padding: theme.spacing.xs },
        pressed && styles.pressed,
      ]}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M6 6l12 12M6 18L18 6"
          stroke={color ?? theme.colors.textSecondary}
          strokeWidth={2}
          strokeLinecap="round"
        />
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
