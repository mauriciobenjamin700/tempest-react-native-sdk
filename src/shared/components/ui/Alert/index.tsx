import type { ReactNode } from 'react';
import {
  Pressable,
  type StyleProp,
  Text,
  type TextStyle,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useStyles, useTheme } from '@/shared/hooks';

import { createStyles, getAlertToneStyles } from './styles.module';

export type AlertVariant = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type AlertAppearance = 'soft' | 'solid' | 'outline';

/**
 * Props of {@link Alert}. Mirrors the web SDK `AlertProps`.
 *
 * Platform divergences: `className` becomes `style`, HTML div attributes
 * become `ViewProps`, and `closeLabel` defaults to the fixed PT-BR "Fechar"
 * because the native SDK has no i18n catalog.
 */
export type AlertProps = Omit<ViewProps, 'style' | 'children'> & {
  /** Tone of the notice. Default `"info"`. */
  variant?: AlertVariant;
  /** Visual style: soft (tinted bg, default), solid (filled), outline (bordered). */
  appearance?: AlertAppearance;
  /** Optional heading. Strings are wrapped in a themed `Text`. */
  title?: ReactNode;
  /** Optional body text. Strings are wrapped in a themed `Text`. */
  description?: ReactNode;
  /** Optional leading icon. */
  icon?: ReactNode;
  /** Show a close button and invoke this when it is pressed. */
  onClose?: () => void;
  /** Accessible name of the close button. Default `"Fechar"`. */
  closeLabel?: string;
  /** Extra content under the description. Strings are wrapped in a `Text`. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

function renderText(node: ReactNode, style: StyleProp<TextStyle>) {
  if (node === null || node === undefined || node === false || node === '') {
    return null;
  }
  if (typeof node === 'string' || typeof node === 'number') {
    return <Text style={style}>{node}</Text>;
  }
  return node;
}

/**
 * Inline alert / notice with tone (neutral/info/success/warning/danger) and
 * appearance (soft/solid/outline). Accepts an optional `icon`, `title`,
 * `description` and a dismiss button via `onClose`.
 *
 * Exposes `role="alert"` so screen readers announce it on native (live
 * region) and web (ARIA alert).
 *
 * @example
 * <Alert variant="danger" title="Falha" description="Tente de novo." onClose={hide} />
 */
export function Alert({
  variant = 'info',
  appearance = 'soft',
  title,
  description,
  icon,
  onClose,
  closeLabel,
  children,
  style,
  ...rest
}: AlertProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const tone = getAlertToneStyles(theme, variant, appearance);

  return (
    <View
      role="alert"
      style={[styles.base, tone.container, style]}
      {...rest}>
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <View style={styles.content}>
        {renderText(title, [styles.title, tone.text])}
        {renderText(description, [styles.description, tone.text])}
        {renderText(children, [styles.description, tone.text])}
      </View>
      {onClose ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel ?? 'Fechar'}
          hitSlop={8}
          onPress={onClose}
          style={({ pressed }) => [styles.close, pressed && styles.closePressed]}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
            <Path
              d="M6 6l12 12M18 6L6 18"
              stroke={tone.foreground}
              strokeWidth={2}
              strokeLinecap="round"
            />
          </Svg>
        </Pressable>
      ) : null}
    </View>
  );
}
