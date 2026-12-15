import { type ReactNode, useState } from 'react';
import {
  type LayoutChangeEvent,
  Modal,
  Pressable,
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

/** Props of {@link FloatingLayer}. */
export type FloatingLayerProps = Omit<ViewProps, 'style' | 'children'> & {
  visible: boolean;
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
  const viewport = useWindowDimensions();
  const [size, setSize] = useState<AnchorSize | null>(null);

  const onLayout = (event: LayoutChangeEvent): void => {
    const { width, height } = event.nativeEvent.layout;
    if (size?.width !== width || size?.height !== height) {
      setSize({ width, height });
    }
  };

  const position =
    anchor && size
      ? computeAnchorPosition({ anchor, floating: size, viewport, side, align, offset, margin })
      : null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={onRequestClose}>
      <Pressable
        testID="floating-layer-backdrop"
        accessible={false}
        style={StyleSheet.absoluteFill}
        onPress={onBackdropPress}
      />
      <View
        {...rest}
        onLayout={onLayout}
        style={[
          layerStyles.panel,
          style,
          position ? { top: position.top, left: position.left } : layerStyles.hidden,
        ]}>
        {children}
      </View>
    </Modal>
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
