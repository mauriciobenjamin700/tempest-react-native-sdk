import { fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ContextMenu, DatePicker, Select, Switch } from '../index';

jest.mock('@expo/ui/swift-ui', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const { Pressable, Text: RNText, View } =
    jest.requireActual<typeof import('react-native')>('react-native');
  const host = (name: string) => {
    function SwiftHostMock({ children, ...props }: { children?: React.ReactNode }) {
      return createElement(View, { testID: `swift-${name}`, ...props }, children);
    }
    return SwiftHostMock;
  };
  const ContextMenu = host('ContextMenu');
  Object.assign(ContextMenu, { Trigger: host('Trigger'), Items: host('Items') });
  return {
    Host: host('Host'),
    RNHostView: host('RNHostView'),
    DatePicker: host('DatePicker'),
    Picker: host('Picker'),
    Toggle: host('Toggle'),
    Divider: host('Divider'),
    Menu: ({ label, children }: { label: React.ReactNode; children: React.ReactNode }) =>
      createElement(View, { testID: 'swift-Menu' }, label, children),
    ContextMenu,
    Text: ({ children, modifiers }: { children: React.ReactNode; modifiers: unknown }) =>
      createElement(RNText, { modifiers } as object, children),
    Button: ({ label, onPress, role, modifiers }: Record<string, unknown>) =>
      createElement(Pressable, { accessibilityLabel: label, onPress, role, modifiers } as object),
  };
});

jest.mock('@expo/ui/swift-ui/modifiers', () => ({
  accessibilityLabel: (value: string) => ({ $type: 'accessibilityLabel', value }),
  datePickerStyle: (value: string) => ({ $type: 'datePickerStyle', value }),
  disabled: (value: boolean) => ({ $type: 'disabled', value }),
  labelsHidden: () => ({ $type: 'labelsHidden' }),
  pickerStyle: (value: string) => ({ $type: 'pickerStyle', value }),
  tag: (value: string | number) => ({ $type: 'tag', value }),
}));

describe('iOS SwiftUI controls', () => {
  test('DatePicker maps the web value, bounds and mode onto SwiftUI', async () => {
    const onChange = jest.fn();
    const { getByTestId, getByText } = await render(
      <DatePicker
        label="Nascimento"
        helperText="Use a data do documento"
        value="2026-05-09T14:30"
        min="2026-01-01T00:00"
        mode="datetime-local"
        presentation="graphical"
        onChange={onChange}
      />
    );
    const picker = getByTestId('swift-DatePicker');

    expect(getByText('Nascimento')).toBeTruthy();
    expect(getByText('Use a data do documento')).toBeTruthy();
    expect(picker.props.selection).toEqual(new Date(2026, 4, 9, 14, 30));
    expect(picker.props.range.start).toEqual(new Date(2026, 0, 1));
    expect(picker.props.range.end).toBeUndefined();
    expect(picker.props.displayedComponents).toEqual(['date', 'hourAndMinute']);
    expect(picker.props.modifiers).toContainEqual({ $type: 'datePickerStyle', value: 'graphical' });

    await fireEvent(picker, 'dateChange', new Date(2027, 11, 31, 23, 5));

    expect(onChange).toHaveBeenCalledWith('2027-12-31T23:05');
  });

  test('DatePicker shows the error instead of the helper text', async () => {
    const { getByText, queryByText } = await render(
      <DatePicker value="" onChange={jest.fn()} helperText="Ajuda" error="Obrigatório" />
    );

    expect(getByText('Obrigatório')).toBeTruthy();
    expect(queryByText('Ajuda')).toBeNull();
  });

  test('Select is uncontrolled, hides the placeholder once picked and tags disabled options', async () => {
    const onChange = jest.fn();
    const { getByTestId, getByText, queryByText } = await render(
      <Select
        placeholder="Escolha"
        options={[
          { value: 'sp', label: 'São Paulo' },
          { value: 'rj', label: 'Rio', disabled: true },
        ]}
        onChange={onChange}
      />
    );

    expect(getByTestId('swift-Picker').props.selection).toBe('');
    expect(getByText('Escolha').props.modifiers).toEqual([{ $type: 'tag', value: '' }]);
    expect(getByText('Rio').props.modifiers).toContainEqual({ $type: 'disabled', value: true });

    await fireEvent(getByTestId('swift-Picker'), 'selectionChange', 'sp');

    expect(onChange).toHaveBeenCalledWith('sp');
    expect(getByTestId('swift-Picker').props.selection).toBe('sp');
    expect(queryByText('Escolha')).toBeNull();
  });

  test('Select keeps the empty entry when clearable and respects controlled value', async () => {
    const onChange = jest.fn();
    const { getByTestId, getByText } = await render(
      <Select
        clearable
        placeholder="Nenhum"
        value="a"
        options={[{ value: 'a', label: 'A' }]}
        onChange={onChange}
      />
    );

    expect(getByText('Nenhum')).toBeTruthy();
    await fireEvent(getByTestId('swift-Picker'), 'selectionChange', '');

    expect(onChange).toHaveBeenCalledWith('');
    expect(getByTestId('swift-Picker').props.selection).toBe('a');
  });

  test('Switch toggles uncontrolled state and flattens a text label', async () => {
    const onChange = jest.fn();
    const { getByTestId } = await render(
      <Switch label={<Text>Wi-Fi</Text>} defaultChecked onChange={onChange} disabled />
    );
    const toggle = getByTestId('swift-Toggle');

    expect(toggle.props.isOn).toBe(true);
    expect(toggle.props.modifiers).toEqual([{ $type: 'disabled', value: true }]);

    await fireEvent(toggle, 'isOnChange', false);

    expect(onChange).toHaveBeenCalledWith(false);
    expect(getByTestId('swift-Toggle').props.isOn).toBe(false);
  });

  test('ContextMenu maps items to native rows and fires onSelect', async () => {
    const onDelete = jest.fn();
    const { getByLabelText, getByTestId, getByText } = await render(
      <ContextMenu
        items={[
          { label: 'Copiar', disabled: true },
          { separator: true },
          { label: 'Apagar', danger: true, systemImage: 'trash', onSelect: onDelete },
        ]}>
        <Text>Mensagem</Text>
      </ContextMenu>
    );

    expect(getByText('Mensagem')).toBeTruthy();
    expect(getByTestId('swift-Trigger')).toBeTruthy();
    expect(getByTestId('swift-Divider')).toBeTruthy();
    expect(getByLabelText('Copiar').props.modifiers).toEqual([{ $type: 'disabled', value: true }]);
    expect(getByLabelText('Apagar').props.role).toBe('destructive');

    await fireEvent.press(getByLabelText('Apagar'));

    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  test('ContextMenu with trigger="click" uses the tap menu', async () => {
    const { getByTestId, queryByTestId } = await render(
      <ContextMenu trigger="click" items={[{ label: 'Abrir' }]}>
        <Text>⋯</Text>
      </ContextMenu>
    );

    expect(getByTestId('swift-Menu')).toBeTruthy();
    expect(queryByTestId('swift-ContextMenu')).toBeNull();
  });
});
