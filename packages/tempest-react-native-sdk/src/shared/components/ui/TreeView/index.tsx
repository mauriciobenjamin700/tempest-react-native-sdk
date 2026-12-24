import { useMemo, useRef, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { TREE_VIEW_MESSAGES } from '../../../../services/i18n/messages/treeView';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { useControllableState } from '../internal/useControllableState';
import { type FlatTreeNode, flattenTree, type TreeNode } from './flatten';
import { createStyles } from './styles.module';
import { handleTreeKey } from './treeKeys';
import { type TreeActionLabels, TreeRow, type TreeRowElement } from './TreeRow';

export type { TreeNode } from './flatten';
export type { TreeActionLabels } from './TreeRow';

/**
 * Props of {@link TreeView}. Mirrors the web SDK `TreeViewProps`.
 *
 * Platform divergence: `className` becomes `style`.
 */
export type TreeViewProps = {
  /** Root nodes. */
  nodes: TreeNode[];
  /** Controlled expanded ids. */
  expandedIds?: string[];
  /** Uncontrolled initial expanded ids. */
  defaultExpandedIds?: string[];
  onExpandedChange?: (expandedIds: string[]) => void;
  /** Controlled selected id. `null` means nothing selected. */
  selectedId?: string | null;
  /** Uncontrolled initial selection. */
  defaultSelectedId?: string | null;
  onSelect?: (node: TreeNode) => void;
  /** Selecting a branch also toggles it. Default `true`. */
  toggleOnSelect?: boolean;
  /** Accessible name for the tree. */
  label?: string;
  /** Expand/collapse action labels read by VoiceOver/TalkBack; win over `tempest.treeView.expand`/`collapse`. Native only. */
  strings?: Partial<TreeActionLabels>;
  style?: StyleProp<ViewStyle>;
  /** Language of the built-in labels (native only). Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};

/**
 * Accessible tree for hierarchical data — categories, permissions, folders.
 *
 * Exposes `role="tree"` with `treeitem` rows carrying `selected` and
 * `expanded`. Rows rove focus like the web SDK (one tabbable row, arrow keys
 * move) on web and hardware keyboards; screen-reader users on Android and
 * iOS get expand/collapse as accessibility actions labelled by `strings`
 * (default: the catalog), and the chevron is a separate touch target that
 * toggles without selecting.
 *
 * Platform divergence: `strings` and `locale` have no web counterpart (the web tree uses
 * `aria-expanded` alone). Rows also carry `aria-level`, but only
 * react-native-web passes it to assistive technology — React Native on
 * Android and iOS ignores it, so there the nesting depth is visual only.
 *
 * @example
 * <TreeView nodes={nodes} defaultExpandedIds={['vendas']} onSelect={(node) => open(node.id)} />
 */
export function TreeView({
  nodes,
  expandedIds,
  defaultExpandedIds = [],
  onExpandedChange,
  selectedId,
  defaultSelectedId = null,
  onSelect,
  toggleOnSelect = true,
  label,
  strings,
  style,
  locale,
}: TreeViewProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(TREE_VIEW_MESSAGES, locale);
  const actionLabels: TreeActionLabels = {
    expand: strings?.expand ?? text.t('tempest.treeView.expand'),
    collapse: strings?.collapse ?? text.t('tempest.treeView.collapse'),
  };
  const [expanded, setExpanded] = useControllableState(expandedIds, defaultExpandedIds, onExpandedChange);
  const [internalSelected, setInternalSelected] = useState<string | null>(defaultSelectedId);
  const selected = selectedId !== undefined ? selectedId : internalSelected;
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const rowRefs = useRef(new Map<string, TreeRowElement>());

  const rows = useMemo(() => flattenTree(nodes, new Set(expanded)), [nodes, expanded]);
  const activeId =
    focusedId ?? selected ?? rows.find((row) => !row.node.disabled)?.node.id ?? null;

  const toggle = (id: string): void => {
    setExpanded(expanded.includes(id) ? expanded.filter((x) => x !== id) : [...expanded, id]);
  };

  const select = (row: FlatTreeNode): void => {
    if (row.node.disabled) return;
    if (selectedId === undefined) {
      setInternalSelected(row.node.id);
    }
    setFocusedId(row.node.id);
    onSelect?.(row.node);
    if (row.hasChildren && toggleOnSelect) {
      toggle(row.node.id);
    }
  };

  const focusId = (id: string): void => {
    setFocusedId(id);
    const element = rowRefs.current.get(id);
    if (element && typeof element.focus === 'function') {
      element.focus();
    }
  };

  return (
    <View role="tree" aria-label={label} style={[styles.tree, style]}>
      {rows.map((row, index) => (
        <TreeRow
          key={row.node.id}
          row={row}
          selected={selected === row.node.id}
          tabbable={activeId === row.node.id}
          onSelect={() => select(row)}
          onToggle={() => toggle(row.node.id)}
          onFocus={() => setFocusedId(row.node.id)}
          onKeyDown={(event) =>
            handleTreeKey(event, rows, index, {
              focusIndex: (target) => focusId(rows[target].node.id),
              focusId,
              toggle,
              select,
            })
          }
          actionLabels={actionLabels}
          rowRef={(element) => {
            if (element) {
              rowRefs.current.set(row.node.id, element);
            } else {
              rowRefs.current.delete(row.node.id);
            }
          }}
        />
      ))}
    </View>
  );
}
