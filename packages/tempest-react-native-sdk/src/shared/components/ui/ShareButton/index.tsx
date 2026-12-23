import type { StyleProp, ViewStyle } from 'react-native';

import {
  isNativeShareAvailable,
  openWhatsAppShare,
  shareNatively,
  type ShareOutcome,
} from '../../../../services/media/nativeShare';
import { useTheme } from '../../../hooks/useTheme';

import { Button, type ButtonSize, type ButtonVariant } from '../Button';
import { MediaIcon } from '../internal/MediaIcon';
import type { TempestLocale } from '../../../../services/i18n/tempestLocale';
import { useShareTexts } from './shareLabels';
import { buttonForegroundColor } from '../Button/styles.module';

export type { ShareOutcome };

/** Texts of {@link ShareButton}. */
export type ShareButtonLabels = {
  /** Label where the system share sheet opens. Default: `tempest.share.native` ("Compartilhar"). */
  native: string;
  /** Label where it falls back to `wa.me`. Default: `tempest.share.whatsapp` ("Compartilhar no WhatsApp"). */
  whatsapp: string;
};

/**
 * Props of {@link ShareButton}. Mirrors the web SDK `ShareButtonProps`.
 *
 * Platform divergences: `imageUrl` / `imageFileName` are dropped — React
 * Native's `Share` only carries text, and attaching a remote image would need
 * a file download module that is not a dependency; WhatsApp still builds the
 * preview card from the link's Open Graph tags. The default `variant` is
 * `"secondary"`, where the web defaults to `"outline"`.
 * `className` becomes `style`; `locale` is a native addition.
 */
export type ShareButtonProps = {
  /** The link being shared. */
  url: string;
  /** Title of the share sheet (Android dialog title, iOS subject). */
  title?: string;
  /** Message text. `url` is appended unless the text already contains it. */
  text?: string;
  /** Overrides for the default texts; they win over the catalog. */
  labels?: Partial<ShareButtonLabels>;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Button variant. Default `"secondary"`. */
  variant?: ButtonVariant;
  /** Button size. Default `"md"`. */
  size?: ButtonSize;
  /** Icon only — the label becomes the accessible name. */
  iconOnly?: boolean;
  fullWidth?: boolean;
  /** Called with the outcome of the system share sheet (never on the `wa.me` path). */
  onShare?: (outcome: ShareOutcome) => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * One "share" button that takes the path the platform supports: the system
 * share sheet on Android and iOS (and on browsers with `navigator.share`),
 * otherwise a `wa.me` link that says so. The choice is by capability, never
 * by user agent.
 *
 * @example
 * <ShareButton iconOnly title="Carona Picos → Teresina" url="https://app.example/s/42" />
 */
export function ShareButton({
  url,
  title,
  text,
  labels,
  locale,
  variant = 'secondary',
  size = 'md',
  iconOnly = false,
  fullWidth = false,
  onShare,
  style,
}: ShareButtonProps) {
  const theme = useTheme();
  const canShare = isNativeShareAvailable();
  const texts = useShareTexts(locale, labels);
  const label = canShare ? texts.native : texts.whatsapp;
  const icon = <MediaIcon name={canShare ? 'share' : 'message'} color={buttonForegroundColor(theme, variant)} size={16} />;

  const handlePress = async (): Promise<void> => {
    if (!canShare) {
      await openWhatsAppShare(text, url);
      return;
    }
    onShare?.(await shareNatively({ title, text, url }));
  };

  return (
    <Button
      label={label}
      variant={variant}
      size={size}
      iconOnly={iconOnly}
      fullWidth={fullWidth}
      leftIcon={icon}
      onPress={() => void handlePress()}
      style={style}
    />
  );
}
