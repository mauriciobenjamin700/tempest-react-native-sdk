import { Text, type TextProps } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { type TempestLocale, useTempestLocale } from '../../../../services/i18n/useTempestText';

import { createStyles } from './styles.module';

/**
 * Props of {@link Money}. Same API as the web SDK (`cents`, `currency`,
 * `locale`).
 *
 * Platform divergence: the web `<span>` HTML attributes become React Native
 * `TextProps` (`style`, `testID`, `numberOfLines`, ...).
 */
export type MoneyProps = Omit<TextProps, 'children'> & {
  /** Amount in the smallest currency unit (e.g. cents). */
  cents: number;
  /** ISO 4217 currency code. Default `'BRL'`. */
  currency?: string;
  /** BCP 47 locale used for formatting. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};

const formatters = new Map<string, Intl.NumberFormat>();

/**
 * Formats an amount with a cached `Intl.NumberFormat`, one per locale and
 * currency, because building a formatter is far costlier than using one.
 * When `Intl` is missing or rejects the locale/currency (an old Hermes build
 * without ICU data), it falls back to `"<CODE> 12.34"` instead of throwing in
 * render.
 *
 * @param amount Amount in major units.
 * @param currency ISO 4217 code.
 * @param locale BCP 47 locale.
 * @returns The localized currency string.
 */
export function formatMoney(amount: number, currency: string, locale: string): string {
  const key = `${locale}|${currency}`;
  try {
    let formatter = formatters.get(key);
    if (!formatter) {
      formatter = new Intl.NumberFormat(locale, { style: 'currency', currency });
      formatters.set(key, formatter);
    }
    return formatter.format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

/**
 * Renders an amount given in cents as a localized currency string, e.g.
 * `<Money cents={1990} />` shows "R$ 19,90". The full string is also the
 * accessibility label, so screen readers read the formatted amount.
 */
export function Money({
  cents,
  currency = 'BRL',
  locale,
  style,
  ...rest
}: MoneyProps) {
  const styles = useStyles(createStyles);
  const formatted = formatMoney(cents / 100, currency, useTempestLocale(locale));

  return (
    <Text accessibilityLabel={formatted} style={[styles.money, style]} {...rest}>
      {formatted}
    </Text>
  );
}
