import { Modal, Platform, Pressable, type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { COMMON_MESSAGES } from '../../../../services/i18n/messages/common';
import { LIGHTBOX_MESSAGES } from '../../../../services/i18n/messages/lightbox';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { Image } from '../Image';
import { LINE_ICONS, LineIcon } from '../internal/LineIcon';
import { useOverlayInsets } from '../internal/useOverlayInsets';
import { LightboxThumbnails } from './LightboxThumbnails';
import { createStyles } from './styles.module';
import type { LightboxItem } from './types';
import { useLightboxNavigation } from './useLightboxNavigation';

export type { LightboxItem } from './types';

/**
 * Props of {@link Lightbox}. Mirrors the web SDK `LightboxProps`.
 *
 * Platform divergences: `className` becomes `style`; the label props and
 * `locale` are native additions; focus trap and scroll lock come from the
 * full-screen `Modal`, and Escape (web) / back (Android) call `onClose`.
 */
export type LightboxProps = {
  items: LightboxItem[];
  /** Whether the overlay is open. */
  open: boolean;
  /** Index shown while open. Default `0`. */
  index?: number;
  /** Makes the index controlled when passed. */
  onIndexChange?: (index: number) => void;
  onClose: () => void;
  /** Renders the thumbnail strip. Default `true` when there is more than one item. */
  showThumbnails?: boolean;
  /** Renders the `3 / 12` counter. Default `true`. */
  showCounter?: boolean;
  /** Wrap around at the ends. Default `true`. */
  loop?: boolean;
  /** Close button; wins over the catalog. Default: `tempest.common.close`. */
  closeLabel?: string;
  /** Previous-image button. Default: `tempest.lightbox.previous`. */
  previousLabel?: string;
  /** Next-image button. Default: `tempest.lightbox.next`. */
  nextLabel?: string;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  style?: StyleProp<ViewStyle>;
};

/**
 * Full-screen image viewer: counter, close, previous/next, thumbnails and
 * captions, rendered with `expo-image`.
 *
 * Swipe left/right walks the gallery on every platform; on web ArrowLeft /
 * ArrowRight / Home / End do too. Neighbours are prefetched so the next image
 * shows at once.
 *
 * @example
 * <Lightbox open={open} items={photos} index={index} onIndexChange={setIndex} onClose={hide} />
 */
export function Lightbox({
  items,
  open,
  index = 0,
  onIndexChange,
  onClose,
  showThumbnails,
  showCounter = true,
  loop = true,
  closeLabel,
  previousLabel,
  nextLabel,
  locale,
  style,
}: LightboxProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const common = useTempestText(COMMON_MESSAGES, locale);
  const text = useTempestText(LIGHTBOX_MESSAGES, locale);
  const insets = useOverlayInsets();
  const { current, move, panHandlers } = useLightboxNavigation({ items, open, index, loop, onIndexChange });

  if (!open || items.length === 0) return null;

  const safe = Math.max(0, Math.min(current, items.length - 1));
  const item = items[safe];
  const multiple = items.length > 1;
  const iconColor = theme.colors.accentText;
  const web = Platform.OS === 'web';
  const insetPadding: ViewStyle = {
    paddingTop: Math.max(theme.spacing.xl, insets.top),
    paddingBottom: Math.max(theme.spacing.xl, insets.bottom),
    paddingLeft: insets.left,
    paddingRight: insets.right,
  };

  const navButton = (label: string, step: number, icon: readonly string[], disabled: boolean) => (
    <Pressable
      role="button"
      aria-label={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => move(safe + step)}
      style={[styles.iconButton, disabled && styles.disabled]}>
      <LineIcon paths={icon} size={24} color={iconColor} />
    </Pressable>
  );

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      aria-label={item.alt}
      onRequestClose={onClose}>
      <View
        role={web ? undefined : 'dialog'}
        aria-modal={web ? undefined : true}
        aria-label={web ? undefined : item.alt}
        style={[styles.overlay, insetPadding, style]}>
        <View style={styles.topBar}>
          {showCounter && multiple ? (
            <Text style={styles.counter}>{`${safe + 1} / ${items.length}`}</Text>
          ) : (
            <View />
          )}
          <Pressable role="button" aria-label={closeLabel ?? common.t('tempest.common.close')} onPress={onClose} style={styles.iconButton}>
            <LineIcon paths={LINE_ICONS.close} size={20} color={iconColor} />
          </Pressable>
        </View>
        <View style={styles.stage} {...panHandlers}>
          {multiple ? navButton(previousLabel ?? text.t('tempest.lightbox.previous'), -1, LINE_ICONS.chevronLeft, !loop && safe === 0) : null}
          <View style={styles.figure}>
            <Image src={item.src} alt={item.alt} contentFit="contain" style={styles.image} />
            {item.caption ? <Text style={styles.caption}>{item.caption}</Text> : null}
          </View>
          {multiple
            ? navButton(nextLabel ?? text.t('tempest.lightbox.next'), 1, LINE_ICONS.chevronRight, !loop && safe === items.length - 1)
            : null}
        </View>
        {(showThumbnails ?? multiple) && multiple ? (
          <LightboxThumbnails items={items} current={safe} label={item.alt} onSelect={move} />
        ) : null}
      </View>
    </Modal>
  );
}
