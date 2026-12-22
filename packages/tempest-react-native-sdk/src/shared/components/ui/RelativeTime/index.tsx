import { useEffect, useState } from 'react';
import { Text, type TextProps } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { isEnglishLocale, type TempestLocale } from '../../../../services/i18n/tempestLocale';
import { useTempestLocale } from '../../../../services/i18n/useTempestText';

import { formatRelativeTime, type RelativeTimeLocale } from './format';
import { createStyles } from './styles.module';

export type { RelativeTimeLocale };

/**
 * Props of {@link RelativeTime}. Same API as the web SDK (`date`, `locale`,
 * `now`, `updateEvery`).
 *
 * Platform divergences: the web `<time dateTime>` element has no React Native
 * equivalent, so the text renders in a `Text` (with `TextProps` instead of
 * HTML attributes). The wording is the web SDK's own table ("5 min atrás",
 * "ontem"), identical on Android, iOS and web; `Intl.RelativeTimeFormat` is
 * not used because Hermes does not implement it.
 */
export type RelativeTimeProps = Omit<TextProps, 'children'> & {
  /** The instant to render relative to now. */
  date: Date | string | number;
  /**
   * Output language: any BCP 47 tag (`en`/`en-*` reads English, anything else
   * Portuguese); the legacy `'pt'` keeps working. Default: the `I18nProvider`
   * locale, else `'pt-BR'`.
   */
  locale?: RelativeTimeLocale | TempestLocale;
  /** The app's clock (shared interval or pinned test time). Wins over `updateEvery`. */
  now?: Date | number;
  /**
   * Re-render every this many milliseconds so the label keeps counting.
   * Non-positive or non-finite values leave it off. Ignored while `now` is set.
   * Default: off.
   */
  updateEvery?: number;
};

/**
 * Returns the reference instant: the app's `now`, or an internal clock that
 * ticks every `updateEvery` ms. The clock is opt-in because a long list where
 * every row runs its own interval wakes the JS thread once per row per tick;
 * one `now` from the parent is cheaper there. Until the first tick (at mount
 * or when ticking turns on later) the reference is `undefined`, i.e. the time
 * of the render; the tick is reset while rendering when `ticking` flips, and the
 * effect reads a real instant on the next macrotask (setState is not called
 * synchronously in the effect body) so the label is fresh even when the React
 * Compiler memoizes the render-time label. A clock enabled after mount never
 * shows a stale mount-time instant until the first interval fires.
 *
 * @param now The app's clock, when it has one.
 * @param updateEvery Interval of the internal clock in ms.
 * @returns The reference instant in ms, or `undefined` for "the time of the render".
 */
function useClock(
  now: Date | number | undefined,
  updateEvery: number | undefined
): number | undefined {
  const ticking =
    now === undefined &&
    updateEvery !== undefined &&
    Number.isFinite(updateEvery) &&
    updateEvery > 0;
  const [clock, setClock] = useState<{ ticking: boolean; tick: number | undefined }>({
    ticking,
    tick: undefined,
  });
  if (clock.ticking !== ticking) setClock({ ticking, tick: undefined });

  useEffect(() => {
    if (!ticking) return undefined;
    const update = () => setClock({ ticking: true, tick: Date.now() });
    const first = setTimeout(update, 0);
    const timer = setInterval(update, updateEvery);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [ticking, updateEvery]);

  if (now !== undefined) return typeof now === 'number' ? now : now.getTime();
  return ticking ? clock.tick : undefined;
}

/**
 * Renders a date as a human-friendly relative time ("5 min atrás").
 * Without `now` or `updateEvery` the label reflects the moment it was
 * computed and, under the React Compiler, may stay memoized across parent
 * re-renders while `date` is unchanged; pass `updateEvery` (e.g. `15_000`) for
 * a lone timestamp or the app's clock as `now` for lists. The absolute
 * date-time is exposed as a localized `accessibilityHint` so screen readers
 * can read it.
 */
export function RelativeTime({
  date,
  locale: localeProp,
  now,
  updateEvery,
  style,
  ...rest
}: RelativeTimeProps) {
  const styles = useStyles(createStyles);
  const reference = useClock(now, updateEvery);
  const target = (date instanceof Date ? date : new Date(date)).getTime();
  const resolved = useTempestLocale(localeProp);
  const english = isEnglishLocale(resolved);
  const label = formatRelativeTime(target, reference, english ? 'en' : 'pt');
  const hint = Number.isNaN(target)
    ? undefined
    : new Date(target).toLocaleString(english ? 'en-US' : 'pt-BR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

  return (
    <Text accessibilityHint={hint} style={[styles.text, style]} {...rest}>
      {label}
    </Text>
  );
}
