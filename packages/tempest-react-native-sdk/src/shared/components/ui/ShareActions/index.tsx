import { type StyleProp, Text, TextInput, View, type ViewStyle } from 'react-native';

import { isNativeShareAvailable, openWhatsAppShare, shareNatively, type ShareOutcome } from '../../../../services/media/nativeShare';
import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';

import { Button, type ButtonSize, type ButtonVariant } from '../Button';
import { MediaIcon } from '../internal/MediaIcon';
import { buttonForegroundColor } from '../Button/styles.module';
import type { TempestLocale } from '../../../../services/i18n/tempestLocale';
import { type ShareTexts, useShareTexts } from '../ShareButton/shareLabels';
import { createStyles } from './styles.module';
import { useCopyState } from './useCopyState';

/** One button of {@link ShareActions}. */
export type ShareAction = 'whatsapp' | 'native' | 'copy';

/** Texts of {@link ShareActions}. Defaults: the `tempest.share.*` catalog keys. */
export type ShareActionsLabels = ShareTexts;

/**
 * Props of {@link ShareActions}. Mirrors the web SDK `ShareActionsProps`.
 *
 * Platform divergences: `imageUrl` / `imageFileName` are dropped (see
 * `ShareButton`); copy goes through `expo-clipboard`, so the manual field only
 * appears where the clipboard refuses (some browsers). `variant` uses the
 * native `ButtonVariant`. `className` becomes `style`; `locale` is native.
 */
export type ShareActionsProps = {
  /** The link being shared — what "copy" copies and what the WhatsApp text ends with. */
  url: string;
  /** Title of the share sheet. */
  title?: string;
  /** Message text. `url` is appended on WhatsApp unless already present. */
  text?: string;
  /** Which buttons, in order. Default `["whatsapp", "native", "copy"]`. */
  actions?: readonly ShareAction[];
  /** Overrides for any default text; they win over the catalog. */
  labels?: Partial<ShareActionsLabels>;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Button variant. Default `"secondary"`. */
  variant?: ButtonVariant;
  /** Button size. Default `"md"`. */
  size?: ButtonSize;
  /** Accessible name of the group. Defaults to the `native` label. */
  'aria-label'?: string;
  /** Called with the outcome of the system share sheet. */
  onShare?: (outcome: ShareOutcome) => void;
  /** Called after "copy": `true` when the clipboard took the link. */
  onCopy?: (copied: boolean) => void;
  style?: StyleProp<ViewStyle>;
};

const DEFAULT_ACTIONS: readonly ShareAction[] = ['whatsapp', 'native', 'copy'];

/**
 * Ready "share" buttons: WhatsApp (`wa.me` deep link), the system share sheet
 * (only where it exists) and "copy link" (with a long-press fallback field).
 * Success of the copy is announced through a live region.
 *
 * @example
 * <ShareActions title="Carona" text="Sexta, 07:05" url="https://app.example/s/42" />
 */
export function ShareActions({
  url,
  title,
  text,
  actions = DEFAULT_ACTIONS,
  labels,
  locale,
  variant = 'secondary',
  size = 'md',
  'aria-label': ariaLabel,
  onShare,
  onCopy,
  style,
}: ShareActionsProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const label = useShareTexts(locale, labels);
  const copy = useCopyState(url, onCopy);
  const color = buttonForegroundColor(theme, variant);
  const common = { variant, size } as const;

  const buttons = actions.map((action) => {
    if (action === 'whatsapp') {
      return (
        <Button
          key={action}
          {...common}
          label={label.whatsapp}
          leftIcon={<MediaIcon name="message" color={color} size={16} />}
          onPress={() => void openWhatsAppShare(text, url)}
        />
      );
    }
    if (action === 'native') {
      if (!isNativeShareAvailable()) {
        return null;
      }
      return (
        <Button
          key={action}
          {...common}
          label={label.native}
          leftIcon={<MediaIcon name="share" color={color} size={16} />}
          onPress={() => void shareNatively({ title, text, url }).then((outcome) => onShare?.(outcome))}
        />
      );
    }
    const copied = copy.state === 'copied';
    return (
      <Button
        key={action}
        {...common}
        label={copied ? label.copied : label.copy}
        leftIcon={<MediaIcon name={copied ? 'check' : 'link'} color={color} size={16} />}
        onPress={() => void copy.copy()}
      />
    );
  });

  return (
    <View role="group" aria-label={ariaLabel ?? label.native} style={[styles.actions, style]}>
      {buttons}
      <Text role="status" accessibilityLiveRegion="polite" style={styles.status}>
        {copy.state === 'copied' ? label.copied : ''}
      </Text>
      {copy.state === 'manual' ? (
        <View style={styles.manual}>
          <TextInput
            accessibilityLabel={label.field}
            value={url}
            editable={false}
            selectTextOnFocus
            autoFocus
            style={styles.field}
          />
          <Text style={styles.hint}>{label.manual}</Text>
        </View>
      ) : null}
    </View>
  );
}
