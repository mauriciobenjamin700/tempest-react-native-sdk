import type { ReactNode } from 'react';
import {
  Animated,
  Modal as NativeModal,
  Platform,
  Pressable,
  ScrollView,
  type StyleProp,
  View,
  type ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStyles } from '@/shared/hooks';
import { renderTextChildren, textOf } from '@/shared/utils';

import { ignoreCloseRequest } from '../internal/overlay';
import { OverlayHeader } from '../internal/OverlayHeader';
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
 * `closeLabel` is added because the native SDK has no i18n catalog.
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
  /** Accessible name of the close button. Default `"Fechar"`. */
  closeLabel?: string;
  testID?: string;
};

/**
 * Panel anchored to a screen edge over a dimmed backdrop. Same building
 * blocks as {@link Modal}: React Native's `Modal` (no portal host), focus
 * trap and `Escape` on web through react-native-web, back button on Android.
 *
 * The panel slides in with `Animated` and the backdrop fades in; both are
 * skipped when the OS asks for reduced motion. It pads itself by the
 * safe-area insets of the edges it touches.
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
  closeLabel = 'Fechar',
  testID,
}: DrawerProps) {
  const styles = useStyles(createStyles);
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { progress } = useEnterTransition(open);
  const effective =
    mobilePlacement && window.width < DRAWER_MOBILE_BREAKPOINT ? mobilePlacement : placement;
  const { frame, offset, axis } = getDrawerFrame(effective, window, insets);
  const shift = progress.interpolate({ inputRange: [0, 1], outputRange: [offset, 0] });
  const handle =
    showHandle && (effective === 'top' || effective === 'bottom') ? (
      <View aria-hidden style={styles.handle} />
    ) : null;

  return (
    <NativeModal
      transparent
      visible={open}
      animationType="none"
      statusBarTranslucent
      onRequestClose={closeOnEsc ? onClose : ignoreCloseRequest}>
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, { opacity: progress }]}>
          <Pressable
            testID={testID ? `${testID}-backdrop` : 'tempest-drawer-backdrop'}
            accessible={false}
            aria-hidden
            style={styles.fill}
            onPress={closeOnBackdrop ? onClose : undefined}
          />
        </Animated.View>
        <Animated.View
          testID={testID}
          role="dialog"
          aria-modal
          aria-label={Platform.OS === 'web' ? textOf(title) : undefined}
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
            closeLabel={closeLabel}
            onClose={onClose}
          />
          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled">
            {renderTextChildren(children, styles.bodyText)}
          </ScrollView>
          {footer ? <View style={styles.footer}>{renderTextChildren(footer)}</View> : null}
          {effective === 'top' ? handle : null}
        </Animated.View>
      </View>
    </NativeModal>
  );
}
