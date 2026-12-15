import { type ComponentRef, type ReactNode, useRef, useState } from 'react';
import {
  type AccessibilityActionEvent,
  type GestureResponderEvent,
  Pressable,
  type StyleProp,
  type View,
  type ViewStyle,
} from 'react-native';

import { FloatingLayer } from '../internal/FloatingLayer';
import { MenuList, type MenuRow } from '../internal/MenuList';
import type { AnchorRect } from '../internal/anchorPosition';

import { isSeparator, pointOf, type PointerLike } from './contextMenuPoint';

export type ContextMenuItem =
  | {
      label: ReactNode;
      onSelect?: () => void;
      disabled?: boolean;
      danger?: boolean;
    }
  | { separator: true };

/** How the menu is opened by a pointer. Touch always gets the long press. */
export type ContextMenuTrigger = 'contextmenu' | 'click' | 'both';

/**
 * Props of {@link ContextMenu}. Mirrors the web SDK `ContextMenuProps`.
 *
 * Platform divergences: this is the JS menu (not the OS context menu); on
 * Android/iOS the long press (`longPressDelay`) is the gesture, on web the
 * right click (`onContextMenu`) is added; `className` becomes `style` and
 * styles the menu panel. Closing on scroll/resize is replaced by the
 * full-screen backdrop of the `Modal` the menu lives in.
 */
export type ContextMenuProps = {
  /** Menu entries — selectable items and separators. */
  items: ContextMenuItem[];
  /** Trigger area. A long press (or right click on web) opens the menu at the pointer. */
  children: ReactNode;
  /** Extra style of the menu panel. */
  style?: StyleProp<ViewStyle>;
  /** Which pointer gesture opens the menu. Default `"contextmenu"`. */
  trigger?: ContextMenuTrigger;
  /** Hold, in ms, that opens the menu by touch. Default `500`; `0` turns it off. */
  longPressDelay?: number;
  /** Gap, in px, kept between the menu and the window edge. Default `8`. */
  viewportMargin?: number;
  testID?: string;
};

/**
 * Context menu opened at the pointer: long press on touch, right click on
 * web, or a plain press with `trigger="click"`/`"both"`.
 *
 * The menu is clamped inside the window with `viewportMargin`, closes on an
 * outside press, Escape (web), back (Android) or item selection, and on web
 * supports ArrowUp/ArrowDown/Home/End and Enter like the web SDK. Opening with
 * a long press consumes the gesture, so the trigger's press does not also fire.
 * Assistive tech gets a `longpress` accessibility action that opens the menu
 * below the trigger's measured rect, since it has no pointer position.
 *
 * @example
 * <ContextMenu items={[{ label: 'Apagar', danger: true, onSelect: remove }]}>
 *   <MessageBubble />
 * </ContextMenu>
 */
export function ContextMenu({
  items,
  children,
  style,
  trigger = 'contextmenu',
  longPressDelay = 500,
  viewportMargin = 8,
  testID,
}: ContextMenuProps) {
  const [point, setPoint] = useState<AnchorRect | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const triggerRef = useRef<ComponentRef<typeof View>>(null);

  const openRect = (rect: AnchorRect): void => {
    setActiveIndex(-1);
    setPoint(rect);
  };
  const openAt = (event: PointerLike): void => openRect(pointOf(event));
  const onAccessibilityAction = (event: AccessibilityActionEvent): void => {
    if (event.nativeEvent.actionName !== 'longpress') return;
    triggerRef.current?.measureInWindow((x, y, width, height) => openRect({ x, y, width, height }));
  };
  const close = (): void => {
    setPoint(null);
    setActiveIndex(-1);
  };

  const rows: MenuRow[] = items.map((item, index) =>
    isSeparator(item)
      ? { kind: 'separator', key: `separator-${index}` }
      : { ...item, kind: 'item', key: `item-${index}` }
  );

  const webProps = {
    onContextMenu: (event: PointerLike & { preventDefault?: () => void }) => {
      if (trigger === 'click') return;
      event.preventDefault?.();
      openAt(event);
    },
  };

  return (
    <>
      <Pressable
        ref={triggerRef}
        testID={testID}
        accessibilityActions={[{ name: 'longpress', label: 'Abrir menu' }]}
        onAccessibilityAction={onAccessibilityAction}
        delayLongPress={longPressDelay > 0 ? longPressDelay : undefined}
        onLongPress={longPressDelay > 0 ? (event: GestureResponderEvent) => openAt(event) : undefined}
        onPress={trigger === 'contextmenu' ? undefined : (event: GestureResponderEvent) => openAt(event)}
        {...webProps}>
        {children}
      </Pressable>
      {point ? (
        <FloatingLayer
          visible
          anchor={point}
          side="bottom"
          align="start"
          offset={0}
          margin={viewportMargin}
          onBackdropPress={close}
          onRequestClose={close}
          style={style}>
          <MenuList
            rows={rows}
            activeIndex={activeIndex}
            onActiveChange={setActiveIndex}
            onActivate={(row) => {
              row.onSelect?.();
              close();
            }}
          />
        </FloatingLayer>
      ) : null}
    </>
  );
}
