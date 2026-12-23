import { type ReactNode, useState } from 'react';
import {
  type LayoutChangeEvent,
  StyleSheet,
  type StyleProp,
  useWindowDimensions,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import {
  type AnchorAlign,
  type AnchorRect,
  type AnchorSide,
  type AnchorSize,
  computeAnchorPosition,
} from './anchorPosition';
import { ActivityModal } from './ActivityModal';
import { OverlayBackdrop } from './OverlayBackdrop';
import { useOverlayInsets } from './useOverlayInsets';
import { useRestoreFocus } from './useRestoreFocus';

/** Props of {@link FloatingLayer}. */
export type FloatingLayerProps = Omit<ViewProps, 'style' | 'children'> & {
  visible: boolean;
  /** Accessible name applied to the host `Modal`. */
  label?: string;
  /** Anchor in window coordinates; `null` keeps the panel invisible until measured. */
  anchor: AnchorRect | null;
  side?: AnchorSide;
  align?: AnchorAlign;
  offset?: number;
  margin?: number;
  /** Press on the transparent backdrop. `undefined` makes the backdrop inert. */
  onBackdropPress?: () => void;
  /** Android back button and web Escape (react-native-web `Modal`). */
  onRequestClose: () => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/**
 * Floating panel drawn above everything in a transparent `Modal`, positioned
 * against an anchor with {@link computeAnchorPosition}.
 *
 * The `Modal` is the native stand-in for the web SDK `Portal`: it escapes any
 * parent clipping or stacking, gives Android its back button and web its
 * Escape through `onRequestClose`, and a full-screen transparent backdrop is
 * how an outside press is detected without a document listener. The panel is
 * kept at `opacity: 0` until both the anchor and its own size are known, so it
 * is never painted at a wrong position.
 */
export function FloatingLayer({
  visible,
  label,
  anchor,
  side = 'bottom',
  align = 'center',
  offset = 8,
  margin = 8,
  onBackdropPress,
  onRequestClose,
  style,
  children,
  ...rest
}: FloatingLayerProps) {
  useRestoreFocus();
  const viewport = useWindowDimensions();
  const insets = useOverlayInsets();
  const [size, setSize] = useState<AnchorSize | null>(null);

  const onLayout = (event: LayoutChangeEvent): void => {
    const { width, height } = event.nativeEvent.layout;
    if (size?.width !== width || size?.height !== height) {
      setSize({ width, height });
    }
  };

  const safeViewport: AnchorSize = {
    width: Math.max(0, viewport.width - insets.left - insets.right),
    height: Math.max(0, viewport.height - insets.top - insets.bottom),
  };
  const maxHeight = Math.max(0, safeViewport.height - margin * 2);
  const shiftedAnchor = anchor
    ? {
        x: anchor.x - insets.left,
        y: anchor.y - insets.top,
        width: anchor.width,
        height: anchor.height,
      }
    : null;
  const computed =
    shiftedAnchor && size
      ? computeAnchorPosition({
          anchor: shiftedAnchor,
          floating: size,
          viewport: safeViewport,
          side,
          align,
          offset,
          margin,
        })
      : null;
  const position = computed
    ? { top: computed.top + insets.top, left: computed.left + insets.left }
    : null;

  return (
    <ActivityModal
      transparent
      visible={visible}
      animationType="none"
      statusBarTranslucent
      aria-label={label}
      onRequestClose={onRequestClose}>
      <OverlayBackdrop
        testID="floating-layer-backdrop"
        style={StyleSheet.absoluteFill}
        onPress={onBackdropPress}
      />
      <View
        {...rest}
        onAccessibilityEscape={rest.onAccessibilityEscape ?? onRequestClose}
        onLayout={onLayout}
        style={[
          layerStyles.panel,
          { maxHeight },
          style,
          position ? { top: position.top, left: position.left } : layerStyles.hidden,
        ]}>
        {children}
      </View>
    </ActivityModal>
  );
}

const layerStyles = StyleSheet.create({
  panel: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  hidden: {
    opacity: 0,
  },
});
