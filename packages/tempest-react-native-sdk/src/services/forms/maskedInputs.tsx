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

/** Keyboard props a masked input fixes for its format. */
type MaskedKeyboard = Pick<InputProps, 'inputMode' | 'autoCapitalize' | 'autoCorrect'>;

/**
 * Builds a masked `Input`. `inputMode` maps to the native numeric/phone
 * keyboards on Android, iOS and web.
 *
 * @param mask - Formatter applied to the typed text.
 * @param keyboard - Keyboard hints (`inputMode`, `autoCapitalize`, `autoCorrect`).
 * @param displayName - Component name.
 * @returns The component.
 */
function maskedInput(mask: (input: string) => string, keyboard: MaskedKeyboard, displayName: string) {
  function MaskedInput({ value, onChange, ...rest }: MaskedFieldProps) {
    return (
      <Input
        {...rest}
        {...keyboard}
        value={mask(value ?? '')}
        onChangeText={(text) => onChange?.(mask(text))}
      />
    );
  }
  MaskedInput.displayName = displayName;
  return MaskedInput;
}

/** CPF input (`000.000.000-00`). */
export const CPFInput = maskedInput(formatCPF, { inputMode: 'numeric' }, 'CPFInput');
/**
 * CNPJ input (`00.000.000/0000-00`), numeric or alphanumeric
 * (`12.ABC.345/01DE-35`). Opens the text keyboard with auto-capitalization,
 * because the alphanumeric CNPJ (IN RFB 2.229/2024) has letters in its first
 * 12 characters; letters are kept and upper-cased by `formatCNPJ`.
 */
export const CNPJInput = maskedInput(
  formatCNPJ,
  { inputMode: 'text', autoCapitalize: 'characters', autoCorrect: false },
  'CNPJInput'
);
/** Brazilian phone input. */
export const PhoneInput = maskedInput(formatPhone, { inputMode: 'tel' }, 'PhoneInput');
/** CEP input (`00000-000`). */
export const CEPInput = maskedInput(formatCEP, { inputMode: 'numeric' }, 'CEPInput');
