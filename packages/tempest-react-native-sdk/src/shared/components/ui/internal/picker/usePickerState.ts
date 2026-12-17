import { useEffect, useRef, useState } from 'react';

import type { PickerOption } from './foldText';

/**
 * Delay before a blur closes the web list, long enough for a press in the
 * list to cancel it when the blur still happens (a touch screen, an assistive
 * technology that moves focus itself).
 */
export const PICKER_BLUR_CLOSE_DELAY = 150;

/**
 * Duration (ms) after a keyboard navigation key during which pointer hover
 * is ignored so scrolling the list does not hijack `activeIndex`.
 */
export const PICKER_HOVER_GUARD = 200;

/** Inputs of {@link usePickerState}. */
export type UsePickerStateOptions<O extends PickerOption> = {
  /** Every option, before filtering. */
  options: O[];
  /** Filter applied with the current query; omitted means no filtering. */
  filter?: (option: O, query: string) => boolean;
  /** Called when an enabled option is chosen (click, tap or Enter). */
  onCommit: (option: O) => void;
  /** Close the list after a commit (single choice) or keep it open (multiple). */
  closeOnCommit: boolean;
  /** When `true`, the list never opens and keys are ignored. */
  disabled?: boolean;
  /** Option made active when the list opens (the selected one). Default `0`. */
  initialActiveIndex?: number;
  /** Overrides `option.disabled` when deciding whether `commit` can pick it. */
  isDisabled?: (option: O) => boolean;
};

/** What {@link usePickerState} hands back to the picker components. */
export type PickerState<O extends PickerOption> = {
  open: boolean;
  query: string;
  filtered: O[];
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  activateByHover: (index: number) => void;
  openList: (startIndex?: number) => void;
  close: () => void;
  setQuery: (text: string) => void;
  commit: (option: O) => void;
  handleKey: (key: string) => boolean;
  scheduleClose: () => void;
  cancelClose: () => void;
};

/**
 * Open state, search query, active option and keyboard model shared by
 * `Select`, `Combobox` and `MultiSelect`, mirroring the web SDK listbox:
 * ArrowDown/ArrowUp open the list and move the active option, Home/End jump to
 * the ends, Enter commits the active option, Escape closes, Tab closes and lets
 * focus leave.
 *
 * On web the field's blur schedules the close (`scheduleClose`) and an outside
 * press closes the list that way. A press inside the list never blurs the
 * field: `PickerOverlay` calls `preventDefault` on its `mousedown` (the web SDK
 * `onListMouseDown`) and `cancelClose`, so the scrollbar, the padding and the
 * empty message are safe to press, not only the options.
 *
 * @param options - {@link UsePickerStateOptions}.
 * @returns {@link PickerState}.
 */
export function usePickerState<O extends PickerOption>({
  options,
  filter,
  onCommit,
  closeOnCommit,
  disabled = false,
  initialActiveIndex = 0,
  isDisabled,
}: UsePickerStateOptions<O>): PickerState<O> {
  const [open, setOpen] = useState(false);
  const [query, setQueryState] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverGuardUntil = useRef(0);
  const filtered = filter ? options.filter((option) => filter(option, query)) : options;

  useEffect(
    () => () => {
      if (closeTimer.current) {
        clearTimeout(closeTimer.current);
      }
    },
    []
  );

  function cancelClose(): void {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }

  function close(): void {
    cancelClose();
    setOpen(false);
    setQueryState('');
    setActiveIndex(0);
  }

  function openList(startIndex = initialActiveIndex): void {
    if (disabled) {
      return;
    }
    cancelClose();
    if (open) {
      return;
    }
    setActiveIndex(startIndex);
    setOpen(true);
  }

  function setQuery(text: string): void {
    setQueryState(text);
    setActiveIndex(0);
    if (!disabled) {
      setOpen(true);
    }
  }

  function scheduleClose(): void {
    cancelClose();
    closeTimer.current = setTimeout(close, PICKER_BLUR_CLOSE_DELAY);
  }

  function activateByHover(index: number): void {
    if (Date.now() < hoverGuardUntil.current) {
      return;
    }
    setActiveIndex(index);
  }

  function commit(option: O): void {
    const optionDisabled = isDisabled ? isDisabled(option) : Boolean(option.disabled);
    if (optionDisabled) {
      return;
    }
    onCommit(option);
    if (closeOnCommit) {
      close();
    } else {
      setQueryState('');
    }
  }

  function move(delta: number): void {
    setActiveIndex((current) =>
      Math.max(0, Math.min(filtered.length - 1, current + delta))
    );
  }

  function handleKey(key: string): boolean {
    if (disabled) {
      return false;
    }
    switch (key) {
      case 'ArrowDown':
      case 'ArrowUp':
        hoverGuardUntil.current = Date.now() + PICKER_HOVER_GUARD;
        if (open) {
          move(key === 'ArrowDown' ? 1 : -1);
        } else {
          openList();
        }
        return true;
      case 'Home':
      case 'End':
        if (open) {
          hoverGuardUntil.current = Date.now() + PICKER_HOVER_GUARD;
          setActiveIndex(key === 'Home' ? 0 : Math.max(0, filtered.length - 1));
        }
        return open;
      case 'Enter': {
        const option = open ? filtered[activeIndex] : undefined;
        if (option) {
          commit(option);
        }
        return open;
      }
      case 'Escape':
        if (open) {
          close();
        }
        return open;
      case 'Tab':
        if (open) {
          close();
        }
        return false;
      default:
        return false;
    }
  }

  return {
    open,
    query,
    filtered,
    activeIndex,
    setActiveIndex,
    activateByHover,
    openList,
    close,
    setQuery,
    commit,
    handleKey,
    scheduleClose,
    cancelClose,
  };
}
