/** A sampled point of a stroke, in surface coordinates. */
export type SignaturePoint = { x: number; y: number };

const round = (value: number): number => Math.round(value * 10) / 10;

/**
 * SVG path data for one stroke. A single point becomes a dot (a zero-length
 * segment with a round cap), so a tap is not lost.
 *
 * @param points - The stroke.
 * @returns The `d` attribute, empty for an empty stroke.
 */
export function strokeToPath(points: readonly SignaturePoint[]): string {
  const [first, ...rest] = points;
  if (!first) {
    return '';
  }
  const tail = rest.length > 0 ? rest : [{ x: first.x + 0.1, y: first.y }];
  return `M${round(first.x)} ${round(first.y)}${tail.map((p) => ` L${round(p.x)} ${round(p.y)}`).join('')}`;
}

/**
 * Standalone SVG document of the signature — what `toSVG()` returns and what
 * the data URL wraps. Vector output keeps the line crisp at any size, which
 * is what a receipt or a contract needs.
 *
 * @param strokes - Every stroke.
 * @param options - Surface size and pen.
 * @returns The SVG markup.
 */
export function signatureToSvg(
  strokes: readonly (readonly SignaturePoint[])[],
  { width, height, penColor, penWidth }: { width: number; height: number; penColor: string; penWidth: number }
): string {
  const paths = strokes
    .map(strokeToPath)
    .filter(Boolean)
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="${penColor}" stroke-width="${penWidth}" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${paths}</svg>`;
}

/**
 * Wraps SVG markup in a `data:image/svg+xml` URL.
 *
 * @param svg - The markup.
 * @returns The data URL.
 */
export function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
