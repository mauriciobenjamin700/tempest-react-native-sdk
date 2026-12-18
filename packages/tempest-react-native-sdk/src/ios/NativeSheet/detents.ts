/**
 * A height the iOS {@link NativeSheet} can snap to. Same shape as SwiftUI's
 * `PresentationDetent` in `@expo/ui`:
 *
 * - `'medium'`: the system half-height detent.
 * - `'large'`: the system full-height detent.
 * - `{ fraction }`: a fraction of the screen height, in `(0, 1]`.
 * - `{ height }`: a fixed height in points, greater than `0`.
 */
export type NativeSheetDetent = 'medium' | 'large' | { fraction: number } | { height: number };

/** Detents used when none (or none valid) are given: half and full height. */
export const DEFAULT_NATIVE_SHEET_DETENTS: readonly NativeSheetDetent[] = ['medium', 'large'];

/**
 * Stable identity of a detent, so two object literals describing the same
 * height compare equal across renders.
 *
 * @param detent - The detent to identify.
 * @returns `'medium'`, `'large'`, `'fraction:<n>'` or `'height:<n>'`.
 */
export function detentKey(detent: NativeSheetDetent): string {
  if (typeof detent === 'string') {
    return detent;
  }
  return 'fraction' in detent ? `fraction:${detent.fraction}` : `height:${detent.height}`;
}

/**
 * Whether a detent describes a height SwiftUI can present. A fraction outside
 * `(0, 1]` or a non-positive height is rejected instead of being forwarded,
 * since SwiftUI would draw a collapsed or clipped sheet.
 *
 * @param detent - The detent to check.
 * @returns `true` when the detent is presentable.
 */
function isValidDetent(detent: NativeSheetDetent): boolean {
  if (typeof detent === 'string') {
    return detent === 'medium' || detent === 'large';
  }
  if ('fraction' in detent) {
    return Number.isFinite(detent.fraction) && detent.fraction > 0 && detent.fraction <= 1;
  }
  return Number.isFinite(detent.height) && detent.height > 0;
}

/**
 * Turns the `detents` prop into the list handed to SwiftUI's
 * `presentationDetents`: invalid entries are dropped, duplicates collapse to
 * their first occurrence (order is kept), and an empty result falls back to
 * {@link DEFAULT_NATIVE_SHEET_DETENTS}.
 *
 * @param detents - The detents from props, if any.
 * @returns A non-empty list of presentable, unique detents.
 */
export function normalizeDetents(detents?: readonly NativeSheetDetent[]): NativeSheetDetent[] {
  const seen = new Set<string>();
  const result: NativeSheetDetent[] = [];
  for (const detent of detents ?? []) {
    const key = detentKey(detent);
    if (isValidDetent(detent) && !seen.has(key)) {
      seen.add(key);
      result.push(detent);
    }
  }
  return result.length > 0 ? result : [...DEFAULT_NATIVE_SHEET_DETENTS];
}

/**
 * Finds the entry of `detents` that matches `selected`. SwiftUI requires the
 * selection to be one of the presented detents, so a selection that is not in
 * the list resolves to `undefined` and the sheet opens at its first detent.
 *
 * @param selected - The `selectedDetent` prop, if any.
 * @param detents - The normalized detents.
 * @returns The matching detent from `detents`, or `undefined`.
 */
export function resolveSelectedDetent(
  selected: NativeSheetDetent | undefined,
  detents: readonly NativeSheetDetent[]
): NativeSheetDetent | undefined {
  if (selected === undefined) {
    return undefined;
  }
  const key = detentKey(selected);
  return detents.find((detent) => detentKey(detent) === key);
}
