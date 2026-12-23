import { type GestureResponderEvent, View, type ViewProps } from 'react-native';

import { notifyUserActivity } from './useIdle';

/** Props of {@link IdleActivityBoundary}: plain `ViewProps`. */
export type IdleActivityBoundaryProps = ViewProps;

/**
 * A `View` that reports every touch inside it to `useIdle`, through
 * `onTouchStart`, which fires on an ancestor for touches on any descendant
 * without taking the responder from buttons, lists or gestures.
 * `TempestProvider` already wraps the app in one, so `useIdle` works with no
 * wiring, and the SDK's own overlays that open a native window (`Modal`,
 * `Drawer`, `BottomSheet`, the floating menus, pickers, `Lightbox`, `Tour`)
 * wrap their content in one too. Use it yourself where touches do not reach
 * the app root: the content of a React Native `Modal` your app renders
 * (its own window on Android and iOS), or an app that does not mount
 * `TempestProvider`. Your own `onTouchStart` still runs.
 *
 * @example
 * <Modal visible={open} onRequestClose={close}>
 *   <IdleActivityBoundary style={{ flex: 1 }}>{content}</IdleActivityBoundary>
 * </Modal>
 */
export function IdleActivityBoundary({ onTouchStart, ...props }: IdleActivityBoundaryProps) {
  const handleTouchStart = (event: GestureResponderEvent) => {
    notifyUserActivity();
    onTouchStart?.(event);
  };
  return <View onTouchStart={handleTouchStart} {...props} />;
}
