import { fireEvent, render } from '@testing-library/react-native';
import { useState } from 'react';
import { Text } from 'react-native';

import { Checkbox } from '../Checkbox';
import { Radio } from '../Radio';
import { RadioGroup } from '../Radio/RadioGroup';
import { Switch } from '../Switch';
import { Toggle } from '../Toggle';
import { ToggleGroup } from '../ToggleGroup';
import { ToggleGroupItem } from '../ToggleGroup/ToggleGroupItem';

describe('Choice controls', () => {
  describe('Checkbox', () => {
    test('renders label/description and toggles uncontrolled state', async () => {
      const onChange = jest.fn();
      const { getByRole, getByText, queryByTestId } = await render(
        <Checkbox label="Aceito" description="Termos de uso" onChange={onChange} />
      );

      expect(getByText('Termos de uso')).toBeTruthy();
      const box = getByRole('checkbox', { name: 'Aceito' });
      expect(box.props.accessibilityState.checked).toBe(false);
      expect(queryByTestId('checkbox-check')).toBeNull();

      await fireEvent.press(box);

      expect(onChange).toHaveBeenCalledWith(true);
      expect(getByRole('checkbox').props.accessibilityState.checked).toBe(true);
      expect(queryByTestId('checkbox-check')).toBeTruthy();
    });

    test('controlled mode only changes through the parent', async () => {
      const onChange = jest.fn();
      const { getByRole } = await render(
        <Checkbox label="Fixo" checked={false} onChange={onChange} />
      );

      await fireEvent.press(getByRole('checkbox'));

      expect(onChange).toHaveBeenCalledWith(true);
      expect(getByRole('checkbox').props.accessibilityState.checked).toBe(false);
    });

    test('indeterminate exposes mixed state and renders the dash', async () => {
      const { getByRole, getByTestId } = await render(
        <Checkbox label="Todos" indeterminate defaultChecked />
      );

      expect(getByRole('checkbox').props.accessibilityState.checked).toBe('mixed');
      expect(getByTestId('checkbox-dash')).toBeTruthy();
    });

    test('disabled blocks interaction', async () => {
      const onChange = jest.fn();
      const { getByRole } = await render(
        <Checkbox label="Off" disabled onChange={onChange} />
      );

      await fireEvent.press(getByRole('checkbox'));

      expect(onChange).not.toHaveBeenCalled();
      expect(getByRole('checkbox').props.accessibilityState.disabled).toBe(true);
    });
  });

  describe('Radio & RadioGroup', () => {
    test('uncontrolled group selects one radio at a time', async () => {
      const onChange = jest.fn();
      const { getByRole, getAllByRole, getByLabelText } = await render(
        <RadioGroup defaultValue="a" onChange={onChange} accessibilityLabel="Plano">
          <Radio value="a" label="Plano A" />
          <Radio value="b" label="Plano B" description="Mais popular" />
        </RadioGroup>
      );

      expect(getByLabelText('Plano').props.accessibilityRole).toBe('radiogroup');
      expect(getByRole('radio', { name: 'Plano A' }).props.accessibilityState.checked).toBe(true);

      await fireEvent.press(getByRole('radio', { name: 'Plano B' }));

      expect(onChange).toHaveBeenCalledWith('b');
      const [a, b] = getAllByRole('radio');
      expect(a.props.accessibilityState.checked).toBe(false);
      expect(b.props.accessibilityState.checked).toBe(true);
    });

    test('controlled group follows value and group disabled wins', async () => {
      const onChange = jest.fn();
      const { getByRole, rerender } = await render(
        <RadioGroup value="a" onChange={onChange}>
          <Radio value="a" label="A" />
          <Radio value="b" label="B" />
        </RadioGroup>
      );

      await fireEvent.press(getByRole('radio', { name: 'B' }));
      expect(onChange).toHaveBeenCalledWith('b');
      expect(getByRole('radio', { name: 'A' }).props.accessibilityState.checked).toBe(true);

      await rerender(
        <RadioGroup value="a" onChange={onChange} disabled horizontal>
          <Radio value="a" label="A" />
          <Radio value="b" label="B" disabled={false} />
        </RadioGroup>
      );
      await fireEvent.press(getByRole('radio', { name: 'B' }));
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(getByRole('radio', { name: 'B' }).props.accessibilityState.disabled).toBe(true);
    });

    test('standalone radio uses checked and reports its value', async () => {
      const onChange = jest.fn();
      const { getByRole, getByTestId, queryByTestId, rerender } = await render(
        <Radio value="x" label="Solo" checked={false} onChange={onChange} />
      );

      expect(queryByTestId('radio-dot')).toBeNull();
      await fireEvent.press(getByRole('radio'));
      expect(onChange).toHaveBeenCalledWith('x');

      await rerender(<Radio value="x" label="Solo" checked onChange={onChange} />);
      expect(getByTestId('radio-dot')).toBeTruthy();
      await fireEvent.press(getByRole('radio'));
      expect(onChange).toHaveBeenCalledTimes(1);
    });

    test('pressing the already-selected radio does not notify again', async () => {
      const groupChange = jest.fn();
      const radioChange = jest.fn();
      const { getByRole } = await render(
        <RadioGroup defaultValue="a" onChange={groupChange}>
          <Radio value="a" label="A" onChange={radioChange} />
          <Radio value="b" label="B" />
        </RadioGroup>
      );

      await fireEvent.press(getByRole('radio', { name: 'A' }));

      expect(groupChange).not.toHaveBeenCalled();
      expect(radioChange).not.toHaveBeenCalled();
    });

    test('a disabled radio stays disabled inside an enabled group', async () => {
      const onChange = jest.fn();
      const { getByRole } = await render(
        <RadioGroup disabled={false} onChange={onChange}>
          <Radio value="a" label="A" disabled />
        </RadioGroup>
      );

      await fireEvent.press(getByRole('radio'));

      expect(onChange).not.toHaveBeenCalled();
      expect(getByRole('radio').props.accessibilityState.disabled).toBe(true);
    });
  });

  describe('Switch', () => {
    test('toggles uncontrolled state and exposes switch role', async () => {
      const onChange = jest.fn();
      const { getByRole } = await render(
        <Switch label="Notificações" defaultChecked onChange={onChange} />
      );
      const control = getByRole('switch', { name: 'Notificações' });
      expect(control.props.accessibilityState.checked).toBe(true);

      await fireEvent.press(control);

      expect(onChange).toHaveBeenCalledWith(false);
      expect(getByRole('switch').props.accessibilityState.checked).toBe(false);
    });

    test('controlled and disabled', async () => {
      const onChange = jest.fn();
      const { getByRole, rerender } = await render(
        <Switch label="Wi-Fi" checked onChange={onChange} />
      );
      await fireEvent.press(getByRole('switch'));
      expect(onChange).toHaveBeenCalledWith(false);
      expect(getByRole('switch').props.accessibilityState.checked).toBe(true);

      await rerender(<Switch label="Wi-Fi" checked disabled onChange={onChange} />);
      await fireEvent.press(getByRole('switch'));
      expect(onChange).toHaveBeenCalledTimes(1);
    });
  });

  describe('Toggle', () => {
    test('uncontrolled toggle flips pressed state', async () => {
      const onPressedChange = jest.fn();
      const onPress = jest.fn();
      const { getByRole } = await render(
        <Toggle variant="outline" size="sm" onPress={onPress} onPressedChange={onPressedChange}>
          Negrito
        </Toggle>
      );
      const button = getByRole('togglebutton', { name: 'Negrito' });
      expect(button.props.accessibilityState.checked).toBe(false);

      await fireEvent.press(button);

      expect(onPress).toHaveBeenCalledTimes(1);
      expect(onPressedChange).toHaveBeenCalledWith(true);
      expect(getByRole('togglebutton').props.accessibilityState.checked).toBe(true);
    });

    test('controlled, disabled and non-string children', async () => {
      const onPressedChange = jest.fn();
      const { getByRole, getByText, rerender } = await render(
        <Toggle pressed size="lg" onPressedChange={onPressedChange} accessibilityLabel="Itálico">
          <Text>I</Text>
        </Toggle>
      );
      expect(getByText('I')).toBeTruthy();
      await fireEvent.press(getByRole('togglebutton'));
      expect(onPressedChange).toHaveBeenCalledWith(false);
      expect(getByRole('togglebutton').props.accessibilityState.checked).toBe(true);

      await rerender(
        <Toggle pressed disabled onPressedChange={onPressedChange}>
          I
        </Toggle>
      );
      await fireEvent.press(getByRole('togglebutton'));
      expect(onPressedChange).toHaveBeenCalledTimes(1);
      expect(getByRole('togglebutton').props.accessibilityState.disabled).toBe(true);
    });
  });

  describe('ToggleGroup', () => {
    test('single mode keeps one value and clears to empty string', async () => {
      const onValueChange = jest.fn();
      const { getByRole } = await render(
        <ToggleGroup defaultValue="left" onValueChange={onValueChange}>
          <ToggleGroupItem value="left">Esquerda</ToggleGroupItem>
          <ToggleGroupItem value="center">Centro</ToggleGroupItem>
        </ToggleGroup>
      );
      const center = () => getByRole('togglebutton', { name: 'Centro' });

      await fireEvent.press(center());
      expect(onValueChange).toHaveBeenLastCalledWith('center');
      expect(center().props.accessibilityState.checked).toBe(true);
      expect(
        getByRole('togglebutton', { name: 'Esquerda' }).props.accessibilityState.checked
      ).toBe(false);

      await fireEvent.press(center());
      expect(onValueChange).toHaveBeenLastCalledWith('');
    });

    test('multiple mode keeps a set and supports controlled value', async () => {
      function Harness() {
        const [value, setValue] = useState<string | string[]>(['b']);
        return (
          <ToggleGroup type="multiple" value={value} onValueChange={setValue}>
            <ToggleGroupItem value="b">B</ToggleGroupItem>
            <ToggleGroupItem value="i">I</ToggleGroupItem>
            <ToggleGroupItem value="u" disabled>
              U
            </ToggleGroupItem>
          </ToggleGroup>
        );
      }
      const { getByRole } = await render(<Harness />);
      const item = (name: string) => getByRole('togglebutton', { name });

      await fireEvent.press(item('I'));
      expect(item('B').props.accessibilityState.checked).toBe(true);
      expect(item('I').props.accessibilityState.checked).toBe(true);

      await fireEvent.press(item('B'));
      expect(item('B').props.accessibilityState.checked).toBe(false);

      await fireEvent.press(item('U'));
      expect(item('U').props.accessibilityState).toEqual({ checked: false, disabled: true });
    });

    test('group disabled disables every item and item outside group throws', async () => {
      const onValueChange = jest.fn();
      const { getByRole } = await render(
        <ToggleGroup disabled onValueChange={onValueChange}>
          <ToggleGroupItem value="a">A</ToggleGroupItem>
        </ToggleGroup>
      );
      await fireEvent.press(getByRole('togglebutton', { name: 'A' }));
      expect(onValueChange).not.toHaveBeenCalled();

      const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
      await expect(
        render(<ToggleGroupItem value="x">X</ToggleGroupItem>)
      ).rejects.toThrow('ToggleGroupItem must be used within a ToggleGroup');
      spy.mockRestore();
    });
  });
});
