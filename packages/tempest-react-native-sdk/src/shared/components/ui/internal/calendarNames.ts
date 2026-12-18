import { DEFAULT_LOCALE, isEnglishLocale } from './messages';

/** The names a month grid prints, in one locale. Same shape as the web SDK. */
export type CalendarNames = {
  /** Short weekday names, Sunday first (`"dom."`, `"Sun"`). */
  weekdays: string[];
  /** Month heading, `"dezembro de 2026"` / `"December 2026"`. */
  monthTitle: (date: Date) => string;
  /** Accessible name of a day, `"6 de dezembro de 2026"` / `"December 6, 2026"`. */
  dayLabel: (date: Date) => string;
  /** Previous-month button label. */
  previous: string;
  /** Next-month button label. */
  next: string;
};

/** 5 January 2025 was a Sunday, so day `i` of that week is weekday `i`. */
const A_SUNDAY = 5;

const FALLBACK = {
  'pt-BR': {
    weekdays: ['dom.', 'seg.', 'ter.', 'qua.', 'qui.', 'sex.', 'sáb.'],
    months: [
      'janeiro',
      'fevereiro',
      'março',
      'abril',
      'maio',
      'junho',
      'julho',
      'agosto',
      'setembro',
      'outubro',
      'novembro',
      'dezembro',
    ],
    previous: 'Mês anterior',
    next: 'Próximo mês',
  },
  en: {
    weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    months: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ],
    previous: 'Previous month',
    next: 'Next month',
  },
} as const;

const formatters = new Map<string, Intl.DateTimeFormat | null>();

/**
 * Cached `Intl.DateTimeFormat`, or `null` when `Intl` is missing or rejects
 * the locale/options (an old Hermes build, a JSC without ICU).
 */
function dateFormat(
  locale: string,
  options: Intl.DateTimeFormatOptions
): Intl.DateTimeFormat | null {
  const key = `${locale}|${JSON.stringify(options)}`;
  if (!formatters.has(key)) {
    try {
      formatters.set(key, new Intl.DateTimeFormat(locale, options));
    } catch {
      formatters.set(key, null);
    }
  }
  return formatters.get(key) ?? null;
}

/**
 * Upper-cases only the first character of `text`, preserving prepositions such
 * as `"de"` in Portuguese month titles (`"Dezembro de 2026"`).
 *
 * @param text - Input string.
 * @returns The string with its first character upper-cased.
 */
export function capitalizeFirst(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Day and month names of `Calendar`, `DateRangePicker` and `DatePicker`.
 *
 * Ported from the web SDK `useCalendarNames`. Names come from
 * `Intl.DateTimeFormat`, which Hermes implements on Android and iOS (and the
 * browser on web), so they follow any locale. The day label uses explicit
 * `day`/`month`/`year` parts instead of `dateStyle: "long"` — same output,
 * wider engine support. When `Intl` is unavailable the PT-BR or English table
 * below is used instead. Button labels come from the SDK table (English for
 * `en`/`en-*`, PT-BR otherwise); there is no `I18nProvider` on native.
 *
 * @param locale - BCP 47 tag. Default `'pt-BR'`.
 * @returns The names in the resolved locale.
 */
export function getCalendarNames(locale: string = DEFAULT_LOCALE): CalendarNames {
  const table = FALLBACK[isEnglishLocale(locale) ? 'en' : 'pt-BR'];
  const weekday = dateFormat(locale, { weekday: 'short' });
  const title = dateFormat(locale, { month: 'long', year: 'numeric' });
  const day = dateFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const english = isEnglishLocale(locale);
  return {
    weekdays: Array.from({ length: 7 }, (_, i) =>
      weekday ? weekday.format(new Date(2025, 0, A_SUNDAY + i)) : table.weekdays[i]
    ),
    monthTitle: (date) =>
      title
        ? title.format(date)
        : english
          ? `${table.months[date.getMonth()]} ${date.getFullYear()}`
          : `${table.months[date.getMonth()]} de ${date.getFullYear()}`,
    dayLabel: (date) =>
      day
        ? day.format(date)
        : english
          ? `${table.months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`
          : `${date.getDate()} de ${table.months[date.getMonth()]} de ${date.getFullYear()}`,
    previous: table.previous,
    next: table.next,
  };
}
