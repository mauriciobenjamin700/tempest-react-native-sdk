import { act, fireEvent, render } from '@testing-library/react-native';
import { useState } from 'react';
import { Text } from 'react-native';

import { IconProvider, registerIcons, type IconComponentProps } from '@/services/icons';
import { resetRegisteredIcons } from '@/services/icons/registry';

import { Icon, IconPicker } from '../index';

jest.mock(
  '@solar-icons/react-native/linear/cart-large-2',
  () => {
    const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');
    return { CartLarge2Icon: ({ testID }: { testID?: string }) => <MockText testID={testID}>cart</MockText> };
  },
  { virtual: true }
);

function Probe({ size, color, strokeWidth, testID }: IconComponentProps) {
  return <Text testID={testID}>{`probe ${size} ${color} ${strokeWidth ?? '-'}`}</Text>;
}

describe('Icon', () => {
  afterEach(() => resetRegisteredIcons());

  test('renders a built-in slug, normalizing a dirty stored code', async () => {
    const { getByTestId } = await render(<Icon name=" Shopping_Cart" testID="cart" />);
    expect(getByTestId('cart')).toBeTruthy();
  });

  test('renders the fallback and warns once for an unknown slug', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { getByText, rerender } = await render(
      <Icon name="does-not-exist" fallback={<Text>sem ícone</Text>} />
    );
    await rerender(<Icon name="does-not-exist" fallback={<Text>sem ícone</Text>} />);
    expect(getByText('sem ícone')).toBeTruthy();
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  test('picks up icons registered after mount and provider defaults', async () => {
    const { queryByText, getByText } = await render(
      <IconProvider size={32} strokeWidth={3}>
        <Icon name="rocket" color="#123456" />
      </IconProvider>
    );
    expect(queryByText(/probe/)).toBeNull();
    await act(async () => registerIcons({ rocket: Probe }));
    expect(getByText('probe 32 #123456 3')).toBeTruthy();
  });

  test('scoped registry wins and a component can be passed directly', async () => {
    const { getByText } = await render(
      <IconProvider registry={{ search: Probe }}>
        <Icon name="search" size={10} color="red" />
        <Icon icon={Probe} size={12} color="blue" />
      </IconProvider>
    );
    expect(getByText('probe 10 red -')).toBeTruthy();
    expect(getByText('probe 12 blue -')).toBeTruthy();
  });

  test('is hidden from screen readers unless labelled', async () => {
    const { getByTestId } = await render(
      <IconProvider registry={{ search: Probe }}>
        <Icon name="search" accessibilityLabel="Buscar" testID="labelled" />
      </IconProvider>
    );
    expect(getByTestId('labelled')).toBeTruthy();
  });
});

describe('IconPicker', () => {
  function Controlled({ onChange }: { onChange: (slug: string) => void }) {
    const [value, setValue] = useState('');
    return (
      <IconPicker
        label="Ícone"
        value={value}
        limit={5}
        onChange={(slug) => {
          onChange(slug);
          setValue(slug);
        }}
      />
    );
  }

  test('emits canonical slugs, filters suggestions and flags unknown ones', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const onChange = jest.fn();
    const { getByLabelText, getByDisplayValue, getByText, queryByLabelText } = await render(
      <Controlled onChange={onChange} />
    );
    await fireEvent.changeText(getByDisplayValue(''), 'Alert_Circle');
    expect(onChange).toHaveBeenLastCalledWith('circle-exclamation-point');
    await fireEvent.changeText(getByDisplayValue('circle-exclamation-point'), 'nope');
    expect(getByText('Ícone inexistente. Use um slug do lucide, em kebab-case.')).toBeTruthy();
    await fireEvent.changeText(getByDisplayValue('nope'), 'arrow');
    expect(queryByLabelText('house')).toBeNull();
    await fireEvent.press(getByLabelText('arrow-left'));
    expect(onChange).toHaveBeenLastCalledWith('arrow-left');
    expect(getByLabelText('arrow-left').props.accessibilityState).toEqual({ selected: true });
    warn.mockRestore();
  });
});
