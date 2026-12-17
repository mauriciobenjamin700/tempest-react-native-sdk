import { type ComponentRef, type ReactNode, useEffect, useRef } from 'react';
import { type KeyDownEvent, Platform, Pressable, type Role, ScrollView, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren, textOf } from '../../../utils/renderTextChildren';

import { createMenuStyles } from './menuStyles';
import { stepSelectable } from './menuNavigation';

/** One normalized row of a menu, shared by `DropdownMenu` and `ContextMenu`. */
export type MenuRow =
  | {
      kind: 'item' | 'checkbox';
      key: string;
      label: ReactNode;
      icon?: ReactNode;
      danger?: boolean;
      disabled?: boolean;
      checked?: boolean;
      onSelect?: () => void;
    }
  | { kind: 'separator'; key: string }
  | { kind: 'label'; key: string; label: ReactNode };

/** Props of {@link MenuList}. */
export type MenuListProps = {
  rows: readonly MenuRow[];
  activeIndex: number;
  onActiveChange: (index: number) => void;
  onActivate: (row: Extract<MenuRow, { kind: 'item' | 'checkbox' }>) => void;
  onDismiss: () => void;
};

/** Indexes of the rows that can be activated. */
export function selectableRows(rows: readonly MenuRow[]): number[] {
  return rows
    .map((row, index) => ((row.kind === 'item' || row.kind === 'checkbox') && !row.disabled ? index : -1))
    .filter((index) => index !== -1);
}

/**
 * `role="menu"` list with `menuitem` rows, separators and labels.
 *
 * On web the list owns the keyboard model of the web SDK menus: ArrowUp /
 * ArrowDown move with wrap, Home / End jump to the ends, Enter or Space
 * activate the active row (Escape is the host `Modal`'s `onRequestClose`).
 * On web the list takes focus when it mounts so the keys reach it, and DOM
 * focus then follows the active row (roving `tabIndex`, like the web SDK), so
 * screen readers announce arrow-key navigation; keys bubble back to the list.
 * Checkbox rows use `menuitemcheckbox` on web and `menuitem` with
 * `accessibilityState.checked` on native.
 */
export function MenuList({ rows, activeIndex, onActiveChange, onActivate, onDismiss }: MenuListProps) {
  const styles = useStyles(createMenuStyles);
  const selectable = selectableRows(rows);
  const listRef = useRef<ComponentRef<typeof View>>(null);
  const rowRefs = useRef(new Map<number, ComponentRef<typeof View>>());
  const web = Platform.OS === 'web';

  useEffect(() => {
    if (!web) return;
    const row = activeIndex >= 0 ? rowRefs.current.get(activeIndex) : undefined;
    (row ?? listRef.current)?.focus();
  }, [web, activeIndex]);

  const onKeyDown = (event: KeyDownEvent): void => {
    const { key } = event.nativeEvent;
    if (key === 'Tab') {
      event.preventDefault();
      onDismiss();
      return;
    }
    const last = selectable[selectable.length - 1] ?? -1;
    const target: Record<string, number | undefined> = {
      ArrowDown: stepSelectable(selectable, activeIndex, 1),
      ArrowUp: stepSelectable(selectable, activeIndex, -1),
      Home: selectable[0],
      End: last,
    };
    if (key in target) {
      event.preventDefault();
      onActiveChange(target[key] ?? -1);
      return;
    }
    const row = rows[activeIndex];
    if ((key === 'Enter' || key === ' ') && row && (row.kind === 'item' || row.kind === 'checkbox')) {
      event.preventDefault();
      onActivate(row);
    }
  };

  return (
    <View
      ref={listRef}
      testID="menu-list"
      role="menu"
      aria-orientation="vertical"
      tabIndex={-1}
      onKeyDown={onKeyDown}
      style={styles.menu}>
      <ScrollView>
        {rows.map((row, index) => {
          if (row.kind === 'separator') {
            return <View key={row.key} role="separator" aria-hidden style={styles.separator} />;
          }
          if (row.kind === 'label') {
            return (
              <View key={row.key} role="presentation" style={styles.labelRow}>
                {renderTextChildren(row.label, styles.labelText)}
              </View>
            );
          }
          const active = activeIndex === index;
          return (
            <Pressable
              key={row.key}
              ref={(node) => {
                if (node) rowRefs.current.set(index, node);
                else rowRefs.current.delete(index);
              }}
              role={(web && row.kind === 'checkbox' ? 'menuitemcheckbox' : 'menuitem') as Role}
              tabIndex={web ? (active ? 0 : -1) : undefined}
              aria-label={textOf(row.label)}
              accessibilityState={{
                disabled: Boolean(row.disabled),
                checked: row.kind === 'checkbox' ? row.checked : undefined,
              }}
              aria-checked={row.kind === 'checkbox' ? row.checked : undefined}
              disabled={row.disabled}
              onPress={() => onActivate(row)}
              onHoverIn={() => onActiveChange(index)}
              style={({ pressed }) => [
                styles.item,
                (active || pressed) && styles.itemActive,
                row.disabled && styles.itemDisabled,
              ]}>
              {row.kind === 'checkbox' ? (
                <View style={styles.check}>
                  {renderTextChildren(row.checked ? '✓' : '', styles.itemText)}
                </View>
              ) : null}
              {row.icon ? <View aria-hidden>{renderTextChildren(row.icon, styles.itemText)}</View> : null}
              {renderTextChildren(row.label, [
                styles.itemText,
                row.kind === 'item' && row.danger && styles.itemDanger,
              ])}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
