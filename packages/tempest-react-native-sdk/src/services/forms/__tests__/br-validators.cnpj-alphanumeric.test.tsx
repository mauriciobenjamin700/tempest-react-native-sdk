import { fireEvent, render } from '@testing-library/react-native';

import { formatCNPJ, unmask, validateCNPJ } from '../brValidators';
import { CNPJInput } from '../maskedInputs';

const CNPJ_WEIGHTS = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

/**
 * Independent implementation of the IN RFB 2.229/2024 check digit, used to
 * build test vectors: each character is worth its ASCII code minus 48.
 *
 * @param base - The first 12 (or 13) characters.
 * @returns The next check digit.
 */
function checkDigit(base: string): number {
  const weights = CNPJ_WEIGHTS.slice(CNPJ_WEIGHTS.length - base.length);
  const sum = base.split('').reduce((total, char, index) => total + (char.charCodeAt(0) - 48) * weights[index], 0);
  const rest = sum % 11;
  return rest < 2 ? 0 : 11 - rest;
}

/**
 * Completes a 12-character base with both check digits.
 *
 * @param base - The 12-character root and branch.
 * @returns The full 14-character CNPJ.
 */
function withCheckDigits(base: string): string {
  const first = checkDigit(base);
  return `${base}${first}${checkDigit(`${base}${first}`)}`;
}

describe('alphanumeric CNPJ (IN RFB 2.229/2024)', () => {
  test('accepts the official Receita Federal example', () => {
    expect(validateCNPJ('12ABC34501DE35')).toBe(true);
    expect(validateCNPJ('12.ABC.345/01DE-35')).toBe(true);
  });

  test('accepts computed vectors, case-insensitively', () => {
    for (const base of ['ABCDEFGHIJKL', 'A1B2C3D4E5F6', 'Z9Y8X7W6V5U4']) {
      const cnpj = withCheckDigits(base);
      expect(validateCNPJ(cnpj)).toBe(true);
      expect(validateCNPJ(cnpj.toLowerCase())).toBe(true);
    }
  });

  test('rejects wrong check digits, letters in the check digits and all-equal characters', () => {
    expect(validateCNPJ('12ABC34501DE36')).toBe(false);
    expect(validateCNPJ('12ABC34501DEA5')).toBe(false);
    expect(validateCNPJ('AAAAAAAAAAAAAA')).toBe(false);
  });

  test('numeric CNPJs keep validating as before', () => {
    expect(validateCNPJ('11.222.333/0001-81')).toBe(true);
    expect(validateCNPJ('11222333000181')).toBe(true);
    expect(validateCNPJ('11.222.333/0001-82')).toBe(false);
  });

  test('formatCNPJ and unmask keep letters, upper-cased', () => {
    expect(formatCNPJ('12abc34501de35')).toBe('12.ABC.345/01DE-35');
    expect(formatCNPJ('12ABC3')).toBe('12.ABC.3');
    expect(formatCNPJ('11222333000181')).toBe('11.222.333/0001-81');
    expect(unmask('12.ABC.345/01DE-35')).toBe('12ABC34501DE35');
    expect(unmask('123.456.789-00')).toBe('12345678900');
  });

  test('CNPJInput keeps letters and opens a text keyboard', async () => {
    const onChange = jest.fn();
    const screen = await render(<CNPJInput accessibilityLabel="cnpj" value="" onChange={onChange} />);
    fireEvent.changeText(screen.getByLabelText('cnpj'), '12abc34501de35');
    expect(onChange).toHaveBeenCalledWith('12.ABC.345/01DE-35');
    expect(screen.getByLabelText('cnpj').props.autoCapitalize).toBe('characters');
  });
});
