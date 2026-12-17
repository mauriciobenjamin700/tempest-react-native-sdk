import type { ComponentType } from 'react';
import { Platform, Pressable, type StyleProp, View, type ViewProps, type ViewStyle } from 'react-native';

/** Props of {@link OverlayBackdrop}. */
export type OverlayBackdropProps = {
  /** Called when the backdrop is tapped or clicked; `undefined` ignores it. */
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

type WebBackdropProps = ViewProps & {
  onClick?: () => void;
};

const WebBackdropView = View as ComponentType<WebBackdropProps>;

/**
 * Dimmed backdrop shared by {@link Modal} and {@link Drawer}.
 *
 * On web, renders a `View` with `onClick` instead of `Pressable` because
 * react-native-web's `Pressable` always sets `tabIndex` (and even `-1`
 * accepts programmatic focus from `Modal`'s focus trap, letting `Enter`
 * dismiss the dialog from an invisible node). On native, keeps `Pressable`
 * hidden from accessibility.
 */
export function OverlayBackdrop({ onPress, style, testID }: OverlayBackdropProps) {
  if (Platform.OS === 'web') {
    return <WebBackdropView testID={testID} aria-hidden style={style} onClick={onPress} />;
  }

  return (
    <Pressable
      testID={testID}
      accessible={false}
      aria-hidden
      style={style}
      onPress={onPress}
    />
  );
}
