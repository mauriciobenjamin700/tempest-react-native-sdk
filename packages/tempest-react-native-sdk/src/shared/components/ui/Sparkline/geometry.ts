/** Language of the accessible description. */
export type SparklineLocale = 'pt-BR' | 'en';

/** Values filled into a description sentence. */
type InterpolationValues = Record<string, string | number>;

/**
 * The web SDK's `tempest.sparkline.*` catalog, copied verbatim. React Native
 * has no `I18nProvider` here, so the component picks the table by its
 * `locale` prop instead.
 */
export const SPARKLINE_MESSAGES = {
  'pt-BR': {
    'tempest.sparkline.empty': 'Sem dados',
    'tempest.sparkline.single': 'Valor único: {value}',
    'tempest.sparkline.summary':
      '{count} pontos, {direction}. Início {first}, fim {last}. Mínimo {min}, máximo {max}.',
    'tempest.sparkline.up': 'subindo',
    'tempest.sparkline.down': 'descendo',
    'tempest.sparkline.flat': 'estável',
  },
  en: {
    'tempest.sparkline.empty': 'No data',
    'tempest.sparkline.single': 'Single value: {value}',
    'tempest.sparkline.summary':
      '{count} points, {direction}. Start {first}, end {last}. Minimum {min}, maximum {max}.',
    'tempest.sparkline.up': 'rising',
    'tempest.sparkline.down': 'falling',
    'tempest.sparkline.flat': 'flat',
  },
} as const;

/**
 * Replaces each `{name}` placeholder with its value; unknown placeholders stay.
 *
 * @param template - Sentence with placeholders.
 * @param params - Values per placeholder.
 * @returns The filled sentence.
 */
function fill(template: string, params?: InterpolationValues): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    params && name in params ? String(params[name]) : match
  );
}

/**
 * Builds the sentence resolver for one locale.
 *
 * @param locale - Table to read.
 * @returns A {@link SparklineText} over that table.
 */
export function sparklineText(locale: SparklineLocale): SparklineText {
  return (key, params) => fill(SPARKLINE_MESSAGES[locale][key], params);
}

/** A point in the sparkline's own coordinate space. */
export interface SparkPoint {
  x: number;
  y: number;
  /** The datum this point came from. */
  value: number;
  /** Its position in the input series. */
  index: number;
}

export interface SparkGeometryOptions {
  values: readonly number[];
  width: number;
  height: number;
  /** Room reserved on every side for the end marker's ring, so it is never clipped. */
  padding?: number;
  /** Force the low end of the value axis. Defaults to the series minimum. */
  min?: number;
  /** Force the high end. Defaults to the series maximum. */
  max?: number;
}

/**
 * Project a series onto the drawing box.
 *
 * `y` is inverted — SVG grows downward and a chart grows upward — and a flat series
 * is centred rather than pinned to an edge, which is the honest reading of "no
 * variation" and avoids dividing by a zero-height domain.
 *
 * Non-finite values are dropped rather than drawn: a `NaN` in the middle of a path
 * silently voids the whole `d` attribute and the sparkline disappears with no error.
 *
 * @param options - The series and the box to fit it in.
 * @returns The projected points, in input order.
 */
export function sparkPoints({
  values,
  width,
  height,
  padding = 2,
  min,
  max,
}: SparkGeometryOptions): SparkPoint[] {
  const usable = values
    .map((value, index) => ({ value, index }))
    .filter((item) => Number.isFinite(item.value));
  if (usable.length === 0 || width <= 0 || height <= 0) return [];

  const numbers = usable.map((item) => item.value);
  const lo = min ?? Math.min(...numbers);
  const hi = max ?? Math.max(...numbers);
  const span = hi - lo;

  const innerW = Math.max(0, width - padding * 2);
  const innerH = Math.max(0, height - padding * 2);
  const lastIndex = usable.length - 1;

  return usable.map((item, i) => {
    const t = lastIndex === 0 ? 0.5 : i / lastIndex;
    const v = span === 0 ? 0.5 : (item.value - lo) / span;
    return {
      x: padding + t * innerW,
      y: padding + (1 - Math.min(1, Math.max(0, v))) * innerH,
      value: item.value,
      index: item.index,
    };
  });
}

