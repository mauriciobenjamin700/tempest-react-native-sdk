import { useRef } from 'react';
import type { KeyDownEvent } from 'react-native';

import type { PickerOption } from './foldText';
import type { PickerState } from './usePickerState';
import { swallowEscapeKeyUp } from './webKeys';

/** Handlers {@link useTriggerKeys} hands back for a `PickerTrigger`. */
export type TriggerKeyHandlers = {
  /** `onKeyDown` of the trigger (web only). */
  handleKeyDown: (event: KeyDownEvent) => void;
  /** `onPress` of the trigger: toggles the list. */
  handlePress: () => void;
};

/**
 * Keyboard model of a pressable picker trigger (select-only combobox).
 *
 * Space opens the list or chooses the active option, the arrows, Home, End
 * and Escape go to {@link PickerState.handleKey}. react-native-web turns the
 * Enter `keyup` on a focused `Pressable` into `onPress`, so Enter only opens
 * the list through `onPress`; when Enter chooses an option instead, the next
 * `onPress` is swallowed so the list does not reopen.
 *
 * @param picker - State from `usePickerState`.
 * @returns {@link TriggerKeyHandlers}.
 */
export function useTriggerKeys<O extends PickerOption>(
  picker: PickerState<O>
): TriggerKeyHandlers {
  const keyHandled = useRef(false);

  function handleKeyDown(event: KeyDownEvent): void {
    const { key } = event.nativeEvent;
    if (key === ' ' || key === 'Spacebar') {
      event.preventDefault();
      if (picker.open) {
        picker.handleKey('Enter');
      } else {
        picker.openList();
      }
    } else if (key === 'Enter') {
      if (picker.open) {
        keyHandled.current = true;
        event.preventDefault();
        picker.handleKey('Enter');
      }
    } else if (picker.handleKey(key)) {
      if (key === 'Escape') {
        swallowEscapeKeyUp();
        event.stopPropagation?.();
      }
      event.preventDefault();
    }
  }

  function handlePress(): void {
    if (keyHandled.current) {
      keyHandled.current = false;
    } else if (picker.open) {
      picker.close();
    } else {
      picker.openList();
    }
  }

  return { handleKeyDown, handlePress };
}
