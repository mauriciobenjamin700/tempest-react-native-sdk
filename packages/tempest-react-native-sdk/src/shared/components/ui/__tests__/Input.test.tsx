import { fireEvent, render, screen } from '@testing-library/react-native';

import { Input } from '../Input';

describe('Input accessibility', () => {
  it('is named by its label and hinted by the error, like Textarea', async () => {
    await render(<Input label="E-mail" error="E-mail inválido" helperText="Use o corporativo" />);
    const field = screen.getByLabelText('E-mail');
    expect(field.props.accessibilityHint).toBe('E-mail inválido');
  });

  it('falls back to the helper text as hint and lets explicit props win', async () => {
    await render(<Input label="E-mail" helperText="Use o corporativo" />);
    expect(screen.getByLabelText('E-mail').props.accessibilityHint).toBe('Use o corporativo');
    await render(<Input label="E-mail" accessibilityLabel="Seu e-mail" accessibilityHint="Dica" error="x" />);
    expect(screen.getByLabelText('Seu e-mail').props.accessibilityHint).toBe('Dica');
  });

  it('accepts disabled as an alias of editable={false}', async () => {
    const onChangeText = jest.fn();
    await render(<Input label="Nome" disabled onChangeText={onChangeText} />);
    const field = screen.getByLabelText('Nome');
    expect(field.props.editable).toBe(false);
    expect(field.props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('stays editable by default', async () => {
    await render(<Input label="Nome" />);
    const field = screen.getByLabelText('Nome');
    expect(field.props.editable).toBe(true);
    await fireEvent.changeText(field, 'Ana');
  });
});
