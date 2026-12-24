import { type ComponentRef, useRef, useState } from 'react';
import {
  type AccessibilityActionEvent,
  type GestureResponderEvent,
  Platform,
  Pressable,
  type View,
} from 'react-native';

import { CONTEXT_MENU_MESSAGES } from '../../../../services/i18n/messages/contextMenu';
import { useTempestText } from '../../../../services/i18n/useTempestText';

import { toMenuRow } from '../DropdownMenu/types';
import { FloatingLayer } from '../internal/FloatingLayer';
import { MenuList, type MenuRow } from '../internal/MenuList';
import type { AnchorRect } from '../internal/anchorPosition';

import { isSeparator, pointOf, type PointerLike } from './contextMenuPoint';
import type { ContextMenuEntry, ContextMenuItem, ContextMenuProps, ContextMenuTrigger } from './types';

export type { ContextMenuEntry, ContextMenuItem, ContextMenuProps, ContextMenuTrigger };

/**
 * Context menu opened at the pointer: long press on touch, right click on
 * web, or a plain press with `trigger="click"`/`"both"`.
 *
 * The menu is clamped inside the window with `viewportMargin`, closes on an
 * outside press, Escape (web), Tab (web), back (Android) or item selection,
 * and on web supports ArrowUp/ArrowDown/Home/End and Enter like the web SDK.
 * Opening with a long press consumes the gesture, so the trigger's press does
 * not also fire. Assistive tech gets a `longpress` accessibility action that
 * opens the menu below the trigger's measured rect, since it has no pointer
 * position. `items` also takes `DropdownMenu` entries (`{ type, id }`), so
 * the same list can serve a `⋮` dropdown and a long-press menu.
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
  openLabel,
  menuLabel,
  locale,
  testID,
}: ContextMenuProps) {
  const text = useTempestText(CONTEXT_MENU_MESSAGES, locale);
  const [point, setPoint] = useState<AnchorRect | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const triggerRef = useRef<ComponentRef<typeof View>>(null);

  const openRect = (rect: AnchorRect): void => {
    setActiveIndex(-1);
    setPoint(rect);
  };
  const openAtTrigger = (): void => {
    triggerRef.current?.measureInWindow((x, y, width, height) => openRect({ x, y, width, height }));
  };
  const openAt = (event: PointerLike): void => {
    const rect = pointOf(event);
    if (rect) openRect(rect);
    else openAtTrigger();
  };
  const onLongPress = (event: PointerLike): void => {
    if (Platform.OS === 'web' && trigger === 'contextmenu' && event.nativeEvent?.type === 'mousedown') {
      return;
    }
    openAt(event);
  };
  const onAccessibilityAction = (event: AccessibilityActionEvent): void => {
    if (event.nativeEvent.actionName === 'longpress') openAtTrigger();
  };
  const close = (): void => {
    setPoint(null);
    setActiveIndex(-1);
  };

  const rows: MenuRow[] = items.map((item, index) =>
    'type' in item
      ? toMenuRow(item)
      : isSeparator(item)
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
        accessibilityActions={[{ name: 'longpress', label: openLabel ?? text.t('tempest.contextMenu.open') }]}
        onAccessibilityAction={onAccessibilityAction}
        delayLongPress={longPressDelay > 0 ? longPressDelay : undefined}
        onLongPress={longPressDelay > 0 ? onLongPress : undefined}
        onPress={trigger === 'contextmenu' ? undefined : (event: GestureResponderEvent) => openAt(event)}
        {...webProps}>
        {children}
      </Pressable>
      {point ? (
        <FloatingLayer
          visible
          label={menuLabel ?? text.t('tempest.contextMenu.label')}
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
            onDismiss={close}
          />
        </FloatingLayer>
      ) : null}
    </>
  );
}
