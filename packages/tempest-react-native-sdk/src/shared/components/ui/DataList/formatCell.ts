import type { ReactNode } from 'react';

import { formatDurationMs } from '../../../../services/perf/format';
import { ABSENT_TEXT } from '../../../../services/utils/absent';
import { formatPercent } from '../../../../services/utils/format';
import { numberFormat } from '../../../../services/utils/intl-cache';
import { formatCompactNumber } from '../../../../services/utils/numbers';

/** Built-in numeric formats supported by {@link formatCell}. */
export type DataListNumericFormat = 'duration-ms' | 'percent' | 'compact' | 'number';

/**
 * How {@link formatCell} turns a raw value into rendered content: one of the
 * built-in numeric formats or a custom formatter function.
 */
export type DataListCellFormat<TValue = unknown> =
  | DataListNumericFormat
  | ((value: TValue) => ReactNode);

function toNumber(value: unknown): number | null | undefined {
  if (value === null || value === undefined) return value;
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return Number.NaN;
}

/**
 * Format a single field value for display inside a `DataList` item using the
 * same declarative formats as the web SDK's `DataTable` column `format`.
 *
 * Numeric strings (for example `"4321"`) are coerced; absent or non-numeric
 * values render as `"—"`.
 *
 * @param value - Raw field value.
 * @param format - Built-in numeric format or custom formatter function.
 * @param locale - BCP 47 locale for number formatting. Defaults to `'pt-BR'`.
 * @returns The formatted display value.
 */
export function formatCell<TValue = unknown>(
  value: TValue,
  format: DataListCellFormat<TValue>,
  locale = 'pt-BR',
): ReactNode {
  if (typeof format === 'function') return format(value);
  const amount = toNumber(value);
  switch (format) {
    case 'duration-ms':
      return formatDurationMs(amount, { locale });
    case 'percent':
      return formatPercent(amount, { locale });
    case 'compact':
      return formatCompactNumber(amount, locale);
    case 'number':
      return amount === null || amount === undefined || !Number.isFinite(amount)
        ? ABSENT_TEXT
        : numberFormat(locale).format(amount);
  }
}
