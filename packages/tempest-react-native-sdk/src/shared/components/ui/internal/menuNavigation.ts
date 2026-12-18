/**
 * Index of the selectable entry `step` positions away from `active`, wrapping
 * at both ends. Separators, labels and disabled entries are never in
 * `selectable`, so they are never a stop, as in the web SDK menus.
 *
 * @param selectable - Indexes of the entries that can take focus, in order.
 * @param active - Currently active index, or `-1` for none.
 * @param step - `1` for next, `-1` for previous.
 * @returns The next active index, or `-1` when nothing is selectable.
 */
export function stepSelectable(selectable: readonly number[], active: number, step: number): number {
  if (selectable.length === 0) {
    return -1;
  }
  const current = selectable.indexOf(active);
  if (current === -1) {
    return step > 0 ? selectable[0] : selectable[selectable.length - 1];
  }
  return selectable[(current + step + selectable.length) % selectable.length];
}
