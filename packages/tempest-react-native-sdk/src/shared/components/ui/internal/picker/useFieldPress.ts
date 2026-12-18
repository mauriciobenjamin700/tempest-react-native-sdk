import type { ViewProps } from 'react-native';

import { isWebPicker } from './webAria';

type MouseDownTarget = {
  tagName?: string;
  closest?: (selector: string) => unknown;
};

type WebMouseDownEvent = {
  preventDefault: () => void;
  target?: MouseDownTarget | null;
};

/**
 * Builds the props for a field container that focuses/opens the picker when pressed on
 * empty space, chevron, or chips area.
 *
 * - **Web:** handles `onMouseDown`. Presses inside a `[role="button"]` or
 *   `<button>` only `preventDefault` so focus stays on the input without
 *   reopening; presses on `<input>` call `onPress` without `preventDefault`;
 *   everything else `preventDefault`s and calls `onPress`.
 * - **Native:** uses the responder system (`onStartShouldSetResponder` +
 *   `onResponderRelease`) so tapping empty space inside the field responds.
 *
 * @param onPress - Action to focus the input and/or open the list.
 * @param disabled - Returns `{}` when `true`.
 * @returns Props to spread on the field container `View`.
 */
export function useFieldPress(onPress: () => void, disabled: boolean): ViewProps {
  if (disabled) {
    return {};
  }
  if (isWebPicker()) {
    return {
      onMouseDown: (event: WebMouseDownEvent) => {
        const target = event.target;
        if (target?.closest?.('[role="button"], button')) {
          event.preventDefault();
          return;
        }
        if (target?.tagName === 'INPUT') {
          onPress();
          return;
        }
        event.preventDefault();
        onPress();
      },
    } as unknown as ViewProps;
  }
  return {
    onStartShouldSetResponder: () => true,
    onResponderRelease: () => onPress(),
  };
}
