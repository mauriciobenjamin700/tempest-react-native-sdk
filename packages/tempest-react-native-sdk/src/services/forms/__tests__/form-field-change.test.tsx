import { act, fireEvent, render } from '@testing-library/react-native';

import { Input } from '../../../shared/components/ui/Input';

import { createFormControl } from '../form/createFormControl';
import { FormField } from '../FormField';

describe('FormField with Input', () => {
  test('a keystroke that fires both onChange and onChangeText changes the value once', async () => {
    const control = createFormControl({ defaultValues: { name: '' }, mode: 'onChange' });
    const values: unknown[] = [control.getSnapshot().values];
    control.subscribe(() => {
      const current = control.getSnapshot().values;
      if (values[values.length - 1] !== current) values.push(current);
    });
    const screen = await render(
      <FormField name="name" control={control}>
        <Input accessibilityLabel="name" />
      </FormField>
    );
    const input = screen.getByLabelText('name');
    await act(async () => {
      fireEvent(input, 'change', { nativeEvent: { text: 'A' } });
      fireEvent.changeText(input, 'A');
    });
    expect(values).toEqual([{ name: '' }, { name: 'A' }]);
    expect(control.getSnapshot().dirtyFields).toEqual({ name: true });
  });
});
