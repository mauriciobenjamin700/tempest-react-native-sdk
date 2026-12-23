import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { badgePaint } from './paint';
import { createStyles } from './styles.module';

/** Tone of a {@link Badge}. Same names as the web SDK `BadgeVariant`. */
export type BadgeVariant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
/**
 * Tone accepted by the deprecated `tone` prop: every {@link BadgeVariant}
 * plus `'accent'`, the original native name of `'primary'`.
 *
 * @deprecated Use {@link BadgeVariant} and `variant`; `'accent'` is `'primary'`.
 */
export type BadgeTone = BadgeVariant | 'accent';
/** Visual style: `soft` (tinted fill), `solid` (filled), `outline` (bordered). */
export type BadgeAppearance = 'soft' | 'solid' | 'outline';
/** Padding and type step of a {@link Badge}. */
export type BadgeSize = 'sm' | 'md' | 'lg';
/** Corner shape: `pill` (fully rounded) or `square` (slightly rounded). */
export type BadgeShape = 'pill' | 'square';

/**
 * Props of {@link Badge}. Same API as the web SDK `BadgeProps` (`children`,
 * `variant`, `appearance`, `size`, `shape`, `dot`).
 *
 * Platform divergences: `className` → `style`; `label` and `tone` are the
 * original native names, kept as aliases (`children` and `variant` win when
 * both are set).
 */
export type BadgeProps = {
  /** Content. Text is wrapped in a `Text`. */
  children?: ReactNode;
  /** Text content; same as `children`, which wins when both are set. */
  label?: string;
  /** Tone. Default `'neutral'`. */
  variant?: BadgeVariant;
  /** @deprecated Use `variant` (web SDK name); `'accent'` maps to `'primary'`. */
  tone?: BadgeTone;
  /** Visual style. Default `'soft'`. */
  appearance?: BadgeAppearance;
  /** Size step. Default `'md'`. */
  size?: BadgeSize;
  /** Corner shape. Default `'pill'`. */
  shape?: BadgeShape;
  /** Leading status dot in the badge color, hidden from screen readers. Default `false`. */
  dot?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * Small status label: a pill (or square) in one of six tones and three
 * appearances, with an optional leading dot.
 *
 * @example
 * <Badge variant="success" dot>Ativo</Badge>
 * <Badge variant="danger" appearance="solid" size="sm">3</Badge>
 */
export function Badge({
  children,
  label,
  variant,
  tone,
  appearance = 'soft',
  size = 'md',
  shape = 'pill',
  dot = false,
  style,
  testID,
}: BadgeProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const resolved: BadgeVariant = variant ?? (tone === 'accent' ? 'primary' : tone) ?? 'neutral';
  const paint = badgePaint(theme, resolved, appearance);

  return (
    <View
      testID={testID}
      style={[styles.base, styles[`size_${size}`], shape === 'square' && styles.square, paint.box, style]}>
      {dot ? (
        <View
          testID={testID ? `${testID}-dot` : undefined}
          aria-hidden
          style={[styles.dot, { backgroundColor: paint.text.color }]}
        />
      ) : null}
      {renderTextChildren(children ?? label, [styles.label, styles[`label_${size}`], paint.text])}
    </View>
  );
}
