import { useId, useState } from 'react';
import { type KeyDownEvent, Platform, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { cloneTrigger, triggerLabel } from '../internal/cloneTrigger';
import { FloatingLayer } from '../internal/FloatingLayer';
import { MenuList, selectableRows } from '../internal/MenuList';
import { useAnchorRect } from '../internal/useAnchorRect';
import { createStyles } from './styles.module';
import {
  type DropdownMenuEntry,
  type DropdownMenuPlacement,
  type DropdownMenuProps,
  toMenuRow,
} from './types';

export type { DropdownMenuEntry, DropdownMenuPlacement, DropdownMenuProps };

/** Gap between trigger and menu, the same 4 px the web SDK uses. */
const MENU_OFFSET = 4;

/**
 * Dropdown menu: a `role="menu"` list of actions anchored to a trigger.
 *
 * Selecting an item runs `onSelect` and closes; a checkbox entry runs
 * `onSelect` and stays open, so two settings can be toggled in a row. An
 * outside press, Escape (web), Tab (web) or back (Android) closes it. On web
 * ArrowUp / ArrowDown / Home / End move the active entry and Enter/Space
 * activate it.
 *
 * @example
 * <DropdownMenu
 *   trigger={<Button label="Ações" />}
 *   items={[{ type: 'item', id: 'edit', label: 'Editar', onSelect: edit }]}
 * />
 */
export function DropdownMenu({
  trigger,
  items,
  placement = 'bottom-start',
  style,
  testID,
}: DropdownMenuProps) {
  const styles = useStyles(createStyles);
  const id = useId();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const { ref: anchorRef, rect: anchorRect } = useAnchorRect(open);
  const [side, align] = placement.split('-') as ['top' | 'bottom', 'start' | 'end'];
  const web = Platform.OS === 'web';
  const rows = items.map(toMenuRow);
  const selectable = selectableRows(rows);

  const close = (): void => {
    setOpen(false);
    setActiveIndex(-1);
  };

  const openWith = (index: number): void => {
    setActiveIndex(index);
    setOpen(true);
  };

  const toggle = (): void => {
    if (open) {
      close();
      return;
    }
    openWith(web ? (selectable[0] ?? -1) : -1);
  };

  const onTriggerKeyDown = (event: KeyDownEvent): void => {
    if (!web || open) return;
    const { key } = event.nativeEvent;
    if (key === 'ArrowDown') {
      event.preventDefault();
      openWith(selectable[0] ?? -1);
    } else if (key === 'ArrowUp') {
      event.preventDefault();
      openWith(selectable[selectable.length - 1] ?? -1);
    }
  };

  return (
    <View ref={anchorRef} collapsable={false} style={styles.root}>
      {cloneTrigger(trigger, toggle, open, id, 'menu', web ? onTriggerKeyDown : undefined)}
      {open ? (
        <FloatingLayer
          visible
          label={triggerLabel(trigger)}
          anchor={anchorRect}
          side={side}
          align={align}
          offset={MENU_OFFSET}
          nativeID={id}
          testID={testID}
          onBackdropPress={close}
          onRequestClose={close}
          style={style}>
          <MenuList
            rows={rows}
            activeIndex={activeIndex}
            onActiveChange={setActiveIndex}
            onActivate={(row) => {
              row.onSelect?.();
              if (row.kind !== 'checkbox') close();
            }}
            onDismiss={close}
          />
        </FloatingLayer>
      ) : null}
    </View>
  );
}
