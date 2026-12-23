import { type ReactNode, useState } from 'react';
import {
  Pressable,
  type StyleProp,
  Text,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren } from '../../../utils/renderTextChildren';
import { COMMON_MESSAGES } from '../../../../services/i18n/messages/common';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { getAlertToneStyles } from '../Alert/styles.module';
import { createStyles } from './styles.module';

/**
 * Tone of a {@link Banner}. `'error'` is an alias of `'danger'`, the canonical name, and paints the same.
 */
export type BannerVariant = 'info' | 'success' | 'warning' | 'danger' | 'error';

/**
 * Props of {@link Banner}. Mirrors the web SDK `BannerProps`.
 *
 * Platform divergences: `className` becomes `style`, HTML div attributes
 * become `ViewProps`; `closeLabel` and `locale` are native additions (the
 * web SDK names the dismiss button only from the catalog).
 */
export type BannerProps = Omit<ViewProps, 'style' | 'children'> & {
  /** Visual variant. Default `"info"`; `'error'` is an alias of `'danger'`. */
  variant?: BannerVariant;
  /** Optional leading icon. Text content (including interpolation) is wrapped in a themed `Text`. */
  icon?: ReactNode;
  /** Optional title displayed before the description. */
  title?: ReactNode;
  /** Optional action (e.g. a `Button`) rendered on the right side. Text content is wrapped in a themed `Text`. */
  action?: ReactNode;
  /** Show a dismiss button on the right. */
  dismissible?: boolean;
  /** Callback fired after the dismiss button hides the banner. */
  onDismiss?: () => void;
  /** Accessible name of the dismiss button; wins over the catalog. Default: `tempest.common.close`. */
  closeLabel?: string;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Description. Text content (including interpolation) is wrapped in a themed `Text`. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Top-of-screen persistent notice for environment indicators, maintenance
 * windows or account warnings. Different from `Alert` (inline, near content).
 *
 * Like the web SDK, dismissal is uncontrolled: the banner hides itself and
 * then calls `onDismiss`. Exposes `role="status"` (polite live region).
 *
 * @example
 * <Banner variant="warning" dismissible onDismiss={track}>
 *   Sua assinatura expira em 3 dias.
 * </Banner>
 */
export function Banner({
  variant = 'info',
  icon,
  title,
  action,
  dismissible = false,
  onDismiss,
  closeLabel,
  locale,
  children,
  style,
  ...rest
}: BannerProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const text = useTempestText(COMMON_MESSAGES, locale);
  const [open, setOpen] = useState(true);

  if (!open) {
    return null;
  }

  const tone = getAlertToneStyles(theme, variant, 'soft');
  const border = { borderColor: tone.foreground };

  return (
    <View
      role="status"
      aria-live="polite"
      style={[styles.base, tone.container, border, style]}
      {...rest}>
      {icon ? (
        <View style={styles.icon}>
          {renderTextChildren(icon, [styles.description, tone.text])}
        </View>
      ) : null}
      <View style={styles.body}>
        {renderTextChildren(title, [styles.title, tone.text])}
        {renderTextChildren(children, [styles.description, tone.text])}
      </View>
      {action ? (
        <View style={styles.action}>
          {renderTextChildren(action, [styles.description, tone.text])}
        </View>
      ) : null}
      {dismissible ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel ?? text.t('tempest.common.close')}
          hitSlop={8}
          onPress={() => {
            setOpen(false);
            onDismiss?.();
          }}
          style={({ pressed }) => [styles.close, pressed && styles.closePressed]}>
          <Text style={[styles.closeGlyph, tone.text]}>×</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
