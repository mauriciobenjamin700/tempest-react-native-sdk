import type { ReactElement, ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { TriggerElementProps } from '../internal/cloneTrigger';
import type { MenuRow } from '../internal/MenuList';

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
 * Platform divergences: `trigger` receives `onPress` (not `onClick`);
 * `className` becomes `style`; `portal` is accepted for parity but the menu
 * always floats in a transparent `Modal`. Checkbox entries use role
 * `menuitemcheckbox` on web and `menuitem` with `accessibilityState.checked`
 * on native.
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

/** Converts a {@link DropdownMenuEntry} into a {@link MenuRow}. */
export function toMenuRow(entry: DropdownMenuEntry): MenuRow {
  if (entry.type === 'separator') return { kind: 'separator', key: entry.id };
  if (entry.type === 'label') return { kind: 'label', key: entry.id, label: entry.label };
  if (entry.type === 'checkbox') return { ...entry, kind: 'checkbox', key: entry.id };
  return { ...entry, kind: 'item', key: entry.id };
}
