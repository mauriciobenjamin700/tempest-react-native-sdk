import type { ReactElement } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { assertIOS } from '../internal/assertIOS';
import { RNHostView, SwiftContextMenu, SwiftMenu } from '../internal/swiftUI';
import { ThemedHost } from '../internal/ThemedHost';
import { type ContextMenuItem, renderMenuItems } from './menuItems';

export type { ContextMenuItem } from './menuItems';

/**
 * How the menu opens. Same values as the web SDK `ContextMenuTrigger`:
 * `contextmenu` is the iOS long press (with the system preview), `click` a
 * tap (SwiftUI `Menu`, the `⋯` button case). `both` behaves like `click`,
 * since the tap already reveals the same menu a long press would.
 */
export type ContextMenuTrigger = 'contextmenu' | 'click' | 'both';

/**
 * Props of the iOS {@link ContextMenu}. Mirrors the web SDK
 * `ContextMenuProps`.
 *
 * Platform divergences: item `label` is a string; `children` must be a single
 * element (SwiftUI hosts one React Native view); `longPressDelay` and
 * `viewportMargin` are dropped, since iOS owns the gesture timing and the
 * menu placement; `className` becomes `style`.
 */
export type ContextMenuProps = {
  items: ContextMenuItem[];
  /** The element that opens the menu. */
  children: ReactElement;
  /** Default `contextmenu` (long press). */
  trigger?: ContextMenuTrigger;
  style?: StyleProp<ViewStyle>;
};

/**
 * Native iOS menu (`@expo/ui`) over any React Native element, with the web SDK
 * `ContextMenu` API: long press shows the system context menu with its lifted
 * preview, tap (`trigger="click"`) shows a pull-down menu.
 *
 * iOS-only (`tempest-react-native-sdk/ios`): throws in `__DEV__` and renders
 * `null` in production on other platforms.
 *
 * @param props - {@link ContextMenuProps}.
 * @returns The trigger wired to the native menu, or `null` off iOS in production.
 */
export function ContextMenu({ items, children, trigger = 'contextmenu', style }: ContextMenuProps) {
  if (!assertIOS('ContextMenu')) {
    return null;
  }
  const triggerView = (
    <RNHostView matchContents>
      <View>{children}</View>
    </RNHostView>
  );

  return (
    <View style={style}>
      <ThemedHost matchContents>
        {trigger === 'contextmenu' ? (
          <SwiftContextMenu>
            <SwiftContextMenu.Trigger>{triggerView}</SwiftContextMenu.Trigger>
            <SwiftContextMenu.Items>{renderMenuItems(items)}</SwiftContextMenu.Items>
          </SwiftContextMenu>
        ) : (
          <SwiftMenu label={triggerView}>{renderMenuItems(items)}</SwiftMenu>
        )}
      </ThemedHost>
    </View>
  );
}
