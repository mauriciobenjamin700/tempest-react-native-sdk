import { fireEvent, render } from '@testing-library/react-native';

import {
  ErrorText,
  estimatePasswordStrength,
  PasswordInput,
  Textarea,
} from '../index';

describe('Text input primitives', () => {
  describe('ErrorText', () => {
    test('renders an alert with the message', async () => {
      const { getByText } = await render(<ErrorText>Campo inválido</ErrorText>);

      const node = getByText('Campo inválido');
      expect(node.props.accessibilityRole).toBe('alert');
      expect(node.props.accessibilityLiveRegion).toBe('polite');
    });

    test.each([undefined, null, false, ''])(
      'renders nothing for empty children (%p)',
      async (empty) => {
        const { toJSON } = await render(<ErrorText>{empty}</ErrorText>);
        expect(toJSON()).toBeNull();
      }
    );
  });

  describe('Textarea', () => {
    test('renders label, required marker and helper text as a multiline field', async () => {
      const { getByText, getByLabelText } = await render(
        <Textarea label="Observações" required helperText="Opcional" rows={4} />
      );

      expect(getByText('Observações')).toBeTruthy();
      expect(getByText('*')).toBeTruthy();
      expect(getByText('Opcional')).toBeTruthy();
      const field = getByLabelText('Observações');
      expect(field.props.multiline).toBe(true);
      expect(field.props.numberOfLines).toBe(4);
    });

    test('shows error instead of helper and exposes it as hint', async () => {
      const { getByText, queryByText, getByLabelText } = await render(
        <Textarea label="Bio" helperText="Ajuda" error="Obrigatório" />
      );

      expect(getByText('Obrigatório').props.accessibilityRole).toBe('alert');
      expect(queryByText('Ajuda')).toBeNull();
      expect(getByLabelText('Bio').props.accessibilityHint).toBe('Obrigatório');
    });

    test('supports controlled and uncontrolled usage', async () => {
      const onChangeText = jest.fn();
      const { getByLabelText } = await render(
        <>
          <Textarea
            label="Livre"
            defaultValue="oi"
            onChangeText={onChangeText}
          />
          <Textarea label="Fixo" value="fixo" />
        </>
      );

      await fireEvent.changeText(getByLabelText('Livre'), 'olá mundo');
      expect(onChangeText).toHaveBeenCalledWith('olá mundo');
      expect(getByLabelText('Livre').props.defaultValue).toBe('oi');
      expect(getByLabelText('Fixo').props.value).toBe('fixo');
    });

    test('disabled maps to editable=false and accessibilityState.disabled', async () => {
      const { getByLabelText } = await render(
        <Textarea label="Nota" disabled />
      );

      const field = getByLabelText('Nota');
      expect(field.props.editable).toBe(false);
      expect(field.props.accessibilityState).toEqual({ disabled: true });
    });
  });

  describe('PasswordInput', () => {
    test('estimatePasswordStrength matches the web heuristic', () => {
      expect(estimatePasswordStrength('')).toBe(0);
      expect(estimatePasswordStrength('abcdefgh')).toBe(1);
      expect(estimatePasswordStrength('Abcdefgh1')).toBe(3);
      expect(estimatePasswordStrength('Abcdefgh1234!')).toBe(4);
    });

    test('hides the value by default and toggles visibility', async () => {
      const { getByLabelText, getByRole } = await render(
        <PasswordInput label="Senha" defaultValue="segredo" />
      );

      expect(getByLabelText('Senha').props.secureTextEntry).toBe(true);
      await fireEvent.press(getByRole('button', { name: 'Mostrar senha' }));
      expect(getByLabelText('Senha').props.secureTextEntry).toBe(false);
      await fireEvent.press(getByRole('button', { name: 'Esconder senha' }));
      expect(getByLabelText('Senha').props.secureTextEntry).toBe(true);
    });

    test('accepts custom toggle labels', async () => {
      const { getByRole } = await render(
        <PasswordInput
          label="Password"
          toggleLabels={{ show: 'Show', hide: 'Hide' }}
        />
      );

      expect(getByRole('button', { name: 'Show' })).toBeTruthy();
    });

    test('strength meter follows uncontrolled typing and honors overrides', async () => {
      const { getByLabelText, getByTestId, rerender } = await render(
        <PasswordInput label="Senha" showStrength />
      );

      expect(getByTestId('password-strength').props.accessibilityValue).toEqual(
        {
          min: 0,
          max: 4,
          now: 0,
          text: 'Muito fraca',
        }
      );
      await fireEvent.changeText(getByLabelText('Senha'), 'Abcdefgh1234!');
      expect(
        getByTestId('password-strength').props.accessibilityValue.now
      ).toBe(4);

      await rerender(
        <PasswordInput
          label="Senha"
          showStrength
          strength={2}
          strengthLabels={['a', 'b', 'c', 'd', 'e']}
        />
      );
      expect(getByTestId('password-strength').props.accessibilityLabel).toBe(
        'c'
      );
    });

    test('controlled value drives strength and onChangeText fires', async () => {
      const onChangeText = jest.fn();
      const { getByLabelText, getByTestId } = await render(
        <PasswordInput
          label="Senha"
          showStrength
          value="abcdefgh"
          onChangeText={onChangeText}
        />
      );

      expect(
        getByTestId('password-strength').props.accessibilityValue.now
      ).toBe(1);
      await fireEvent.changeText(getByLabelText('Senha'), 'x');
      expect(onChangeText).toHaveBeenCalledWith('x');
      expect(getByLabelText('Senha').props.value).toBe('abcdefgh');
    });

    test('disabled disables field and toggle; error replaces helper', async () => {
      const { getByLabelText, getByRole, getByText, queryByText } =
        await render(
          <PasswordInput
            label="Senha"
            disabled
            helperText="Dica"
            error="Fraca demais"
          />
        );

      expect(getByLabelText('Senha').props.editable).toBe(false);
      expect(
        getByRole('button', { name: 'Mostrar senha' }).props.accessibilityState
      ).toEqual({
        disabled: true,
      });
      expect(getByText('Fraca demais')).toBeTruthy();
      expect(queryByText('Dica')).toBeNull();
    });
  });
});
