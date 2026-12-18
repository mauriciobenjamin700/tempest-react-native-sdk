import { fireEvent, render } from '@testing-library/react-native';
import { type GestureResponderEvent, Platform } from 'react-native';

import { Toggle } from '../Toggle';
import { pressedA11yProps } from '../Toggle/a11y';

/**
 * Builds a press event whose `preventDefault` is observable through
 * `isDefaultPrevented`, like the synthetic events RN and react-native-web emit.
 *
 * @returns A minimal press event.
 */
function pressEvent() {
  let prevented = false;
  return {
    preventDefault: () => {
      prevented = true;
    },
    isDefaultPrevented: () => prevented,
  };
}

describe('Toggle accessibility and cancellation', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  test('pressedA11yProps uses button + aria-pressed on web', () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });

    expect(pressedA11yProps(true, false)).toEqual({
      accessibilityRole: 'button',
      'aria-pressed': true,
      'aria-disabled': false,
    });
    expect(pressedA11yProps(false, true)).toEqual({
      accessibilityRole: 'button',
      'aria-pressed': false,
      'aria-disabled': true,
    });
  });

  test('pressedA11yProps uses togglebutton + accessibilityState on native', () => {
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });

    expect(pressedA11yProps(true, false)).toEqual({
      accessibilityRole: 'togglebutton',
      accessibilityState: { checked: true, disabled: false },
    });
  });

  test('preventDefault inside onPress cancels the toggle', async () => {
    const onPressedChange = jest.fn();
    const onPress = jest.fn((event: GestureResponderEvent) => event.preventDefault());
    const { getByRole } = await render(
      <Toggle onPress={onPress} onPressedChange={onPressedChange}>
        Negrito
      </Toggle>
    );

    await fireEvent.press(getByRole('togglebutton'), pressEvent());

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onPressedChange).not.toHaveBeenCalled();
    expect(getByRole('togglebutton').props.accessibilityState.checked).toBe(false);
  });
});
