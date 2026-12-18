import { Pressable, type StyleProp, type ViewStyle } from 'react-native';

import {
  isNativeShareAvailable,
  openWhatsAppShare,
  shareNatively,
  type ShareOutcome,
} from '../../../../services/media/nativeShare';
import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';

import { Button, type ButtonSize, type ButtonVariant } from '../Button';
import { MediaIcon } from '../internal/MediaIcon';
import { SHARE_LABELS, shareIconColor } from './shareLabels';
import { createStyles } from './styles.module';

export type { ShareOutcome };

/** Texts of {@link ShareButton}. */
export type ShareButtonLabels = {
  /** Label where the system share sheet opens. Default `"Compartilhar"`. */
  native: string;
  /** Label where it falls back to `wa.me`. Default `"Compartilhar no WhatsApp"`. */
  whatsapp: string;
};

/**
 * Props of {@link ShareButton}. Mirrors the web SDK `ShareButtonProps`.
 *
 * Platform divergences: `imageUrl` / `imageFileName` are dropped — React
 * Native's `Share` only carries text, and attaching a remote image would need
 * a file download module that is not a dependency; WhatsApp still builds the
 * preview card from the link's Open Graph tags. `variant` uses the native
 * `ButtonVariant` (`"secondary"` stands in for the web `"outline"`).
 * `className` becomes `style`.
 */
export type ShareButtonProps = {
  /** The link being shared. */
  url: string;
  /** Title of the share sheet (Android dialog title, iOS subject). */
  title?: string;
  /** Message text. `url` is appended unless the text already contains it. */
  text?: string;
  /** Overrides for the default texts. */
  labels?: Partial<ShareButtonLabels>;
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
  variant = 'secondary',
  size = 'md',
  iconOnly = false,
  fullWidth = false,
  onShare,
  style,
}: ShareButtonProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const canShare = isNativeShareAvailable();
  const label = canShare ? (labels?.native ?? SHARE_LABELS.native) : (labels?.whatsapp ?? SHARE_LABELS.whatsapp);
  const icon = <MediaIcon name={canShare ? 'share' : 'message'} color={shareIconColor(theme, variant)} size={16} />;

  const handlePress = async (): Promise<void> => {
    if (!canShare) {
      await openWhatsAppShare(text, url);
      return;
    }
    onShare?.(await shareNatively({ title, text, url }));
  };

  if (iconOnly) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => void handlePress()}
        style={({ pressed }) => [
          styles.iconOnly,
          styles[`size_${size}`],
          styles[`variant_${variant}`],
          pressed && styles.pressed,
          style,
        ]}>
        {icon}
      </Pressable>
    );
  }

  return (
    <Button
      label={label}
      variant={variant}
      size={size}
      leftIcon={icon}
      onPress={() => void handlePress()}
      style={[fullWidth && styles.fullWidth, style]}
    />
  );
}
