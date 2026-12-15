import { fireEvent, render } from '@testing-library/react-native';

import { ErrorText, Textarea } from '../index';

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
});
