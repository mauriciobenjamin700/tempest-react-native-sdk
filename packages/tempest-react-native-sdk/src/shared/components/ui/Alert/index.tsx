import type { ReactNode } from 'react';
import {
  Pressable,
  type StyleProp,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren } from '../../../utils/renderTextChildren';
import { COMMON_MESSAGES } from '../../../../services/i18n/messages/common';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { createStyles, getAlertToneStyles } from './styles.module';

/**
 * Tone of an {@link Alert}. `'error'` is an alias of `'danger'`, the canonical name, and paints the same.
 */
export type AlertVariant = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'error';
export type AlertAppearance = 'soft' | 'solid' | 'outline';

/**
 * Props of {@link Alert}. Mirrors the web SDK `AlertProps`.
 *
 * Platform divergences: `className` becomes `style`, HTML div attributes
 * become `ViewProps`; `closeLabel` and `locale` are native additions.
 */
export type AlertProps = Omit<ViewProps, 'style' | 'children'> & {
  /** Tone of the notice. Default `"info"`; `'error'` is an alias of `'danger'`. */
  variant?: AlertVariant;
  /** Visual style: soft (tinted bg, default), solid (filled), outline (bordered). */
  appearance?: AlertAppearance;
  /** Optional heading. Text content (including interpolation) is wrapped in a themed `Text`. */
  title?: ReactNode;
  /** Optional body text. Text content (including interpolation) is wrapped in a themed `Text`. */
  description?: ReactNode;
  /** Optional leading icon. Text content (including interpolation) is wrapped in a themed `Text`. */
  icon?: ReactNode;
  /** Show a close button and invoke this when it is pressed. */
  onClose?: () => void;
  /** Accessible name of the close button; wins over the catalog. Default: `tempest.common.close`. */
  closeLabel?: string;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Extra content under the description. Text content (including interpolation) is wrapped in a `Text`. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Inline alert / notice with tone (neutral/info/success/warning/danger) and
 * appearance (soft/solid/outline). Accepts an optional `icon`, `title`,
 * `description` and a dismiss button via `onClose`.
 *
 * Exposes `role="alert"` and `aria-live="assertive"` so Android and web
 * screen readers announce it; iOS has no live regions, so there it is read on
 * focus.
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
  locale,
  children,
  style,
  ...rest
}: AlertProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const text = useTempestText(COMMON_MESSAGES, locale);
  const tone = getAlertToneStyles(theme, variant, appearance);

  return (
    <View
      role="alert"
      aria-live="assertive"
      style={[styles.base, tone.container, style]}
      {...rest}>
      {icon ? (
        <View style={styles.icon}>
          {renderTextChildren(icon, [styles.description, tone.text])}
        </View>
      ) : null}
      <View style={styles.content}>
        {renderTextChildren(title, [styles.title, tone.text])}
        {renderTextChildren(description, [styles.description, tone.text])}
        {renderTextChildren(children, [styles.description, tone.text])}
      </View>
      {onClose ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel ?? text.t('tempest.common.close')}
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
