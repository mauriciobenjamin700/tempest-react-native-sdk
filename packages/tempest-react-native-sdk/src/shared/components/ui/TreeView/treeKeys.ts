import { type KeyDownEvent, Platform } from 'react-native';

import { type FlatTreeNode, nextEnabledIndex } from './flatten';

/** What a key press on a row asks the tree to do. */
export type TreeKeyHandlers = {
  focusIndex: (index: number) => void;
  focusId: (id: string) => void;
  toggle: (id: string) => void;
  select: (row: FlatTreeNode) => void;
};

/**
 * Applies the web SDK keyboard map to one row: `↓`/`↑` move, `→` expands
 * (or descends), `←` collapses (or goes to the parent), `Home`/`End` jump to
 * the first/last visible row, `Enter`/`Space` select.
 *
 * Only reached on web and on native hardware keyboards; touch users get the
 * same actions through press and the expand/collapse accessibility actions.
 * On web `Enter` is left to `Pressable`, which react-native-web already turns
 * into `onPress`; handling it here too would select (and toggle) twice.
 *
 * @param event - Key event of the focused row.
 * @param rows - Visible rows.
 * @param index - Index of the focused row.
 * @param handlers - Tree operations.
 */
export function handleTreeKey(
  event: KeyDownEvent,
  rows: readonly FlatTreeNode[],
  index: number,
  handlers: TreeKeyHandlers
): void {
  const row = rows[index];
  const move = (from: number, delta: 1 | -1): void => {
    const target = nextEnabledIndex(rows, from, delta);
    if (target >= 0) {
      handlers.focusIndex(target);
    }
  };
  const actions: Record<string, () => void> = {
    ArrowDown: () => move(index, 1),
    ArrowUp: () => move(index, -1),
    ArrowRight: () => {
      if (row.hasChildren && !row.expanded) {
        handlers.toggle(row.node.id);
      } else if (row.expanded) {
        move(index, 1);
      }
    },
    ArrowLeft: () => {
      if (row.expanded) {
        handlers.toggle(row.node.id);
      } else if (row.parentId) {
        handlers.focusId(row.parentId);
      }
    },
    Home: () => move(-1, 1),
    End: () => move(rows.length, -1),
    ' ': () => handlers.select(row),
  };
  if (Platform.OS !== 'web') {
    actions.Enter = () => handlers.select(row);
  }
  const action = actions[event.nativeEvent.key];
  if (action) {
    event.preventDefault();
    action();
  }
}