/** An SVG `d` for a polyline through the points. */
export function linePath(points: readonly SparkPoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const [only] = points;
    return `M ${only.x} ${only.y} L ${only.x} ${only.y}`;
  }
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
}

/**
 * An SVG `d` for the area under the line, closed along the baseline.
 *
 * @param points - The projected points.
 * @param baselineY - Where the fill closes, in the same space as the points.
 */
export function areaPath(points: readonly SparkPoint[], baselineY: number): string {
  if (points.length === 0) return '';
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const first = points[0];
  const last = points[points.length - 1];
  return `${line} L ${last.x} ${baselineY} L ${first.x} ${baselineY} Z`;
}

/** Bar rectangles growing from the baseline, with the band's leftover left as air. */
export function barRects(
  points: readonly SparkPoint[],
  { width, baselineY, gap = 2 }: { width: number; baselineY: number; gap?: number },
): { x: number; y: number; width: number; height: number; point: SparkPoint }[] {
  if (points.length === 0) return [];
  const band = width / points.length;

  const barWidth = Math.max(1, Math.min(24, band - gap));
  return points.map((point) => {
    const height = Math.max(1, Math.abs(baselineY - point.y));
    return {
      x: point.x - barWidth / 2,
      y: Math.min(point.y, baselineY - height),
      width: barWidth,
      height,
      point,
    };
  });
}

/** A `tempest.sparkline.*` key. */
export type SparklineMessageKey = keyof (typeof SPARKLINE_MESSAGES)['en'];

/**
 * Resolves a sparkline sentence — the component passes the one for its
 * `locale`; the default answers in pt-BR.
 */
export type SparklineText = (key: SparklineMessageKey, params?: InterpolationValues) => string;

/**
 * The pt-BR table, filled: what {@link describeSeries} says when called outside
 * a component.
 *
 * @param key - The sentence.
 * @param params - Values per placeholder.
 * @returns The filled pt-BR sentence.
 */
function ptBR(key: SparklineMessageKey, params?: InterpolationValues): string {
  return sparklineText('pt-BR')(key, params);
}

/**
 * A one-sentence description of the series, for the chart's accessible name.
 *
 * A sparkline has no axes and no legend, so without this it is an unlabelled image:
 * a screen reader reaches it and reads nothing. Direction is stated in words rather
 * than implied by the shape.
 *
 * The sentences are the `tempest.sparkline.*` catalog keys. `Sparkline` passes
 * the resolver for its `locale` as `text`; called on its own the description is
 * pt-BR, as in the web SDK.
 *
 * @param values - The series, in order.
 * @param format - How to render a single value.
 * @param text - Resolves each sentence. Default: the pt-BR table.
 * @returns Text suitable for `aria-label`.
 */
export function describeSeries(
  values: readonly number[],
  format: (value: number) => string = String,
  text: SparklineText = ptBR,
): string {
  const usable = values.filter((v) => Number.isFinite(v));
  if (usable.length === 0) return text('tempest.sparkline.empty');
  if (usable.length === 1) return text('tempest.sparkline.single', { value: format(usable[0]) });

  const first = usable[0];
  const last = usable[usable.length - 1];
  const trend: SparklineMessageKey =
    last > first
      ? 'tempest.sparkline.up'
      : last < first
        ? 'tempest.sparkline.down'
        : 'tempest.sparkline.flat';
  return text('tempest.sparkline.summary', {
    count: usable.length,
    direction: text(trend),
    first: format(first),
    last: format(last),
    min: format(Math.min(...usable)),
    max: format(Math.max(...usable)),
  });
}
