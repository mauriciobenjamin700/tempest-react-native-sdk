/** A measured frame registered by `useSortable`. Internal. */
export interface SortableFrame {
  x: number;
  y: number;
  width: number;
  height: number;
  index: number;
  group?: string;
  empty?: boolean;
}

/** A hit-test result: the item (or empty group) under a point. Internal. */
export interface SortableHit {
  index: number;
  group?: string;
}

/**
 * Reorder helper: moves `from` to `to`, returning a new array. Returns the
 * input itself when nothing moves or an index is out of range.
 *
 * Same API as the web SDK's `moveItem`.
 *
 * @param items Source list (not mutated).
 * @param from Index to move.
 * @param to Destination index.
 * @returns The reordered list.
 */
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) {
    return items;
  }
  const next = items.slice();
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

function contains(frame: SortableFrame, x: number, y: number): boolean {
  return x >= frame.x && x <= frame.x + frame.width && y >= frame.y && y <= frame.y + frame.height;
}

/**
 * Finds the slot under a point, items first; an empty group's area is only a
 * fallback, as in the web SDK. Internal.
 *
 * @param frames Registered frames.
 * @param x Point x, in the frames' coordinate space.
 * @param y Point y, in the frames' coordinate space.
 * @returns The hit, or `null`.
 */
export function hitTestFrames(
  frames: Iterable<SortableFrame>,
  x: number,
  y: number
): SortableHit | null {
  const list = [...frames];
  const item = list.find((frame) => !frame.empty && contains(frame, x, y));
  if (item) return { index: item.index, group: item.group };
  const empty = list.find((frame) => frame.empty && contains(frame, x, y));
  return empty ? { index: 0, group: empty.group } : null;
}
