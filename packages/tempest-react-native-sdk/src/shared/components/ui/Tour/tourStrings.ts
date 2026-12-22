import type { TOUR_MESSAGES } from '../../../../services/i18n/messages/tour';
import { formatMessage } from '../../../../services/i18n/tempestLocale';
import type { TempestText } from '../../../../services/i18n/useTempestText';

/**
 * Labels of a {@link Tour}. Each one defaults to its `tempest.tour.<name>`
 * catalog key; `progress` takes `{current}` and `{total}` placeholders.
 */
export type TourLabels = {
  next: string;
  back: string;
  finish: string;
  skip: string;
  close: string;
  progress: string;
};

/** Keys of the tour table. */
export type TourMessageKey = keyof (typeof TOUR_MESSAGES)['pt-BR'];

const NAMES = ['next', 'back', 'finish', 'skip', 'close', 'progress'] as const;

/**
 * Resolves every tour label: the `labels` prop first, else the catalog/table,
 * with `{current}` / `{total}` filled.
 *
 * @param text - The tour table resolver.
 * @param labels - The `labels` prop.
 * @param values - The 1-based step number and the step count.
 * @returns The labels to render, placeholders filled.
 */
export function resolveTourLabels(
  text: TempestText<TourMessageKey>,
  labels: Partial<TourLabels> | undefined,
  values: { current: number; total: number }
): TourLabels {
  const entries = NAMES.map((name) => [
    name,
    formatMessage(labels?.[name] ?? text.t(`tempest.tour.${name}`), values),
  ]);
  return Object.fromEntries(entries) as TourLabels;
}
