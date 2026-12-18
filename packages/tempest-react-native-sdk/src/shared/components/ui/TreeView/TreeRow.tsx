import type { ComponentRef } from 'react';
import type { KeyDownEvent } from 'react-native';
import { Pressable, View as RNView } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import type { FlatTreeNode } from './flatten';
import { createStyles } from './styles.module';

/** Labels of the expand/collapse accessibility actions of a tree row. */
export type TreeActionLabels = { expand: string; collapse: string };

/**
 * Default (PT-BR) names of the expand/collapse actions. iOS has no standard
 * expand/collapse action, so React Native turns them into custom actions that
 * VoiceOver lists by this label; Android also reads it in the actions menu.
 */
export const TREE_ACTION_LABELS: TreeActionLabels = { expand: 'Expandir', collapse: 'Recolher' };

/** Host instance of a row, used to move focus. */
export type TreeRowElement = ComponentRef<typeof Pressable>;

/** Props of the internal {@link TreeRow}. */
export type TreeRowProps = {
  row: FlatTreeNode;
  selected: boolean;
  tabbable: boolean;
  onSelect: () => void;
  onToggle: () => void;
  onFocus: () => void;
  onKeyDown: (event: KeyDownEvent) => void;
  rowRef: (element: TreeRowElement | null) => void;
  actionLabels: TreeActionLabels;
};

/**
 * One `treeitem` row. The chevron is decoration hidden from assistive
 * technology: the row carries `expanded`, and expand/collapse are offered as
 * labelled accessibility actions. Pressing the chevron toggles without
 * selecting. `aria-level` only reaches assistive technology on web; native
 * React Native ignores it, so depth is conveyed there by the indent alone.
 */
export function TreeRow({
  row,
  selected,
  tabbable,
  onSelect,
  onToggle,
  onFocus,
  onKeyDown,
  rowRef,
  actionLabels,
}: TreeRowProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const { node, depth, hasChildren, expanded } = row;
  const disabled = Boolean(node.disabled);

  return (
    <Pressable
      ref={rowRef}
      role="treeitem"
      aria-level={depth + 1}
      accessibilityState={{
        selected,
        disabled,
        expanded: hasChildren ? expanded : undefined,
      }}
      accessibilityActions={
        hasChildren
          ? [
              expanded
                ? { name: 'collapse', label: actionLabels.collapse }
                : { name: 'expand', label: actionLabels.expand },
            ]
          : undefined
      }
      onAccessibilityAction={() => {
        if (!disabled) {
          onToggle();
        }
      }}
      tabIndex={tabbable && !disabled ? 0 : -1}
      disabled={disabled}
      onPress={onSelect}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      style={({ pressed }) => [
        styles.row,
        { paddingLeft: theme.spacing.sm + depth * theme.spacing.lg },
        selected && styles.selected,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
      ]}>
      {hasChildren ? (
        <Pressable
          testID={`tree-chevron-${node.id}`}
          aria-hidden
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          hitSlop={8}
          onPress={disabled ? undefined : onToggle}
          style={[styles.chevron, expanded && styles.chevronOpen]}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
            <Path
              d="M9 6l6 6-6 6"
              stroke={theme.colors.textSecondary}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </Pressable>
      ) : (
        <RNView style={styles.chevron} aria-hidden />
      )}
      {node.icon ? renderTextChildren(node.icon, styles.label) : null}
      {renderTextChildren(node.label, [styles.label, selected && styles.labelSelected])}
    </Pressable>
  );
}
