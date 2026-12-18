import { Input, type InputProps } from '../../shared/components/ui/Input';
import { formatCPF, formatPhone } from '../utils/format';

import { formatCEP, formatCNPJ } from './brValidators';

/**
 * Props of every masked input. `value`/`onChange` are optional so the input
 * works inside `FormField`, which injects both. `onChange` receives the masked
 * string (RN `onChangeText` semantics).
 */
export type MaskedFieldProps = Omit<InputProps, 'value' | 'onChange' | 'onChangeText'> & {
  value?: string;
  onChange?: (value: string) => void;
};

/**
 * Builds a masked `Input`. `inputMode` maps to the native numeric/phone
 * keyboards on Android, iOS and web.
 *
 * @param mask - Formatter applied to the typed text.
 * @param inputMode - Keyboard hint.
 * @param displayName - Component name.
 * @returns The component.
 */
function maskedInput(mask: (input: string) => string, inputMode: InputProps['inputMode'], displayName: string) {
  function MaskedInput({ value, onChange, ...rest }: MaskedFieldProps) {
    return (
      <Input
        {...rest}
        value={mask(value ?? '')}
        inputMode={inputMode}
        onChangeText={(text) => onChange?.(mask(text))}
      />
    );
  }
  MaskedInput.displayName = displayName;
  return MaskedInput;
}

/** CPF input (`000.000.000-00`). */
export const CPFInput = maskedInput(formatCPF, 'numeric', 'CPFInput');
/** CNPJ input (`00.000.000/0000-00`). */
export const CNPJInput = maskedInput(formatCNPJ, 'numeric', 'CNPJInput');
/** Brazilian phone input. */
export const PhoneInput = maskedInput(formatPhone, 'tel', 'PhoneInput');
/** CEP input (`00000-000`). */
export const CEPInput = maskedInput(formatCEP, 'numeric', 'CEPInput');
