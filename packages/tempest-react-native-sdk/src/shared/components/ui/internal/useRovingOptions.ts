import { useCallback, useRef, useState } from 'react';
import { type KeyDownEvent, Platform } from 'react-native';

/** Minimal DOM-like focusable target exposed by `react-native-web` refs. */
export type FocusableOptionNode = {
  focus?: () => void;
};

/** Roving tabindex and keyboard props spread onto each option on web. */
export type RovingOptionProps = {
  ref?: (node: FocusableOptionNode | null) => void;
  tabIndex?: 0 | -1;
  onFocus?: () => void;
  onBlur?: () => void;
  onKeyDown?: (event: KeyDownEvent) => void;
};

/** Configuration for {@link useRovingOptions}. */
export type UseRovingOptionsConfig = {
  count: number;
  selectedIndex: number;
  isDisabled?: (index: number) => boolean;
  selectOnArrow: boolean;
  onSelect: (index: number) => void;
};

type WebKeyEventPayload = {
  key?: string;
  repeat?: boolean;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
};

function findFirstEnabled(count: number, isDisabled?: (index: number) => boolean): number {
  for (let i = 0; i < count; i += 1) {
    if (!isDisabled?.(i)) return i;
  }
  return -1;
}

function findNextEnabled(
  start: number,
  step: 1 | -1,
  count: number,
  isDisabled?: (index: number) => boolean
): number {
  if (count <= 0) return -1;
  for (let offset = 1; offset <= count; offset += 1) {
    const candidate = (start + step * offset + count) % count;
    if (!isDisabled?.(candidate)) return candidate;
  }
  return -1;
}

/**
 * Implements the ARIA roving-tabindex keyboard contract for a list of options
 * on web (`react-native-web`), returning empty props on native platforms.
 *
 * Maintains a single `Tab` stop (focused option, otherwise selected option,
 * otherwise first enabled option), moves focus (and optionally selection) on
 * arrow keys skipping disabled items and wrapping around, activates on `Space`
 * (ignoring auto-repeat), leaves `Enter` to `Pressable`, and ignores modified
 * key presses.
 *
 * @param config - Option count, selection state and callbacks.
 * @returns Getter that returns props to spread on the option at `index`.
 */
export function useRovingOptions({
  count,
  selectedIndex,
  isDisabled,
  selectOnArrow,
  onSelect,
}: UseRovingOptionsConfig): (index: number) => RovingOptionProps {
  const nodesRef = useRef<(FocusableOptionNode | null)[]>([]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const isWeb = Platform.OS === 'web';

  const isEnabled = useCallback(
    (index: number | null): index is number =>
      index !== null && index >= 0 && index < count && !isDisabled?.(index),
    [count, isDisabled]
  );

  const tabStop = isEnabled(focusedIndex)
    ? focusedIndex
    : isEnabled(selectedIndex)
      ? selectedIndex
      : findFirstEnabled(count, isDisabled);

  const getOptionProps = useCallback(
    (index: number): RovingOptionProps => {
      if (!isWeb) return {};

      const moveBy = (step: 1 | -1): void => {
        const next = findNextEnabled(index, step, count, isDisabled);
        if (next < 0) return;
        setFocusedIndex(next);
        nodesRef.current[next]?.focus?.();
        if (selectOnArrow) onSelect(next);
      };

      return {
        ref: (node) => {
          nodesRef.current[index] = node;
        },
        tabIndex: index === tabStop ? 0 : -1,
        onFocus: () => setFocusedIndex(index),
        onBlur: () => setFocusedIndex((prev) => (prev === index ? null : prev)),
        onKeyDown: (event) => {
          const native = event.nativeEvent as WebKeyEventPayload;
          if (native.altKey || native.ctrlKey || native.metaKey || native.shiftKey) {
            return;
          }
          const key = native.key;
          if (key === ' ' || key === 'Spacebar') {
            event.preventDefault();
            if (!native.repeat && !isDisabled?.(index)) {
              onSelect(index);
            }
            return;
          }
          if (key === 'ArrowDown' || key === 'ArrowRight') {
            event.preventDefault();
            moveBy(1);
            return;
          }
          if (key === 'ArrowUp' || key === 'ArrowLeft') {
            event.preventDefault();
            moveBy(-1);
          }
        },
      };
    },
    [count, isDisabled, isWeb, onSelect, selectOnArrow, tabStop]
  );

  return getOptionProps;
}
