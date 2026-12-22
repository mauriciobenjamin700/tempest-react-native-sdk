import type { ReactNode } from 'react';
import { Platform, ScrollView, type StyleProp, View, type ViewStyle, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion';
import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren, textOf } from '../../../utils/renderTextChildren';
import { COMMON_MESSAGES } from '../../../../services/i18n/messages/common';
import type { TempestLocale } from '../../../../services/i18n/tempestLocale';
import { useTempestText } from '../../../../services/i18n/useTempestText';

import { OverlayBackdrop } from '../internal/OverlayBackdrop';
import { OverlayHeader } from '../internal/OverlayHeader';
import { OverlayWindow } from '../internal/OverlayWindow';
import { fullscreenPadding, MODAL_MAX_WIDTH, MODAL_MOBILE_BREAKPOINT } from './sizes';
import { createStyles } from './styles.module';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';

/**
 * Props of {@link Modal}. Same API as the web SDK `ModalProps`.
 *
 * Platform divergences: `className` becomes `style` (applied to the dialog
 * card); `closeOnEsc` also governs the Android back button and the iOS
 * dismiss gesture routed through `onRequestClose`, since they are the same
 * "leave the dialog" request on those platforms; `closeLabel` and `locale`
 * are native additions (the web SDK names the button only from the catalog).
 */
export type ModalProps = {
  open: boolean;
  onClose: () => void;
  /** Heading. Text content (including interpolation) is wrapped in a `Text`. */
  title?: ReactNode;
  /** Body. Scrolls when taller than the screen; text is wrapped in a `Text`. */
  children?: ReactNode;
  /** Actions row under the body. */
  footer?: ReactNode;
  /** Max width: sm 400, md 560, lg 800, xl 1024, 2xl 1280, 3xl 1440. Default `"md"`. */
  size?: ModalSize;
  /** Close when the backdrop is pressed. Default `true`. */
  closeOnBackdrop?: boolean;
  /** Close on `Escape` (web) and on the Android back button. Default `true`. */
  closeOnEsc?: boolean;
  style?: StyleProp<ViewStyle>;
  hideCloseButton?: boolean;
  /** Force fullscreen at all breakpoints. */
  fullscreen?: boolean;
  /** Fullscreen when the window is narrower than 640px. Default `false`. */
  fullscreenOnMobile?: boolean;
  /** Accessible name when there is no text `title`. */
  'aria-label'?: string;
  /** Accessible name of the close button; wins over the catalog. Default: `tempest.common.close`. */
  closeLabel?: string;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  testID?: string;
};

/**
 * Centered dialog over a dimmed backdrop, with header, scrollable body and
 * footer slots. Built on React Native's `Modal`, so it needs no portal host:
 * the dialog renders above the whole app on Android, iOS and web.
 *
 * Accessibility: the native `Modal` already isolates the screen reader
 * (and `aria-modal` sets `accessibilityViewIsModal` on iOS). On web,
 * react-native-web's `Modal` traps keyboard focus inside the dialog and
 * turns `Escape` into `onRequestClose`; on Android the hardware back button
 * does the same. Both call `onClose` unless `closeOnEsc` is `false`. The
 * fade is skipped when the OS asks for reduced motion. On iOS the content
 * pads itself above the software keyboard; a fullscreen dialog pads by
 * every safe-area inset, including the landscape notch.
 *
 * Stacking: on iOS a second `Modal` mounted beside an open one is not
 * presented (UIKit refuses to present twice from the same controller).
 * Render a secondary dialog (e.g. a `ConfirmDialog`) inside this Modal's
 * children so it presents from this Modal's window.
 *
 * @example
 * <Modal open={open} onClose={close} title="Editar" footer={footer}>{form}</Modal>
 */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  closeOnBackdrop = true,
  closeOnEsc = true,
  style,
  hideCloseButton = false,
  fullscreen = false,
  fullscreenOnMobile = false,
  'aria-label': ariaLabel,
  closeLabel,
  locale,
  testID,
}: ModalProps) {
  const text = useTempestText(COMMON_MESSAGES, locale);
  const styles = useStyles(createStyles);
  const reduced = usePrefersReducedMotion();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isFullscreen = fullscreen || (fullscreenOnMobile && width < MODAL_MOBILE_BREAKPOINT);
  const label = textOf(title) ?? ariaLabel;
  const isWeb = Platform.OS === 'web';

  return (
    <OverlayWindow
      open={open}
      label={label}
      animationType={reduced ? 'none' : 'fade'}
      onRequestClose={closeOnEsc ? onClose : undefined}>
      <View style={[styles.overlay, isFullscreen && styles.overlayFullscreen]}>
        <OverlayBackdrop
          testID={testID ? `${testID}-backdrop` : 'tempest-modal-backdrop'}
          style={styles.backdrop}
          onPress={closeOnBackdrop ? onClose : undefined}
        />
        <View
          testID={testID}
          role={isWeb ? undefined : 'dialog'}
          aria-modal={isWeb ? undefined : true}
          style={[
            styles.dialog,
            { maxWidth: MODAL_MAX_WIDTH[size] },
            isFullscreen && [styles.fullscreen, fullscreenPadding(insets)],
            style,
          ]}>
          <OverlayHeader
            title={title}
            hideCloseButton={hideCloseButton}
            closeLabel={closeLabel ?? text.t('tempest.common.close')}
            onClose={onClose}
          />
          <ScrollView
            style={[styles.body, isFullscreen && styles.bodyFullscreen]}
            contentContainerStyle={[
              styles.bodyContent,
              title == null && hideCloseButton && styles.bodyContentNoHeader,
            ]}
            keyboardShouldPersistTaps="handled">
            {renderTextChildren(children, styles.bodyText)}
          </ScrollView>
          {footer ? <View style={styles.footer}>{renderTextChildren(footer)}</View> : null}
        </View>
      </View>
    </OverlayWindow>
  );
}
