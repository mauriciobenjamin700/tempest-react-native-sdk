export type RelativeTimeLocale = 'pt' | 'en';

type Unit = 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

const STEPS: readonly [limit: number, size: number, unit: Unit][] = [
  [MINUTE, SECOND, 'second'],
  [HOUR, MINUTE, 'minute'],
  [DAY, HOUR, 'hour'],
  [WEEK, DAY, 'day'],
  [MONTH, WEEK, 'week'],
  [YEAR, MONTH, 'month'],
  [Infinity, YEAR, 'year'],
];

const FALLBACK_UNITS: Record<RelativeTimeLocale, Record<Unit, [string, string]>> = {
  pt: {
    second: ['segundo', 'segundos'],
    minute: ['minuto', 'minutos'],
    hour: ['hora', 'horas'],
    day: ['dia', 'dias'],
    week: ['semana', 'semanas'],
    month: ['mês', 'meses'],
    year: ['ano', 'anos'],
  },
  en: {
    second: ['second', 'seconds'],
    minute: ['minute', 'minutes'],
    hour: ['hour', 'hours'],
    day: ['day', 'days'],
    week: ['week', 'weeks'],
    month: ['month', 'months'],
    year: ['year', 'years'],
  },
};

const JUST_NOW: Record<RelativeTimeLocale, string> = { pt: 'agora', en: 'now' };

const formatters = new Map<RelativeTimeLocale, Intl.RelativeTimeFormat | null>();

/**
 * Returns a cached `Intl.RelativeTimeFormat`, or `null` when the runtime has
 * none (Hermes builds without the Intl API) or rejects the locale.
 *
 * @param locale Output language.
 * @returns The formatter or `null`.
 */
function getFormatter(locale: RelativeTimeLocale): Intl.RelativeTimeFormat | null {
  if (formatters.has(locale)) return formatters.get(locale) ?? null;
  let formatter: Intl.RelativeTimeFormat | null = null;
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.RelativeTimeFormat === 'function') {
      formatter = new Intl.RelativeTimeFormat(locale === 'pt' ? 'pt-BR' : 'en', {
        numeric: 'auto',
      });
    }
  } catch {
    formatter = null;
  }
  formatters.set(locale, formatter);
  return formatter;
}

function fallback(value: number, unit: Unit, locale: RelativeTimeLocale): string {
  const n = Math.abs(value);
  const word = FALLBACK_UNITS[locale][unit][n === 1 ? 0 : 1];
  if (locale === 'pt') return value < 0 ? `há ${n} ${word}` : `em ${n} ${word}`;
  return value < 0 ? `${n} ${word} ago` : `in ${n} ${word}`;
}

/**
 * Formats `target` relative to `now` ("há 5 minutos", "in 2 days"), with the
 * same unit thresholds as the web SDK `relativeTime` util. Uses
 * `Intl.RelativeTimeFormat` when available and a built-in PT/EN table
 * otherwise, so it never throws on Hermes without Intl.
 *
 * @param target Instant to describe, in ms.
 * @param now Reference instant in ms; `undefined` means `Date.now()`.
 * @param locale Output language.
 * @returns The relative-time label, or `''` when `target` is not a valid date.
 */
export function formatRelativeTime(
  target: number,
  now: number | undefined,
  locale: RelativeTimeLocale
): string {
  if (!Number.isFinite(target)) return '';
  const diff = target - (now ?? Date.now());
  const abs = Math.abs(diff);
  const formatter = getFormatter(locale);
  if (abs < 30 * SECOND) return formatter ? formatter.format(0, 'second') : JUST_NOW[locale];
  const [, size, unit] = STEPS.find(([limit]) => abs < limit) ?? STEPS[STEPS.length - 1];
  const value = Math.sign(diff) * Math.round(abs / size);
  return formatter ? formatter.format(value, unit) : fallback(value, unit, locale);
}
