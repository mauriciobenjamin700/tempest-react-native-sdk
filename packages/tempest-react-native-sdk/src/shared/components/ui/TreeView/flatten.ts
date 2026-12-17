import type { ReactNode } from 'react';

/** One node of the tree. Children make it a branch; no children makes it a leaf. */
export type TreeNode = {
  /** Stable identifier, unique across the whole tree. */
  id: string;
  /** Rendered label. Text is wrapped in a themed `Text`. */
  label: ReactNode;
  /** Child nodes. An empty array still renders as a branch (an empty folder). */
  children?: TreeNode[];
  /** Icon rendered before the label. */
  icon?: ReactNode;
  /** Blocks selection and expansion, and skips the node in keyboard navigation. */
  disabled?: boolean;
};

/** A visible row of the flattened tree. */
export type FlatTreeNode = {
  node: TreeNode;
  depth: number;
  parentId: string | null;
  hasChildren: boolean;
  expanded: boolean;
};

/**
 * Walks the tree into the list of currently visible rows. Keyboard
 * navigation works on this list, so collapsed descendants are never visited.
 *
 * @param nodes - Nodes of the current level.
 * @param expandedIds - Ids of the expanded branches.
 * @param depth - Depth of `nodes` (0 for the roots).
 * @param parentId - Id of the parent of `nodes`, or `null` for the roots.
 * @param out - Accumulator, returned.
 * @returns The visible rows, in reading order.
 */
export function flattenTree(
  nodes: readonly TreeNode[],
  expandedIds: ReadonlySet<string>,
  depth = 0,
  parentId: string | null = null,
  out: FlatTreeNode[] = []
): FlatTreeNode[] {
  for (const node of nodes) {
    const hasChildren = Array.isArray(node.children);
    const expanded = hasChildren && expandedIds.has(node.id);
    out.push({ node, depth, parentId, hasChildren, expanded });
    if (expanded && node.children) {
      flattenTree(node.children, expandedIds, depth + 1, node.id, out);
    }
  }
  return out;
}

/**
 * Index of the next enabled row from `from` in direction `delta`, or `-1`.
 *
 * @param rows - Visible rows.
 * @param from - Starting index (exclusive); `-1` or `rows.length` to scan from an edge.
 * @param delta - `1` downwards, `-1` upwards.
 * @returns The index of the next enabled row, or `-1` when none.
 */
export function nextEnabledIndex(rows: readonly FlatTreeNode[], from: number, delta: 1 | -1): number {
  for (let index = from + delta; index >= 0 && index < rows.length; index += delta) {
    if (!rows[index].node.disabled) {
      return index;
    }
  }
  return -1;
}
