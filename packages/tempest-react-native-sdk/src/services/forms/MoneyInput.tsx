import { Input, type InputProps } from '../../shared/components/ui/Input';

import { useMoneyMask } from './moneyMask';

/** Kept for API parity; the native input has no hidden `name` field to format. */
export type MoneyNameFormat = 'cents' | 'decimal';

type MoneyInputOwnProps = Omit<
  InputProps,
  'value' | 'onChange' | 'onChangeText' | 'inputMode' | 'keyboardType' | 'selection'
> & {
  currency?: string;
  locale?: string;
  maxCents?: number;
  name?: string;
  nameFormat?: MoneyNameFormat;
};

/**
 * Props of `MoneyInput`. Without `nullable` an emptied field reports `0`;
 * with `nullable` it reports `null`.
 */
export type MoneyInputProps = MoneyInputOwnProps &
  (
    | { nullable?: false; value?: number; onChange?: (cents: number) => void }
    | { nullable: true; value?: number | null; onChange?: (cents: number | null) => void }
  );

/**
 * Money field in integer cents, built on `useMoneyMask` inside the SDK
 * `Input`. Divergence: `name`/`nameFormat` render a hidden `<input>` on the
 * web SDK for `FormData`; React Native has no form submission, so they are
 * accepted and ignored.
 */
export function MoneyInput({
  value,
  onChange,
  nullable,
  currency = 'BRL',
  locale = 'pt-BR',
  maxCents,
  name: _name,
  nameFormat: _nameFormat,
  ...rest
}: MoneyInputProps) {
  const cents = nullable ? (value ?? null) : value || 0;
  const report = onChange as ((next: number | null) => void) | undefined;
  const mask = useMoneyMask({
    value: cents,
    onChange: (next) => report?.(nullable ? next : (next ?? 0)),
    maxCents,
    currency,
    locale,
  });
  return <Input {...rest} {...mask} />;
}
