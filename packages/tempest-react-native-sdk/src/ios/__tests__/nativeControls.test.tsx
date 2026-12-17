import { fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ThemeModeContext } from '../../shared/hooks/useTheme';
import { themes } from '../../styles/theme';

import { ContextMenu } from '../ContextMenu';
import { DatePicker } from '../DatePicker';
import { Select } from '../Select';
import { Switch } from '../Switch';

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

  test('DatePicker gives SwiftUI a stable selection while the value is empty', async () => {
    const onChange = jest.fn();
    const element = <DatePicker value="" onChange={onChange} min="2999-01-01" />;
    const { getByTestId, rerender } = await render(element);
    const first = getByTestId('swift-DatePicker').props.selection;

    await rerender(<DatePicker value="" onChange={onChange} min="2999-01-01" helperText="x" />);

    expect(first).toEqual(new Date(2999, 0, 1));
    expect(getByTestId('swift-DatePicker').props.selection).toEqual(first);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('DatePicker never sends SwiftUI a reversed range', async () => {
    const { getByTestId } = await render(
      <DatePicker value="2026-05-09" min="2026-12-31" max="2026-01-01" onChange={jest.fn()} />
    );

    expect(getByTestId('swift-DatePicker').props.range).toEqual({});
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

  test.each([
    ['DatePicker', <DatePicker key="d" value="" onChange={jest.fn()} />],
    ['Select', <Select key="s" options={[]} />],
    ['Switch', <Switch key="w" />],
    ['ContextMenu', <ContextMenu key="c" items={[]}><Text>x</Text></ContextMenu>],
  ])('%s follows the app theme, not the system one', async (_name, element) => {
    const value = {
      mode: 'dark' as const,
      preference: 'dark' as const,
      theme: themes.dark,
      setMode: jest.fn(),
      setPreference: jest.fn(),
      toggleMode: jest.fn(),
      toggleTheme: jest.fn(),
    };
    const { getByTestId } = await render(
      <ThemeModeContext.Provider value={value}>{element}</ThemeModeContext.Provider>
    );

    expect(getByTestId('swift-Host').props.colorScheme).toBe('dark');
  });

  test('Select ignores a disabled option and keeps the current value', async () => {
    const onChange = jest.fn();
    const { getByTestId } = await render(
      <Select
        defaultValue={1}
        options={[
          { value: 1, label: 'Um' },
          { value: 2, label: 'Dois', disabled: true },
        ]}
        onChange={onChange}
      />
    );

    await fireEvent(getByTestId('swift-Picker'), 'selectionChange', 2);

    expect(onChange).not.toHaveBeenCalled();
    expect(getByTestId('swift-Picker').props.selection).toBe(1);
  });

  test('Switch accepts an accessibility label when it has no visible one', async () => {
    const { getByTestId } = await render(<Switch accessibilityLabel="Modo avião" />);

    expect(getByTestId('swift-Toggle').props.modifiers).toContainEqual({
      $type: 'accessibilityLabel',
      value: 'Modo avião',
    });
  });
});
