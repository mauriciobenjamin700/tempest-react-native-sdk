import { fireEvent, render } from '@testing-library/react-native';
import { type ComponentRef, createRef, useState } from 'react';
import { TextInput } from 'react-native';

import { toggleA11yProps } from '../PasswordInput/toggleA11y';
import { ErrorText } from '../ErrorText';
import { estimatePasswordStrength } from '../PasswordInput/strength';
import { PasswordInput } from '../PasswordInput';
import { PinInput } from '../PinInput';
import { Textarea } from '../Textarea';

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

  describe('ref forwarding', () => {
    afterEach(() => jest.restoreAllMocks());

    test.each([
      ['Textarea', Textarea],
      ['PasswordInput', PasswordInput],
    ] as const)('%s forwards ref to the inner TextInput', async (_, Field) => {
      const focus = jest
        .spyOn(TextInput.prototype, 'focus')
        .mockImplementation(() => undefined);
      const ref = createRef<ComponentRef<typeof TextInput>>();
      await render(<Field label="Campo" ref={ref} />);

      expect(ref.current).toBeInstanceOf(TextInput);
      ref.current?.focus();
      expect(focus.mock.contexts).toContain(ref.current);
    });
  });

  test.each([
    ['Textarea', Textarea],
    ['PasswordInput', PasswordInput],
  ] as const)('%s reads the helper text when error is empty', async (_, Field) => {
    const { getByLabelText } = await render(
      <Field label="Campo" helperText="Ajuda" error="" />
    );

    expect(getByLabelText('Campo').props.accessibilityHint).toBe('Ajuda');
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
      await fireEvent.press(getByRole('togglebutton', { name: 'Mostrar senha' }));
      expect(getByLabelText('Senha').props.secureTextEntry).toBe(false);
      await fireEvent.press(getByRole('togglebutton', { name: 'Esconder senha' }));
      expect(getByLabelText('Senha').props.secureTextEntry).toBe(true);
    });

    test('toggle exposes its pressed state as checked', async () => {
      const { getByRole } = await render(<PasswordInput label="Senha" />);

      const toggle = getByRole('togglebutton', { name: 'Mostrar senha' });
      expect(toggle.props.accessibilityState).toEqual({
        checked: false,
        disabled: false,
      });
      await fireEvent.press(toggle);
      expect(
        getByRole('togglebutton', { name: 'Esconder senha' }).props
          .accessibilityState
      ).toEqual({ checked: true, disabled: false });
    });

    test('toggle maps to role=button with aria-pressed on web', () => {
      expect(toggleA11yProps(true, false, 'web')).toEqual({
        role: 'button',
        'aria-pressed': true,
        'aria-disabled': false,
      });
      expect(toggleA11yProps(false, true, 'android')).toEqual({
        accessibilityRole: 'togglebutton',
        accessibilityState: { checked: false, disabled: true },
      });
    });

    test('accepts custom toggle labels', async () => {
      const { getByRole } = await render(
        <PasswordInput
          label="Password"
          toggleLabels={{ show: 'Show', hide: 'Hide' }}
        />
      );

      expect(getByRole('togglebutton', { name: 'Show' })).toBeTruthy();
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
        getByRole('togglebutton', { name: 'Mostrar senha' }).props.accessibilityState
      ).toEqual({
        checked: false,
        disabled: true,
      });
      expect(getByText('Fraca demais')).toBeTruthy();
      expect(queryByText('Dica')).toBeNull();
    });

    test('keeps keyboard corrections off, also while revealed', async () => {
      const { getByLabelText, getByRole } = await render(
        <PasswordInput label="Senha" />
      );
      const off = { autoCapitalize: 'none', autoCorrect: false, spellCheck: false };

      expect(getByLabelText('Senha').props).toMatchObject(off);
      await fireEvent.press(getByRole('togglebutton', { name: 'Mostrar senha' }));
      expect(getByLabelText('Senha').props).toMatchObject(off);
    });

    test('lets the consumer override the keyboard defaults', async () => {
      const { getByLabelText } = await render(
        <PasswordInput label="Senha" autoCapitalize="words" />
      );

      expect(getByLabelText('Senha').props.autoCapitalize).toBe('words');
    });

    test('keeps the consumer placeholder color and accessibility hint', async () => {
      const { getByLabelText } = await render(
        <PasswordInput
          label="Senha"
          placeholderTextColor="#123456"
          accessibilityHint="Dica própria"
          helperText="Ajuda"
        />
      );

      expect(getByLabelText('Senha').props).toMatchObject({
        placeholderTextColor: '#123456',
        accessibilityHint: 'Dica própria',
      });
    });
  });

  describe('PinInput', () => {
    test('renders N labelled cells inside a labelled group', async () => {
      const { getAllByLabelText, getByLabelText } = await render(
        <PinInput label="Código" length={4} />
      );

      expect(getAllByLabelText(/^Dígito \d$/)).toHaveLength(4);
      expect(getByLabelText('Código').props.role).toBe('group');
    });

    test('uncontrolled typing advances and fires onChange/onComplete', async () => {
      const onChange = jest.fn();
      const onComplete = jest.fn();
      const { getByLabelText } = await render(
        <PinInput length={3} onChange={onChange} onComplete={onComplete} />
      );

      await fireEvent.changeText(getByLabelText('Dígito 1'), '1');
      await fireEvent.changeText(getByLabelText('Dígito 2'), '2');
      await fireEvent.changeText(getByLabelText('Dígito 3'), '3');

      expect(onChange).toHaveBeenLastCalledWith('123');
      expect(onComplete).toHaveBeenCalledWith('123');
      expect(getByLabelText('Dígito 2').props.value).toBe('2');
    });

    test('rejects letters in numeric mode and accepts them in alphanumeric', async () => {
      const onChange = jest.fn();
      const { getByLabelText, rerender } = await render(
        <PinInput length={2} onChange={onChange} />
      );

      await fireEvent.changeText(getByLabelText('Dígito 1'), 'a');
      expect(onChange).not.toHaveBeenCalled();

      await rerender(
        <PinInput length={2} type="alphanumeric" onChange={onChange} />
      );
      await fireEvent.changeText(getByLabelText('Dígito 1'), 'a');
      expect(onChange).toHaveBeenCalledWith('a');
    });

    test('distributes pasted text across cells and completes', async () => {
      const onComplete = jest.fn();
      const { getByLabelText } = await render(
        <PinInput length={4} onComplete={onComplete} />
      );

      await fireEvent.changeText(getByLabelText('Dígito 1'), '12-34');

      expect(onComplete).toHaveBeenCalledWith('1234');
      expect(getByLabelText('Dígito 4').props.value).toBe('4');
    });

    test('overwriting a filled cell keeps only the new character', async () => {
      const onChange = jest.fn();
      const { getByLabelText } = await render(
        <PinInput length={3} defaultValue="12" onChange={onChange} />
      );

      await fireEvent.changeText(getByLabelText('Dígito 1'), '19');
      expect(onChange).toHaveBeenLastCalledWith('92');
    });

    test('backspace on an empty cell clears the previous one', async () => {
      const onChange = jest.fn();
      const { getByLabelText } = await render(
        <PinInput length={3} defaultValue="12" onChange={onChange} />
      );

      await fireEvent(getByLabelText('Dígito 3'), 'keyPress', {
        nativeEvent: { key: 'Backspace' },
      });
      expect(onChange).toHaveBeenLastCalledWith('1');
    });

    test('controlled value is the source of truth', async () => {
      function Controlled() {
        const [pin, setPin] = useState('');
        return <PinInput length={2} value={pin} onChange={setPin} />;
      }
      const { getByLabelText } = await render(<Controlled />);

      await fireEvent.changeText(getByLabelText('Dígito 1'), '7');
      expect(getByLabelText('Dígito 1').props.value).toBe('7');

      await fireEvent.changeText(getByLabelText('Dígito 2'), '8');
      expect(getByLabelText('Dígito 2').props.value).toBe('8');
    });

    test('masked, disabled and error states', async () => {
      const { getByLabelText, getByText, queryByText } = await render(
        <PinInput
          length={2}
          masked
          disabled
          helperText="Dica"
          error="Código inválido"
        />
      );

      const cell = getByLabelText('Dígito 1');
      expect(cell.props.secureTextEntry).toBe(true);
      expect(cell.props.editable).toBe(false);
      expect(cell.props.accessibilityState).toEqual({ disabled: true });
      expect(cell.props.accessibilityHint).toBe('Código inválido');
      expect(getByText('Código inválido')).toBeTruthy();
      expect(queryByText('Dica')).toBeNull();
    });

    test('keeps keyboard corrections off in every cell', async () => {
      const { getAllByLabelText } = await render(
        <PinInput length={3} type="alphanumeric" />
      );

      for (const cell of getAllByLabelText(/^Dígito \d$/)) {
        expect(cell.props).toMatchObject({ autoCorrect: false, spellCheck: false });
      }
    });

    test.each([undefined, ''])(
      'reads the helper text on the first cell only (error: %p)',
      async (error) => {
        const { getByLabelText } = await render(
          <PinInput length={2} helperText="Ajuda" error={error} />
        );

        expect(getByLabelText('Dígito 1').props.accessibilityHint).toBe('Ajuda');
        expect(getByLabelText('Dígito 2').props.accessibilityHint).toBeUndefined();
      }
    );

    test('reads the error on every cell instead of the helper text', async () => {
      const { getByLabelText } = await render(
        <PinInput length={2} helperText="Ajuda" error="Inválido" />
      );

      expect(getByLabelText('Dígito 1').props.accessibilityHint).toBe('Inválido');
      expect(getByLabelText('Dígito 2').props.accessibilityHint).toBe('Inválido');
    });
  });
});
