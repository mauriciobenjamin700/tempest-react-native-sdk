import type { ReactNode } from 'react';
import { Animated, Platform, ScrollView, type StyleProp, View, type ViewStyle, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren, textOf } from '../../../utils/renderTextChildren';
import { COMMON_MESSAGES } from '../../../../services/i18n/messages/common';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { OverlayBackdrop } from '../internal/OverlayBackdrop';
import { OverlayHeader } from '../internal/OverlayHeader';
import { OverlayWindow } from '../internal/OverlayWindow';
import { useEnterTransition } from '../internal/useEnterTransition';
import { DRAWER_MOBILE_BREAKPOINT, getDrawerFrame } from './placement';
import { createStyles } from './styles.module';

export type DrawerPlacement = 'right' | 'left' | 'top' | 'bottom';

/**
 * Props of {@link Drawer}. Same API as the web SDK `DrawerProps`.
 *
 * Platform divergences: `className` becomes `style` (applied to the panel);
 * `closeOnEsc` also governs the Android back button; `mobilePlacement`
 * switches below a 768px window width (the web `md` breakpoint);
 * `closeLabel` and `locale` are native additions.
 */
export type DrawerProps = {
  open: boolean;
  onClose: () => void;
  /** Edge the panel slides from. Default `"right"`. */
  placement?: DrawerPlacement;
  /** Heading. Text content is wrapped in a `Text`. */
  title?: ReactNode;
  /** Scrollable body. Text content is wrapped in a `Text`. */
  children?: ReactNode;
  footer?: ReactNode;
  /** Close when the backdrop is pressed. Default `true`. */
  closeOnBackdrop?: boolean;
  /** Close on `Escape` (web) and on the Android back button. Default `true`. */
  closeOnEsc?: boolean;
  hideCloseButton?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Placement used on windows narrower than 768px, e.g. `"bottom"` on phones. */
  mobilePlacement?: DrawerPlacement;
  /** Drag-handle pill on top/bottom placements (bottom-sheet affordance). */
  showHandle?: boolean;
  /** Top/bottom placements size to their content, capped at `min(70vh, 480px)`. Native addition. */
  fitContent?: boolean;
  /** Accessible name when there is no text `title`. */
  'aria-label'?: string;
  /** Accessible name of the close button; wins over the catalog. Default: `tempest.common.close`. */
  closeLabel?: string;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  testID?: string;
};

/**
 * Panel anchored to a screen edge over a dimmed backdrop. Same building
 * blocks as {@link Modal}: React Native's `Modal` (no portal host), focus
 * trap and `Escape` on web through react-native-web, back button on Android.
 *
 * The panel slides in with `Animated` and the backdrop fades in; both are
 * skipped when the OS asks for reduced motion. It pads itself by the
 * safe-area insets of the edges it touches and, on iOS, sits above the
 * software keyboard. As with `Modal`, render any secondary dialog inside
 * the Drawer's children, or iOS will not present it over the Drawer.
 *
 * @example
 * <Drawer open={open} onClose={close} title="Filtros" mobilePlacement="bottom" showHandle>
 *   <Checkbox label="Disponível" />
 * </Drawer>
 */
export function Drawer({
  open,
  onClose,
  placement = 'right',
  title,
  children,
  footer,
  closeOnBackdrop = true,
  closeOnEsc = true,
  hideCloseButton = false,
  style,
  mobilePlacement,
  showHandle = false,
  fitContent = false,
  'aria-label': ariaLabel,
  closeLabel,
  locale,
  testID,
}: DrawerProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(COMMON_MESSAGES, locale);
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { progress } = useEnterTransition(open);
  const effective =
    mobilePlacement && window.width < DRAWER_MOBILE_BREAKPOINT ? mobilePlacement : placement;
  const { frame, offset, axis } = getDrawerFrame(effective, window, insets, { fitContent });
  const shift = progress.interpolate({ inputRange: [0, 1], outputRange: [offset, 0] });
  const edge = effective === 'top' || effective === 'bottom';
  const handle = showHandle && edge ? <View aria-hidden style={styles.handle} /> : null;
  const isWeb = Platform.OS === 'web';

  return (
    <OverlayWindow
      open={open}
      label={textOf(title) ?? ariaLabel}
      onRequestClose={closeOnEsc ? onClose : undefined}>
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, { opacity: progress }]}>
          <OverlayBackdrop
            testID={testID ? `${testID}-backdrop` : 'tempest-drawer-backdrop'}
            style={styles.fill}
            onPress={closeOnBackdrop ? onClose : undefined}
          />
        </Animated.View>
        <Animated.View
          testID={testID}
          role={isWeb ? undefined : 'dialog'}
          aria-modal={isWeb ? undefined : true}
          style={[
            styles.panel,
            styles[`edge_${effective}`],
            frame,
            { transform: axis === 'x' ? [{ translateX: shift }] : [{ translateY: shift }] },
            style,
          ]}>
          {effective === 'bottom' ? handle : null}
          <OverlayHeader
            title={title}
            hideCloseButton={hideCloseButton}
            closeLabel={closeLabel ?? text.t('tempest.common.close')}
            onClose={onClose}
          />
          <ScrollView
            testID={testID ? `${testID}-scroll` : undefined}
            style={fitContent ? styles.bodyFit : styles.body}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled">
            {renderTextChildren(children, styles.bodyText)}
          </ScrollView>
          {footer ? <View style={styles.footer}>{renderTextChildren(footer)}</View> : null}
          {effective === 'top' ? handle : null}
        </Animated.View>
      </View>
    </OverlayWindow>
  );
}
