import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren, textOf } from '../../../utils/renderTextChildren';

import { Checkbox } from '../Checkbox';
import { Input } from '../Input';
import { createStyles } from './styles.module';
import {
  fillTemplate,
  movableIds,
  searchTextOf,
  type TransferItem,
  type TransferSide,
  type TransferStrings,
} from './transferState';

/** Props of the internal {@link TransferPane}. */
export type TransferPaneProps = {
  side: TransferSide;
  title: ReactNode;
  total: number;
  shown: TransferItem[];
  checked: ReadonlySet<string>;
  query: string;
  withSearch: boolean;
  disabled: boolean;
  height: number;
  strings: TransferStrings;
  renderItem?: (item: TransferItem, side: TransferSide) => ReactNode;
  onQuery: (query: string) => void;
  onToggle: (id: string) => void;
  onToggleAll: (ids: string[], allChecked: boolean) => void;
  onMoveOne: (id: string) => void;
};

/**
 * One pane: a select-all checkbox with the title, the checked count, an
 * optional search box and the rows. A long press on a row moves it to the
 * other pane, the touch counterpart of the web double-click.
 */
export function TransferPane(props: TransferPaneProps) {
  const styles = useStyles(createStyles);
  const { side, title, shown, checked, strings, disabled } = props;
  const movable = movableIds(shown);
  const checkedHere = movable.filter((id) => checked.has(id));
  const allChecked = movable.length > 0 && checkedHere.length === movable.length;
  const titleText = textOf(title) ?? side;

  return (
    <View role="region" aria-label={titleText} style={styles.pane}>
      <View style={styles.paneHeader}>
        <Checkbox
          checked={allChecked}
          indeterminate={checkedHere.length > 0 && !allChecked}
          disabled={disabled || movable.length === 0}
          accessibilityLabel={titleText}
          onChange={() => props.onToggleAll(movable, allChecked)}
        />
        <View style={styles.titleCell}>{renderTextChildren(title, styles.title)}</View>
        {renderTextChildren(
          fillTemplate(strings.selected, { count: checkedHere.length, total: props.total }),
          styles.count
        )}
      </View>
      {props.withSearch ? (
        <Input
          value={props.query}
          placeholder={strings.search}
          accessibilityLabel={`${strings.search}: ${titleText}`}
          onChangeText={props.onQuery}
        />
      ) : null}
      <ScrollView role="list" nestedScrollEnabled style={{ height: props.height }}>
        {shown.length === 0 ? (
          renderTextChildren(props.query ? strings.noMatches : strings.empty, styles.empty)
        ) : (
          shown.map((item) => (
            <View key={item.id} role="listitem" style={styles.row}>
              <Checkbox
                checked={checked.has(item.id)}
                disabled={disabled || item.disabled}
                label={props.renderItem ? props.renderItem(item, side) : item.label}
                accessibilityLabel={searchTextOf(item) || undefined}
                onChange={() => props.onToggle(item.id)}
                onLongPress={() => props.onMoveOne(item.id)}
              />
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}
