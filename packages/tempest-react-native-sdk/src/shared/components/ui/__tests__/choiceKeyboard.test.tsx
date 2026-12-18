import { fireEvent, render } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { Checkbox } from '../Checkbox';
import { Radio } from '../Radio';
import { RadioGroup } from '../Radio/RadioGroup';
import { Switch } from '../Switch';

/**
 * Builds the event react-native-web hands to `onKeyDown`.
 *
 * @param key - DOM `KeyboardEvent.key` value.
 * @param repeat - Whether the key is auto-repeating.
 * @returns The event plus its `preventDefault` spy.
 */
function keyEvent(key: string, repeat = false) {
  const preventDefault = jest.fn();
  return { event: { nativeEvent: { key, repeat }, preventDefault }, preventDefault };
}

describe('Choice controls keyboard (web)', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  test('Space toggles a Checkbox and prevents the page scroll', async () => {
    const onChange = jest.fn();
    const onKeyDown = jest.fn();
    const { getByRole } = await render(
      <Checkbox label="Aceito" onChange={onChange} onKeyDown={onKeyDown} />
    );
    const { event, preventDefault } = keyEvent(' ');

    await fireEvent(getByRole('checkbox'), 'keyDown', event);

    expect(onChange).toHaveBeenCalledWith(true);
    expect(preventDefault).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalledWith(event);
  });

  test('Space flips a Switch, ignoring other keys and auto-repeat', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(<Switch label="Wi-Fi" onChange={onChange} />);

    await fireEvent(getByRole('switch'), 'keyDown', keyEvent('a').event);
    await fireEvent(getByRole('switch'), 'keyDown', keyEvent(' ', true).event);
    expect(onChange).not.toHaveBeenCalled();

    await fireEvent(getByRole('switch'), 'keyDown', keyEvent('Spacebar').event);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  test('Space selects a Radio in a group and is ignored when disabled', async () => {
    const onChange = jest.fn();
    const { getByRole, rerender } = await render(
      <RadioGroup defaultValue="a" onChange={onChange}>
        <Radio value="a" label="A" />
        <Radio value="b" label="B" />
      </RadioGroup>
    );

    await fireEvent(getByRole('radio', { name: 'B' }), 'keyDown', keyEvent(' ').event);
    expect(onChange).toHaveBeenCalledWith('b');

    await rerender(
      <RadioGroup value="a" onChange={onChange} disabled>
        <Radio value="a" label="A" />
        <Radio value="b" label="B" />
      </RadioGroup>
    );
    await fireEvent(getByRole('radio', { name: 'B' }), 'keyDown', keyEvent(' ').event);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test('native platforms get no Space handler', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const { getByRole } = await render(<Checkbox label="Nativo" />);

    expect(getByRole('checkbox').props.onKeyDown).toBeUndefined();
  });

  test('Space typed in a field nested in the label is left alone', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(<Checkbox label="Outro" onChange={onChange} />);
    const { event, preventDefault } = keyEvent(' ');

    await fireEvent(getByRole('checkbox'), 'keyDown', {
      ...event,
      target: { id: 'nested-input' },
      currentTarget: { id: 'checkbox' },
    });

    expect(onChange).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });
});
