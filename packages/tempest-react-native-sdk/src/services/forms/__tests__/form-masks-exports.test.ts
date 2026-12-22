import * as forms from '../../../sdk/forms';
import * as utils from '../../../sdk/utils';

describe('mask helpers', () => {
  test('/forms exports formatCPF and formatPhone, the same functions as /utils', () => {
    expect(forms.formatCPF).toBe(utils.formatCPF);
    expect(forms.formatPhone).toBe(utils.formatPhone);
    expect(forms.formatCPF('12345678901')).toBe('123.456.789-01');
    expect(forms.formatPhone('11912345678')).toBe('(11) 91234-5678');
  });

  test('/utils formatCpf is an alias of formatCPF', () => {
    expect(utils.formatCpf).toBe(utils.formatCPF);
  });
});
