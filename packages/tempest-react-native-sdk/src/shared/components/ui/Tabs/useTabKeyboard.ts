import { useRef, useState } from 'react';
import { type KeyDownEvent, Platform } from 'react-native';

type Focusable = {
  focus?: (options?: { preventScroll?: boolean }) => void;
};

type WebKeyEvent = {
  key?: string;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
};

/** Props returned by {@link useTabKeyboard} for each tab on web. */
export type TabKeyboardProps = {
  ref?: (node: Focusable | null) => void;
  tabIndex?: 0 | -1;
  onFocus?: () => void;
  onBlur?: () => void;
  onKeyDown?: (event: KeyDownEvent) => void;
};

/**
 * Resolves the next enabled tab index for a keyboard navigation key.
 *
 * `ArrowLeft` and `ArrowRight` skip disabled tabs and wrap around; `Home`
 * and `End` jump to the first and last enabled tab. Returns `-1` when no tab
 * is enabled or the key does not navigate.
 *
 * @param items - Tab descriptors in display order.
 * @param from - Index of the currently focused tab.
 * @param key - Key name from `KeyboardEvent.key`.
 * @returns Target tab index, or `-1` when none applies.
 */
export function targetTabIndex(
  items: readonly { disabled?: boolean }[],
  from: number,
  key: string
): number {
  const len = items.length;
  if (len === 0) return -1;

  if (key === 'Home') {
    return items.findIndex((item) => !item.disabled);
  }
  if (key === 'End') {
    for (let i = len - 1; i >= 0; i--) {
      if (!items[i]?.disabled) return i;
    }
    return -1;
  }

  const step = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0;
  if (step === 0) return -1;

  for (let offset = 1; offset <= len; offset++) {
    const idx = (((from + offset * step) % len) + len) % len;
    if (!items[idx]?.disabled) return idx;
  }
  return -1;
}

type UseTabKeyboardOptions = {
  items: readonly { id: string; disabled?: boolean }[];
  activeId: string | undefined;
  activation: 'automatic' | 'manual';
  onActivate: (id: string) => void;
  reveal: (id: string | undefined) => void;
};

/**
 * Manages roving `tabIndex` and arrow/Home/End keyboard navigation for
 * {@link Tabs} on web. Returns empty props on native so `tabIndex: -1` never
 * hides tabs from a hardware keyboard.
 *
 * @param options - Tab list, active id, activation mode, and callbacks.
 * @returns Helper returning keyboard props for a given tab index and id.
 */
export function useTabKeyboard({
  items,
  activeId,
  activation,
  onActivate,
  reveal,
}: UseTabKeyboardOptions) {
  const [focusedId, setFocusedId] = useState<string | undefined>(undefined);
  const tabRefs = useRef(new Map<string, Focusable | null>());

  if (Platform.OS !== 'web') {
    return () => ({}) as TabKeyboardProps;
  }

  const isEnabled = (id: string | undefined) =>
    id !== undefined && items.some((item) => item.id === id && !item.disabled);

  const rovingId = isEnabled(focusedId)
    ? focusedId
    : isEnabled(activeId)
      ? activeId
      : items.find((item) => !item.disabled)?.id;

  return (index: number, id: string): TabKeyboardProps => ({
    ref: (node) => {
      if (node) tabRefs.current.set(id, node);
      else tabRefs.current.delete(id);
    },
    tabIndex: id === rovingId ? 0 : -1,
    onFocus: () => {
      setFocusedId(id);
    },
    onBlur: () => {
      setFocusedId((prev) => (prev === id ? undefined : prev));
    },
    onKeyDown: (event) => {
      const native = event.nativeEvent as WebKeyEvent;
      if (native.altKey || native.ctrlKey || native.metaKey || native.shiftKey) {
        return;
      }
      const nextIndex = native.key ? targetTabIndex(items, index, native.key) : -1;
      if (nextIndex < 0) return;

      event.preventDefault();
      const nextItem = items[nextIndex];
      if (!nextItem) return;

      setFocusedId(nextItem.id);
      tabRefs.current.get(nextItem.id)?.focus?.({ preventScroll: true });
      reveal(nextItem.id);
      if (activation === 'automatic' && nextItem.id !== activeId) {
        onActivate(nextItem.id);
      }
    },
  });
}
