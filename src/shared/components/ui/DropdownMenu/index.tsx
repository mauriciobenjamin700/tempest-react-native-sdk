import { type ReactElement, type ReactNode, useId, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '@/shared/hooks';

import { cloneTrigger, type TriggerElementProps } from '../internal/cloneTrigger';
import { FloatingLayer } from '../internal/FloatingLayer';
import { MenuList, type MenuRow } from '../internal/MenuList';
import { useAnchorRect } from '../internal/useAnchorRect';
import { createStyles } from './styles.module';

export type DropdownMenuPlacement = 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end';

/**
 * One entry of a {@link DropdownMenu}. Same union as the web SDK: actions,
 * checkbox entries (which keep the menu open when toggled), separators and
 * section labels.
 */
export type DropdownMenuEntry =
  | {
      type: 'item';
      id: string;
      label: ReactNode;
      icon?: ReactNode;
      danger?: boolean;
      disabled?: boolean;
      onSelect: () => void;
    }
  | {
      type: 'checkbox';
      id: string;
      label: ReactNode;
      icon?: ReactNode;
      checked: boolean;
      disabled?: boolean;
      onSelect: () => void;
    }
  | { type: 'separator'; id: string }
  | { type: 'label'; id: string; label: ReactNode };

/**
 * Props of {@link DropdownMenu}. Mirrors the web SDK `DropdownMenuProps`.
 *
 * Platform divergences: `trigger` receives `onPress` (not `onClick`/`onKeyDown`);
 * `className` becomes `style`; `portal` is accepted for parity but the menu
 * always floats in a transparent `Modal`. Checkbox entries use role
 * `menuitem` with `accessibilityState.checked` (no `menuitemcheckbox` role in
 * React Native).
 */
export type DropdownMenuProps = {
  trigger: ReactElement<TriggerElementProps>;
  items: DropdownMenuEntry[];
  /** Default `"bottom-start"`; flips vertically when there is no room. */
  placement?: DropdownMenuPlacement;
  /** Accepted for parity with the web SDK; the menu always floats in a `Modal`. */
  portal?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Gap between trigger and menu, the same 4 px the web SDK uses. */
const MENU_OFFSET = 4;

function toRow(entry: DropdownMenuEntry): MenuRow {
  if (entry.type === 'separator') return { kind: 'separator', key: entry.id };
  if (entry.type === 'label') return { kind: 'label', key: entry.id, label: entry.label };
  if (entry.type === 'checkbox') return { ...entry, kind: 'checkbox', key: entry.id };
  return { ...entry, kind: 'item', key: entry.id };
}

/**
 * Dropdown menu: a `role="menu"` list of actions anchored to a trigger.
 *
 * Selecting an item runs `onSelect` and closes; a checkbox entry runs
 * `onSelect` and stays open, so two settings can be toggled in a row. An
 * outside press, Escape (web) or back (Android) closes it. On web ArrowUp /
 * ArrowDown / Home / End move the active entry and Enter/Space activate it.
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
  const { ref: anchorRef, rect: anchorRect, measure: measureAnchor } = useAnchorRect();
  const [side, align] = placement.split('-') as ['top' | 'bottom', 'start' | 'end'];

  const close = (): void => {
    setOpen(false);
    setActiveIndex(-1);
  };

  const toggle = (): void => {
    if (open) {
      close();
      return;
    }
    measureAnchor();
    setOpen(true);
  };

  return (
    <View ref={anchorRef} collapsable={false} style={styles.root}>
      {cloneTrigger(trigger, toggle, open, id, 'menu')}
      {open ? (
        <FloatingLayer
          visible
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
            rows={items.map(toRow)}
            activeIndex={activeIndex}
            onActiveChange={setActiveIndex}
            onActivate={(row) => {
              row.onSelect?.();
              if (row.kind !== 'checkbox') close();
            }}
          />
        </FloatingLayer>
      ) : null}
    </View>
  );
}
