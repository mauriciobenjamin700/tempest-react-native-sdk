import type { ReactNode } from 'react';
import {
  type StyleProp,
  Text,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { createStyles } from './styles.module';
import { TransferControls } from './TransferControls';
import { TransferPane } from './TransferPane';
import {
  movableIds,
  type TransferItem,
  type TransferSide,
  transferStrings,
} from './transferState';
import { useTransferState } from './useTransferState';

export type { TransferItem, TransferSide } from './transferState';

/**
 * Props of {@link Transfer}. Mirrors the web SDK `TransferProps`.
 *
 * Platform divergences: `height` is a number in dp (default `256`, the web
 * `16rem`), `locale` defaults to `"pt-BR"` because the native SDK has no
 * `I18nProvider`, and `className` becomes `style`.
 */
export type TransferProps = Omit<ViewProps, 'style' | 'children'> & {
  /** The whole catalogue. Both panes are derived from it. */
  items: readonly TransferItem[];
  /** Ids on the target side. Controlled. */
  value: readonly string[];
  /** Next value, always in catalogue order. */
  onChange: (value: string[]) => void;
  /** Heading of the source pane. Default `"Disponíveis"`. */
  sourceTitle?: ReactNode;
  /** Heading of the target pane. Default `"Selecionados"`. */
  targetTitle?: ReactNode;
  /** Show a search box above each pane. Default `true` past 8 items. */
  searchable?: boolean;
  /** Custom row body. Gets the item and which side it is on. */
  renderItem?: (item: TransferItem, side: TransferSide) => ReactNode;
  /** Locale for labels. Default `"pt-BR"`. */
  locale?: 'pt-BR' | 'en';
  /** Height of each pane's scroll area, in dp. */
  height?: number;
  /** Block every move. */
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Two panes and move controls: pick a subset out of a catalogue. Controlled
 * on the ids of the target side only; the panes are derived every render.
 *
 * The panes are stacked (source above target) because two side-by-side
 * lists do not fit a phone, so the move buttons point down/up. Every control
 * acts on what the filter shows. A long press moves one row (the web
 * double-click). Moves are announced through a polite live region on Android
 * and web and `announceForAccessibility` on iOS.
 *
 * @example
 * <Transfer items={allRoles} value={roles} onChange={setRoles} sourceTitle="Papéis disponíveis" />
 */
export function Transfer({
  items,
  value,
  onChange,
  sourceTitle,
  targetTitle,
  searchable,
  renderItem,
  locale = 'pt-BR',
  height = 256,
  disabled = false,
  style,
  ...rest
}: TransferProps) {
  const styles = useStyles(createStyles);
  const strings = transferStrings(locale);
  const state = useTransferState({ items, value, onChange, searchable, disabled, strings });
  const { visible, checkedOn, move } = state;

  const pane = (side: TransferSide, title: ReactNode) => (
    <TransferPane
      side={side}
      title={title}
      total={state.sides[side].length}
      shown={visible[side]}
      checked={state.checked}
      query={state.queries[side]}
      withSearch={state.withSearch}
      disabled={disabled}
      height={height}
      strings={strings}
      renderItem={renderItem}
      onQuery={(query) => state.setQuery(side, query)}
      onToggle={state.toggle}
      onToggleAll={state.toggleAll}
      onMoveOne={(id) => move([id], side === 'source' ? 'target' : 'source')}
    />
  );

  return (
    <View style={[styles.wrapper, style]} {...rest}>
      {pane('source', sourceTitle ?? strings.sourceTitle)}
      <TransferControls
        strings={strings}
        canAllToTarget={!disabled && movableIds(visible.source).length > 0}
        canToTarget={!disabled && checkedOn('source').length > 0}
        canToSource={!disabled && checkedOn('target').length > 0}
        canAllToSource={!disabled && movableIds(visible.target).length > 0}
        onAllToTarget={() => move(movableIds(visible.source), 'target')}
        onToTarget={() => move(checkedOn('source'), 'target')}
        onToSource={() => move(checkedOn('target'), 'source')}
        onAllToSource={() => move(movableIds(visible.target), 'source')}
      />
      {pane('target', targetTitle ?? strings.targetTitle)}
      <Text accessibilityLiveRegion="polite" role="status" style={styles.liveRegion}>
        {state.announcement}
      </Text>
    </View>
  );
}
