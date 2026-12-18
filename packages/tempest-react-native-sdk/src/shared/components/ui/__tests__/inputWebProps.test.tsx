import { render } from '@testing-library/react-native';
import { type ComponentRef, createRef } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Input } from '../Input';
import { Label } from '../Label';

describe('Input web SDK prop names', () => {
  test('forwards ref to the inner TextInput', async () => {
    const ref = createRef<ComponentRef<typeof TextInput>>();
    const { getByPlaceholderText } = await render(
      <Input ref={ref} placeholder="E-mail" />
    );

    expect(ref.current).not.toBeNull();
    expect(getByPlaceholderText('E-mail')).toBeTruthy();
  });

  test('renders helperText below the field', async () => {
    const { getByText } = await render(
      <Input label="E-mail" helperText="Use seu e-mail corporativo" />
    );

    expect(getByText('Use seu e-mail corporativo')).toBeTruthy();
  });

  test('helperText wins over the deprecated hint alias', async () => {
    const { getByText, queryByText } = await render(
      <Input helperText="Novo" hint="Antigo" />
    );

    expect(getByText('Novo')).toBeTruthy();
    expect(queryByText('Antigo')).toBeNull();
  });

  test('keeps the deprecated hint alias working', async () => {
    const { getByText } = await render(<Input hint="Ajuda" />);

    expect(getByText('Ajuda')).toBeTruthy();
  });

  test('renders leftIcon and rightIcon around the field', async () => {
    const { getByTestId } = await render(
      <Input
        leftIcon={<View testID="left-icon" />}
        rightIcon={<View testID="right-icon" />}
      />
    );

    expect(getByTestId('left-icon')).toBeTruthy();
    expect(getByTestId('right-icon')).toBeTruthy();
  });

  test('keeps the deprecated leftSlot/rightSlot aliases working', async () => {
    const { getByTestId } = await render(
      <Input
        leftSlot={<Text testID="left-slot">L</Text>}
        rightSlot={<Text testID="right-slot">R</Text>}
      />
    );

    expect(getByTestId('left-slot')).toBeTruthy();
    expect(getByTestId('right-slot')).toBeTruthy();
  });

  test('leftIcon wins over the deprecated leftSlot alias', async () => {
    const { getByTestId, queryByTestId } = await render(
      <Input
        leftIcon={<View testID="icon" />}
        leftSlot={<View testID="slot" />}
      />
    );

    expect(getByTestId('icon')).toBeTruthy();
    expect(queryByTestId('slot')).toBeNull();
  });

  test('size drives the field font size (sm < md < lg)', async () => {
    const fontSizeOf = async (size: 'sm' | 'md' | 'lg') => {
      const { getByPlaceholderText } = await render(
        <Input size={size} placeholder={`campo-${size}`} />
      );
      const style = StyleSheet.flatten(
        getByPlaceholderText(`campo-${size}`).props.style
      );
      return style.fontSize as number;
    };

    const sm = await fontSizeOf('sm');
    const md = await fontSizeOf('md');
    const lg = await fontSizeOf('lg');

    expect(sm).toBeLessThan(md);
    expect(md).toBeLessThan(lg);
  });

  test('defaults to the md size', async () => {
    const { getByPlaceholderText } = await render(
      <>
        <Input placeholder="padrao" />
        <Input size="md" placeholder="medio" />
      </>
    );

    expect(
      StyleSheet.flatten(getByPlaceholderText('padrao').props.style).fontSize
    ).toBe(
      StyleSheet.flatten(getByPlaceholderText('medio').props.style).fontSize
    );
  });
});

describe('Label web SDK prop names', () => {
  test('forwards ref to the outer View', async () => {
    const ref = createRef<ComponentRef<typeof View>>();
    await render(<Label ref={ref}>Nome</Label>);

    expect(ref.current).not.toBeNull();
  });

  test('renders helperText and lets it win over the deprecated hint', async () => {
    const { getByText, queryByText } = await render(
      <Label helperText="Novo" hint="Antigo">
        Nome
      </Label>
    );

    expect(getByText('Novo')).toBeTruthy();
    expect(queryByText('Antigo')).toBeNull();
  });
});
