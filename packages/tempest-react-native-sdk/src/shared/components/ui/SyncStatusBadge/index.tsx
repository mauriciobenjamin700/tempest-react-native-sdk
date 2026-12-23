import { useCallback, useSyncExternalStore } from 'react';
import { type StyleProp, Text, View, type ViewProps, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';

import { createStyles } from './styles.module';
import { SYNC_TONE_COLOR, SyncStatusIcon } from './SyncStatusIcon';
import {
  SYNC_STATUS_LABELS,
  type SyncStatusBadgeSource,
  type SyncStatusBadgeTone,
  syncToneFromState,
} from './types';

export type { SyncStatusBadgeSource, SyncStatusBadgeState, SyncStatusBadgeTone } from './types';

/**
 * Props of {@link SyncStatusBadge}. Mirrors the web SDK `SyncStatusBadgeProps`.
 *
 * Platform divergences: `sync` accepts any {@link SyncStatusBadgeSource}, a
 * structural superset of the web `SyncStatusSource`: an engine from
 * `createOfflineSync` (`/offline`) fits, and so does an app store whose
 * `phase` is any string; `SyncStatusBadgeTone` is an alias of `SyncTone`
 * (`/offline`), kept under its own name for source compatibility; HTML span
 * attributes become `ViewProps`, `className` becomes `style`, `title` is
 * dropped (the label is the accessible name); label defaults are fixed PT-BR.
 */
export type SyncStatusBadgeProps = Omit<ViewProps, 'style' | 'children'> & {
  /** The dominant tone. Ignored when `sync` is passed. Default `"idle"`. */
  tone?: SyncStatusBadgeTone;
  /** Engine to observe; when set, `tone` and `pending` come from it. */
  sync?: SyncStatusBadgeSource;
  /** Number of queued mutations, shown when `> 0` on `pending`/`error`. */
  pending?: number;
  /** Override the per-tone label text. */
  labels?: Partial<Record<SyncStatusBadgeTone, string>>;
  /** Show the pending count next to the label. Default `true`. */
  showPending?: boolean;
  /** Render only the icon; the label stays the accessible name. Default `false`. */
  iconOnly?: boolean;
  style?: StyleProp<ViewStyle>;
};

type PresentationalProps = Omit<SyncStatusBadgeProps, 'sync'>;

function PresentationalBadge({
  tone = 'idle',
  pending = 0,
  labels,
  showPending = true,
  iconOnly = false,
  style,
  ...rest
}: PresentationalProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const label = labels?.[tone] ?? SYNC_STATUS_LABELS[tone];
  const showCount = showPending && pending > 0 && (tone === 'pending' || tone === 'error');
  const color = theme.colors[SYNC_TONE_COLOR[tone]];

  return (
    <View
      role="status"
      aria-live="polite"
      accessibilityLiveRegion="polite"
      accessible
      aria-label={showCount ? `${label}, ${pending}` : label}
      {...rest}
      style={[styles.badge, styles[`tone_${tone}`], style]}>
      <SyncStatusIcon tone={tone} />
      {iconOnly ? null : <Text style={[styles.label, { color }]}>{label}</Text>}
      {showCount ? <Text style={[styles.count, { color }]}>{pending}</Text> : null}
    </View>
  );
}

function ConnectedBadge({ sync, ...rest }: PresentationalProps & { sync: SyncStatusBadgeSource }) {
  const subscribe = useCallback((listener: () => void) => sync.subscribe(listener), [sync]);
  const getSnapshot = useCallback(() => sync.getState(), [sync]);
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return <PresentationalBadge {...rest} tone={syncToneFromState(state)} pending={state.pending} />;
}

/**
 * Compact pill with the offline-sync status: a tone-colored icon, a label and
 * an optional pending count, as a polite `role="status"` region.
 *
 * Pass `sync` to observe an engine (`getState` + `subscribe`), or `tone`
 * (+ `pending`) to keep it presentational.
 *
 * @example
 * <SyncStatusBadge tone="pending" pending={3} />
 * <SyncStatusBadge sync={notesSync} />
 */
export function SyncStatusBadge({ sync, ...rest }: SyncStatusBadgeProps) {
  if (sync) return <ConnectedBadge sync={sync} {...rest} />;
  return <PresentationalBadge {...rest} />;
}
