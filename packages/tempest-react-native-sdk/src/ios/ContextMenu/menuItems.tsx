import type { SFSymbol } from 'expo-symbols';

import { disabled as disabledModifier, SwiftButton, SwiftDivider } from '../internal/swiftUI';

/**
 * One entry of the iOS {@link ContextMenu}. Mirrors the web SDK
 * `ContextMenuItem`, with a string `label` (SwiftUI menu rows hold text, not
 * React Native views) and an optional SF Symbol `systemImage`.
 */
export type ContextMenuItem =
  | {
      label: string;
      onSelect?: () => void;
      disabled?: boolean;
      danger?: boolean;
      /** SF Symbol shown before the label, e.g. `trash`. iOS-only extra. */
      systemImage?: SFSymbol;
    }
  | { separator: true };

/**
 * Tells a separator apart from a selectable entry.
 *
 * @param item - A menu entry.
 * @returns `true` for `{ separator: true }`.
 */
export function isSeparator(item: ContextMenuItem): item is { separator: true } {
  return 'separator' in item && item.separator === true;
}

/**
 * Maps the web SDK entries onto SwiftUI menu rows: `danger` becomes the
 * `destructive` role (red text, as iOS menus show deletions) and `disabled`
 * the SwiftUI `disabled` modifier.
 *
 * @param items - Menu entries.
 * @returns SwiftUI `Button` / `Divider` elements.
 */
export function renderMenuItems(items: ContextMenuItem[]) {
  return items.map((item, index) =>
    isSeparator(item) ? (
      <SwiftDivider key={`separator-${index}`} />
    ) : (
      <SwiftButton
        key={`${item.label}-${index}`}
        label={item.label}
        systemImage={item.systemImage}
        role={item.danger ? 'destructive' : 'default'}
        onPress={item.onSelect}
        modifiers={[disabledModifier(Boolean(item.disabled))]}
      />
    )
  );
}
