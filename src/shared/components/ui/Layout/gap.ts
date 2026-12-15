/**
 * Largest numeric `gap` accepted without a development warning. Ported from
 * tempest-react-sdk's `GAP_SCALE_MAX`: above `12` (48dp) a number is almost
 * always a pixel value written by reflex.
 */
export const GAP_SCALE_MAX = 12;

const warnedGaps = new Set<number>();

/**
 * Turns a `gap` prop into dp, shared by `Stack` and `Grid`.
 *
 * A number is a step on the 4dp scale (`6` → 24), as on the web. A string is
 * a CSS-like length: `"24px"` and `"24"` are 24dp, `"1.5rem"` is 24dp (16dp
 * per rem). React Native has no other absolute units, so anything else (`%`,
 * `vh`, `calc()`) resolves to `undefined`, i.e. no gap. In development a
 * number above {@link GAP_SCALE_MAX} warns once, mirroring the web SDK.
 *
 * @param component - Component name, used only in the warning.
 * @param gap - Scale step or length string.
 * @returns The gap in dp, or `undefined` when it cannot be resolved.
 */
export function resolveGap(
  component: string,
  gap: number | string | undefined
): number | undefined {
  if (gap === undefined) return undefined;
  if (typeof gap === 'number') {
    if (gap > GAP_SCALE_MAX && __DEV__ && !warnedGaps.has(gap)) {
      warnedGaps.add(gap);
      console.warn(
        `[tempest-react-native-sdk] <${component} gap={${gap}}> renders a ${gap * 4}dp gap: ` +
          'numeric gap counts 4dp steps, not pixels. ' +
          `For ${gap * 4}dp on purpose, pass gap="${gap * 4}px".`
      );
    }
    return gap * 4;
  }
  const match = /^\s*(-?\d*\.?\d+)\s*(px|rem)?\s*$/.exec(gap);
  if (!match) return undefined;
  const value = Number.parseFloat(match[1]);
  return match[2] === 'rem' ? value * 16 : value;
}
