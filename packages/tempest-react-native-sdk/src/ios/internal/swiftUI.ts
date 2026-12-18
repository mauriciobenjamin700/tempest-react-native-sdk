import type * as SwiftUI from '@expo/ui/swift-ui';
import type * as Modifiers from '@expo/ui/swift-ui/modifiers';

/**
 * Stand-in for every SwiftUI binding outside iOS.
 *
 * `@expo/ui/swift-ui` registers its native views when the module loads, and on
 * web `requireNativeView` throws at that point, so importing it would break
 * any bundle that merely imports `tempest-react-native-sdk/ios`. This file is
 * what Metro resolves on Android and web (`swiftUI.ios.ts` on iOS). Its exports
 * are never reached: every component calls `assertIOS` before touching them.
 *
 * @throws {Error} Always.
 */
function unavailable(): never {
  throw new Error('[tempest-react-native-sdk/ios] SwiftUI is only available on iOS.');
}

export const SwiftBottomSheet = unavailable as unknown as typeof SwiftUI.BottomSheet;
export const SwiftButton = unavailable as unknown as typeof SwiftUI.Button;
export const SwiftContextMenu = unavailable as unknown as typeof SwiftUI.ContextMenu;
export const SwiftDatePicker = unavailable as unknown as typeof SwiftUI.DatePicker;
export const SwiftDivider = unavailable as unknown as typeof SwiftUI.Divider;
export const SwiftGroup = unavailable as unknown as typeof SwiftUI.Group;
export const Host = unavailable as unknown as typeof SwiftUI.Host;
export const SwiftMenu = unavailable as unknown as typeof SwiftUI.Menu;
export const SwiftPicker = unavailable as unknown as typeof SwiftUI.Picker;
export const RNHostView = unavailable as unknown as typeof SwiftUI.RNHostView;
export const SwiftText = unavailable as unknown as typeof SwiftUI.Text;
export const SwiftToggle = unavailable as unknown as typeof SwiftUI.Toggle;
export const accessibilityLabel = unavailable as unknown as typeof Modifiers.accessibilityLabel;
export const datePickerStyle = unavailable as unknown as typeof Modifiers.datePickerStyle;
export const disabled = unavailable as unknown as typeof Modifiers.disabled;
export const interactiveDismissDisabled =
  unavailable as unknown as typeof Modifiers.interactiveDismissDisabled;
export const labelsHidden = unavailable as unknown as typeof Modifiers.labelsHidden;
export const pickerStyle = unavailable as unknown as typeof Modifiers.pickerStyle;
export const preferredColorScheme = unavailable as unknown as typeof Modifiers.preferredColorScheme;
export const presentationDetents = unavailable as unknown as typeof Modifiers.presentationDetents;
export const presentationDragIndicator =
  unavailable as unknown as typeof Modifiers.presentationDragIndicator;
export const tag = unavailable as unknown as typeof Modifiers.tag;
