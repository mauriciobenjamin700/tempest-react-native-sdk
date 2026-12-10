import {
  formatCpf as formatCpfFromBarrel,
  formatPhoneBR as formatPhoneBRFromBarrel,
  onlyDigits as onlyDigitsFromBarrel,
} from '@/shared/utils';
import { formatCpf, formatPhoneBR, onlyDigits } from '@/shared/utils/masks';

describe('onlyDigits', () => {
  it('strips non-digit characters while preserving numeric order and leading zeros', () => {
    expect(onlyDigits('012.345.678-90')).toBe('01234567890');
    expect(onlyDigits('(11) 98765-4321')).toBe('11987654321');
    expect(onlyDigits('abc123def456!@#')).toBe('123456');
  });

  it('returns empty string for empty or non-digit-only inputs', () => {
    expect(onlyDigits('')).toBe('');
    expect(onlyDigits('abc-./() ')).toBe('');
  });
});

describe('formatCpf', () => {
  it('formats partial and complete 11-digit strings and ignores extra chars', () => {
    expect(formatCpf('')).toBe('');
    expect(formatCpf('abc')).toBe('');
    expect(formatCpf('1')).toBe('1');
    expect(formatCpf('123')).toBe('123');
    expect(formatCpf('1234')).toBe('123.4');
    expect(formatCpf('123456')).toBe('123.456');
    expect(formatCpf('1234567')).toBe('123.456.7');
    expect(formatCpf('123456789')).toBe('123.456.789');
    expect(formatCpf('1234567890')).toBe('123.456.789-0');
    expect(formatCpf('12345678901')).toBe('123.456.789-01');
    expect(formatCpf('12345678901999')).toBe('123.456.789-01');
    expect(formatCpf('abc123.456.789-01xyz99')).toBe('123.456.789-01');
  });

  it('is idempotent for an already formatted CPF', () => {
    expect(formatCpf('001.234.567-89')).toBe('001.234.567-89');
  });
});

describe('formatPhoneBR', () => {
  it('formats partial inputs cleanly without trailing punctuation traps', () => {
    expect(formatPhoneBR('')).toBe('');
    expect(formatPhoneBR('abc')).toBe('');
    expect(formatPhoneBR('1')).toBe('1');
    expect(formatPhoneBR('11')).toBe('11');
    expect(formatPhoneBR('113')).toBe('(11) 3');
    expect(formatPhoneBR('113344')).toBe('(11) 3344');
    expect(formatPhoneBR('1133445')).toBe('(11) 3344-5');
  });

  it('formats 10-digit landline and 11-digit mobile numbers and caps at 11 digits', () => {
    expect(formatPhoneBR('1133445566')).toBe('(11) 3344-5566');
    expect(formatPhoneBR('11987654321')).toBe('(11) 98765-4321');
    expect(formatPhoneBR('11987654321999')).toBe('(11) 98765-4321');
    expect(formatPhoneBR('(11) 98765-4321 ext 99')).toBe('(11) 98765-4321');
  });

  it('is idempotent for already formatted landline and mobile numbers', () => {
    expect(formatPhoneBR('(11) 3344-5566')).toBe('(11) 3344-5566');
    expect(formatPhoneBR('(11) 98765-4321')).toBe('(11) 98765-4321');
  });
});

describe('shared/utils barrel exports', () => {
  it('re-exports mask helpers from @/shared/utils', () => {
    expect(onlyDigitsFromBarrel).toBe(onlyDigits);
    expect(formatCpfFromBarrel).toBe(formatCpf);
    expect(formatPhoneBRFromBarrel).toBe(formatPhoneBR);
  });
});
