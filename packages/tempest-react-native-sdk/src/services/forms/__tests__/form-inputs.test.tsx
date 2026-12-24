import { act, fireEvent, render, renderHook } from '@testing-library/react-native';
import { useState } from 'react';

import { Form, FormActions, FormRow, FormSection } from '../../../shared/components/ui/Form';

import { CPFInput, PhoneInput } from '../maskedInputs';
import { MoneyInput } from '../MoneyInput';
import { centsFromDigits } from '../moneyMask';
import { useViaCEP } from '../useViaCEP';

function Money({ onCents }: { onCents: (cents: number | null) => void }) {
  const [cents, setCents] = useState<number | null>(null);
  return (
    <MoneyInput
      nullable
      accessibilityLabel="valor"
      value={cents}
      onChange={(next) => {
        setCents(next);
        onCents(next);
      }}
    />
  );
}

describe('masked and money inputs', () => {
  test('CPFInput reports the masked value', async () => {
    const onChange = jest.fn();
    const screen = await render(<CPFInput accessibilityLabel="cpf" value="" onChange={onChange} />);
    fireEvent.changeText(screen.getByLabelText('cpf'), '12345678901');
    expect(onChange).toHaveBeenCalledWith('123.456.789-01');
  });

  test('PhoneInput uses the tel keyboard', async () => {
    const screen = await render(<PhoneInput accessibilityLabel="tel" value="" />);
    expect(screen.getByLabelText('tel').props.inputMode).toBe('tel');
  });

  test('MoneyInput enters digits as cents and pins the caret', async () => {
    const onCents = jest.fn();
    const screen = await render(<Money onCents={onCents} />);
    await act(async () => fireEvent.changeText(screen.getByLabelText('valor'), '1234'));
    expect(onCents).toHaveBeenLastCalledWith(1234);
    const input = screen.getByLabelText('valor');
    expect(input.props.value).toMatch(/12,34/);
    expect(input.props.selection).toEqual({ start: input.props.value.length, end: input.props.value.length });
    await act(async () => fireEvent.changeText(input, ''));
    expect(onCents).toHaveBeenLastCalledWith(null);
  });

  test('centsFromDigits honours the ceiling', () => {
    expect(centsFromDigits('R$ 0,00')).toBeNull();
    expect(centsFromDigits('99999', 10_000)).toBe(9999);
    expect(() => centsFromDigits('1', -1)).toThrow(RangeError);
  });
});

describe('Form layout', () => {
  test('renders a form region with sections, rows and actions', async () => {
    const screen = await render(
      <Form layout="grid" columns={3} testID="form">
        <FormSection title="Endereço" description="Entrega">
          <FormRow>
            <FormActions align="between" />
          </FormRow>
        </FormSection>
      </Form>
    );
    expect(screen.getByTestId('form').props.role).toBe('form');
    expect(screen.getByText('Endereço')).toBeTruthy();
    expect(screen.getByText('Entrega')).toBeTruthy();
  });
});

describe('useViaCEP', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('rejects an invalid CEP without fetching', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch');
    const { result } = await renderHook(() => useViaCEP());
    await act(async () => {
      await result.current.lookup('123');
    });
    expect(result.current.errorCode).toBe('invalid');
    expect(result.current.error).toBe('CEP inválido.');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test('an invalid CEP clears the previous address', async () => {
    const address = { cep: '01001-000', logradouro: 'Praça da Sé', complemento: '', bairro: 'Sé', localidade: 'São Paulo', uf: 'SP' };
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: true, json: async () => address } as Response);
    const { result } = await renderHook(() => useViaCEP());
    await act(async () => {
      await result.current.lookup('01001-000');
    });
    expect(result.current.data).toEqual(address);
    await act(async () => {
      await result.current.lookup('0100');
    });
    expect(result.current.errorCode).toBe('invalid');
    expect(result.current.data).toBeNull();
  });

  test('returns the address, and maps erro to not-found', async () => {
    const address = { cep: '01001-000', logradouro: 'Praça da Sé', complemento: '', bairro: 'Sé', localidade: 'São Paulo', uf: 'SP' };
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: true, json: async () => address } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ erro: true }) } as Response);
    const { result } = await renderHook(() => useViaCEP({ messages: { 'not-found': 'Nada' } }));
    await act(async () => {
      await result.current.lookup('01001-000');
    });
    expect(result.current.data).toEqual(address);
    await act(async () => {
      await result.current.lookup('99999999');
    });
    expect(result.current.error).toBe('Nada');
  });
});
