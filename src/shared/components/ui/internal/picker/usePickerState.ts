import { useEffect, useRef, useState } from 'react';

import type { PickerOption } from './foldText';

/**
 * Delay before a blur closes the web list, long enough for a press on an
 * option (which moves focus away from the field first) to cancel it.
 */
export const PICKER_BLUR_CLOSE_DELAY = 150;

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
};

/** What {@link usePickerState} hands back to the picker components. */
export type PickerState<O extends PickerOption> = {
  open: boolean;
  query: string;
  filtered: O[];
  activeIndex: number;
  setActiveIndex: (index: number) => void;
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
 * `scheduleClose`/`cancelClose` replace the web SDK `mousedown` +
 * `preventDefault` trick, which React Native cannot express: the field's blur
 * schedules the close and a press on an option cancels it.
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
}: UsePickerStateOptions<O>): PickerState<O> {
  const [open, setOpen] = useState(false);
  const [query, setQueryState] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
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
    if (disabled || open) {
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

  function commit(option: O): void {
    if (option.disabled) {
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
        if (open) {
          move(key === 'ArrowDown' ? 1 : -1);
        } else {
          openList();
        }
        return true;
      case 'Home':
      case 'End':
        if (open) {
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
    openList,
    close,
    setQuery,
    commit,
    handleKey,
    scheduleClose,
    cancelClose,
  };
}
