import { type ReactNode, useState } from 'react';
import { Pressable, type StyleProp, View, type ViewProps, type ViewStyle } from 'react-native';

import { useOptionalI18n } from '../../../../services/i18n/i18nContext';
import { TEMPEST_MESSAGES } from '../../../../services/i18n/tempestMessages';
import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';
import { Icon } from '../Icon';

import {
  type DataListCellFormat,
  type DataListNumericFormat,
  formatCell,
} from './formatCell';
import { createStyles } from './styles.module';

export { formatCell };
export type { DataListCellFormat, DataListNumericFormat };

/** Key type for expanded `DataList` rows. */
export type DataListKey = string | number;

/**
 * Controlled or uncontrolled expansion props. Rejects passing `expandedKeys`
 * without `onExpandedChange` (or vice versa) at the type level, matching the
 * web SDK's `DataTableExpandProps`.
 */
export type DataListExpandProps =
  | { expandedKeys?: undefined; onExpandedChange?: undefined }
  | {
      expandedKeys: readonly DataListKey[];
      onExpandedChange: (keys: DataListKey[]) => void;
    };

/**
 * Props of {@link DataList}. Mirrors the web SDK `DataListProps<T>` plus the
 * expandable-row props from `DataTable`.
 */
export type DataListProps<T> = Omit<ViewProps, 'style' | 'children'> &
  DataListExpandProps & {
    /** The collection to render, one list item per entry. */
    items: readonly T[];
    /** Renders the contents of each list item. Text is wrapped in a themed `Text`. */
    renderItem: (item: T, index: number) => ReactNode;
    /** Derives a stable React key for each item (defaults to the index). */
    keyExtractor?: (item: T, index: number) => DataListKey;
    /** Optional detail panel rendered beneath an item when expanded. */
    renderExpanded?: (item: T, index: number) => ReactNode;
    /** Node rendered in place of the list when `items` is empty. */
    empty?: ReactNode;
    style?: StyleProp<ViewStyle>;
    /** Style of every item wrapper. */
    itemStyle?: StyleProp<ViewStyle>;
  };

/**
 * Generic, typed list with optional expandable detail panels (controlled or
 * uncontrolled). Also serves as the native equivalent of web `Table` /
 * `DataTable` / `VirtualTable`.
 */
export function DataList<T>({
  items,
  renderItem,
  keyExtractor,
  renderExpanded,
  expandedKeys,
  onExpandedChange,
  empty,
  style,
  itemStyle,
  ...rest
}: DataListProps<T>) {
  const styles = useStyles(createStyles);
  const i18n = useOptionalI18n();
  const [internalKeys, setInternalKeys] = useState<DataListKey[]>([]);
  const activeKeys = expandedKeys ?? internalKeys;

  const expandLabel = (key: DataListKey): string => {
    const template = i18n
      ? i18n.t('tempest.dataTable.expandRow', { row: String(key) })
      : TEMPEST_MESSAGES['pt-BR']['tempest.dataTable.expandRow'].replace('{row}', String(key));
    return template;
  };

  const toggleKey = (key: DataListKey): void => {
    const exists = activeKeys.includes(key);
    const next = exists ? activeKeys.filter((item) => item !== key) : [...activeKeys, key];
    if (onExpandedChange) {
      onExpandedChange(next);
      return;
    }
    setInternalKeys(next);
  };

  if (items.length === 0) {
    return <>{renderTextChildren(empty ?? null, styles.text)}</>;
  }

  return (
    <View role="list" style={[styles.list, style]} {...rest}>
      {items.map((item, index) => {
        const key = keyExtractor ? keyExtractor(item, index) : index;
        const expanded = renderExpanded ? activeKeys.includes(key) : false;
        return (
          <View key={key} role="listitem" style={[styles.item, itemStyle]}>
            {renderExpanded ? (
              <View style={styles.row}>
                <View style={styles.rowBody}>
                  {renderTextChildren(renderItem(item, index), styles.text)}
                </View>
                <Pressable
                  testID={`datalist-expand-${key}`}
                  accessibilityRole="button"
                  accessibilityLabel={expandLabel(key)}
                  accessibilityState={{ expanded }}
                  style={styles.expandButton}
                  onPress={() => toggleKey(key)}>
                  <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={18} />
                </Pressable>
              </View>
            ) : (
              renderTextChildren(renderItem(item, index), styles.text)
            )}
            {renderExpanded && expanded ? (
              <View testID={`datalist-expanded-${key}`} style={styles.expandedPanel}>
                {renderTextChildren(renderExpanded(item, index), styles.text)}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
