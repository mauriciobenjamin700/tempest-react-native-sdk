import { fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Avatar } from '../Avatar';
import { Button } from '../Button';
import { Card } from '../Card';
import { EmptyState } from '../EmptyState';
import { Label } from '../Label';
import { ListTile } from '../ListTile';
import { ListSection } from '../ListSection';
import { SegmentedControl } from '../SegmentedControl';

describe('UI Primitives', () => {
  describe('Label', () => {
    test('renders children, required indicator, and hint text', async () => {
      const { getByText, queryByText } = await render(
        <Label required hint="Use seu e-mail corporativo">
          E-mail
        </Label>
      );

      expect(getByText('E-mail')).toBeTruthy();
      expect(getByText('*')).toBeTruthy();
      expect(getByText('Use seu e-mail corporativo')).toBeTruthy();
      expect(queryByText('Campo obrigatório')).toBeNull();
    });

    test('renders error text instead of hint when error is provided and supports disabled state', async () => {
      const { getByText, queryByText, getByTestId } = await render(
        <Label
          testID="field-label"
          disabled
          hint="Texto de ajuda"
          error="Campo obrigatório">
          Nome
        </Label>
      );

      expect(getByText('Nome')).toBeTruthy();
      expect(getByText('Campo obrigatório')).toBeTruthy();
      expect(queryByText('Texto de ajuda')).toBeNull();
      expect(getByTestId('field-label').props.accessibilityState).toEqual({
        disabled: true,
      });
    });
  });

  describe('SegmentedControl', () => {
    test('selects option, exposes accessibilityState.selected, and calls onChange with new value', async () => {
      const onChange = jest.fn();
      const options = [
        { value: 'light' as const, label: 'Claro' },
        { value: 'dark' as const, label: 'Escuro' },
        { value: 'system' as const, label: 'Sistema' },
      ];

      const { getByRole, getByText } = await render(
        <SegmentedControl options={options} value="light" onChange={onChange} />
      );

      expect(getByRole('tab', { name: 'Claro' }).props.accessibilityState.selected).toBe(true);
      expect(getByRole('tab', { name: 'Escuro' }).props.accessibilityState.selected).toBe(false);

      await fireEvent.press(getByText('Escuro'));

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith('dark');
    });

    test('does not call onChange when disabled', async () => {
      const onChange = jest.fn();
      const { getByText } = await render(
        <SegmentedControl
          disabled
          options={[
            { value: 'a', label: 'A' },
            { value: 'b', label: 'B' },
          ]}
          value="a"
          onChange={onChange}
        />
      );

      await fireEvent.press(getByText('B'));
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('Avatar', () => {
    test('renders up to 2 initials when uri is absent', async () => {
      const { getByText, rerender } = await render(<Avatar name="Hermeson Silva" />);
      expect(getByText('HS')).toBeTruthy();

      await rerender(<Avatar name="Tempest" />);
      expect(getByText('T')).toBeTruthy();

      await rerender(<Avatar />);
      expect(getByText('?')).toBeTruthy();
    });

    test('renders Image when uri is provided', async () => {
      const { getByTestId, queryByText } = await render(
        <Avatar name="Hermeson Silva" uri="https://example.com/avatar.png" size="lg" />
      );

      const image = getByTestId('avatar-image');
      expect(image.props.source).toEqual({ uri: 'https://example.com/avatar.png' });
      expect(queryByText('HS')).toBeNull();
    });
  });

  describe('ListTile', () => {
    test('renders leftSlot, title, subtitle, value, chevron and triggers onPress only when enabled', async () => {
      const onPress = jest.fn();
      const { getByText, rerender } = await render(
        <ListTile
          title="Tema"
          subtitle="Aparência do aplicativo"
          value="Sistema"
          leftSlot={<Text>ICO</Text>}
          showChevron
          onPress={onPress}
        />
      );

      expect(getByText('ICO')).toBeTruthy();
      expect(getByText('Tema')).toBeTruthy();
      expect(getByText('Aparência do aplicativo')).toBeTruthy();
      expect(getByText('Sistema')).toBeTruthy();
      expect(getByText('›')).toBeTruthy();

      await fireEvent.press(getByText('Tema'));
      expect(onPress).toHaveBeenCalledTimes(1);

      await rerender(
        <ListTile
          title="Tema"
          value="Sistema"
          leftSlot={<Text>ICO</Text>}
          disabled
          onPress={onPress}
        />
      );

      await fireEvent.press(getByText('Tema'));
      expect(onPress).toHaveBeenCalledTimes(1);
    });
  });

  describe('ListSection', () => {
    test('renders title, children, and footer', async () => {
      const { getByText } = await render(
        <ListSection title="Preferências" footer="Salvo localmente no dispositivo">
          <ListTile title="Notificações" value="Ativo" />
        </ListSection>
      );

      expect(getByText('Preferências')).toBeTruthy();
      expect(getByText('Notificações')).toBeTruthy();
      expect(getByText('Salvo localmente no dispositivo')).toBeTruthy();
    });
  });

  describe('EmptyState', () => {
    test('renders action button only when actionLabel and onAction are provided', async () => {
      const onAction = jest.fn();
      const { getByText, queryByRole, rerender } = await render(
        <EmptyState
          icon={<Text>EMPTY</Text>}
          title="Nada por aqui"
          description="Adicione um item para começar."
          actionLabel="Criar item"
        />
      );

      expect(getByText('EMPTY')).toBeTruthy();
      expect(getByText('Nada por aqui')).toBeTruthy();
      expect(getByText('Adicione um item para começar.')).toBeTruthy();
      expect(queryByRole('button')).toBeNull();

      await rerender(
        <EmptyState
          title="Nada por aqui"
          description="Adicione um item para começar."
          actionLabel="Criar item"
          onAction={onAction}
        />
      );

      await fireEvent.press(getByText('Criar item'));
      expect(onAction).toHaveBeenCalledTimes(1);
    });
  });

  describe('Card', () => {
    test('renders children across variants and padding options', async () => {
      const { getByText } = await render(
        <Card variant="outlined" padding="lg">
          <Text>Card Content</Text>
        </Card>
      );

      expect(getByText('Card Content')).toBeTruthy();
    });
  });

  describe('Button', () => {
    test('triggers onPress when enabled and ignores presses when disabled', async () => {
      const onPress = jest.fn();
      const { getByRole, rerender } = await render(
        <Button label="Continuar" onPress={onPress} />
      );

      await fireEvent.press(getByRole('button'));
      expect(onPress).toHaveBeenCalledTimes(1);

      await rerender(<Button label="Continuar" disabled onPress={onPress} />);
      await fireEvent.press(getByRole('button'));
      expect(onPress).toHaveBeenCalledTimes(1);
    });
  });
});
