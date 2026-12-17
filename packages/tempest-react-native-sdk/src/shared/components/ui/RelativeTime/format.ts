export type RelativeTimeLocale = 'pt' | 'en';

type Unit = 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year';

/** One phrase builder per unit and direction. */
type Phrases = Record<Unit, (n: number) => string>;

/** Wording of one locale: "just now" plus past and future phrases. */
type Strings = { justNow: string; past: Phrases; future: Phrases };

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

/** Ported from tempest-react-sdk's `PT_BR` table in `utils/relative-time.ts`. */
const PT_BR: Strings = {
  justNow: 'agora há pouco',
  past: {
    second: (n) => `${n} s atrás`,
    minute: (n) => `${n} min atrás`,
    hour: (n) => (n === 1 ? '1 hora atrás' : `${n} horas atrás`),
    day: (n) => (n === 1 ? 'ontem' : `${n} dias atrás`),
    week: (n) => (n === 1 ? 'semana passada' : `${n} semanas atrás`),
    month: (n) => (n === 1 ? 'mês passado' : `${n} meses atrás`),
    year: (n) => (n === 1 ? 'ano passado' : `${n} anos atrás`),
  },
  future: {
    second: (n) => `em ${n} s`,
    minute: (n) => `em ${n} min`,
    hour: (n) => `em ${n} h`,
    day: (n) => `em ${n} ${n === 1 ? 'dia' : 'dias'}`,
    week: (n) => `em ${n} ${n === 1 ? 'semana' : 'semanas'}`,
    month: (n) => `em ${n} ${n === 1 ? 'mês' : 'meses'}`,
    year: (n) => `em ${n} ${n === 1 ? 'ano' : 'anos'}`,
  },
};

/** Ported from tempest-react-sdk's `EN` table in `utils/relative-time.ts`. */
const EN: Strings = {
  justNow: 'just now',
  past: {
    second: (n) => `${n}s ago`,
    minute: (n) => `${n}m ago`,
    hour: (n) => `${n}h ago`,
    day: (n) => (n === 1 ? 'yesterday' : `${n} days ago`),
    week: (n) => `${n}w ago`,
    month: (n) => `${n}mo ago`,
    year: (n) => `${n}y ago`,
  },
  future: {
    second: (n) => `in ${n}s`,
    minute: (n) => `in ${n}m`,
    hour: (n) => `in ${n}h`,
    day: (n) => `in ${n}d`,
    week: (n) => `in ${n}w`,
    month: (n) => `in ${n}mo`,
    year: (n) => `in ${n}y`,
  },
};

const LOCALES: Record<RelativeTimeLocale, Strings> = { pt: PT_BR, en: EN };

/**
 * Formats `target` relative to `now` ("5 min atrás", "in 2d") with the web
 * SDK's own PT-BR/EN table and unit thresholds (`utils/relative-time.ts`).
 * `Intl.RelativeTimeFormat` is deliberately not used: Hermes, the default
 * engine on Android and iOS, does not implement it, so relying on it would
 * make native and web (or Jest) word the same date differently. One table
 * keeps every platform identical and in parity with the web SDK.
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
  const strings = LOCALES[locale];
  const diff = (now ?? Date.now()) - target;
  const abs = Math.abs(diff);
  if (abs < 30 * SECOND) return strings.justNow;
  const [, size, unit] = STEPS.find(([limit]) => abs < limit) ?? STEPS[STEPS.length - 1];
  const n = Math.round(abs / size);
  return diff >= 0 ? strings.past[unit](n) : strings.future[unit](n);
}
