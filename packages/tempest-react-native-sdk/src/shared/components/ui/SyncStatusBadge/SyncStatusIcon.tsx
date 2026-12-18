import { Animated } from 'react-native';

import { useTheme } from '../../../hooks/useTheme';
import type { ThemeColor } from '../../../../styles/theme';

import { LINE_ICONS, LineIcon } from '../internal/LineIcon';
import { useSpinnerRotation } from '../Spinner/useSpinnerRotation';
import type { SyncStatusBadgeTone } from './types';

const ICONS: Record<SyncStatusBadgeTone, readonly string[]> = {
  idle: LINE_ICONS.check,
  syncing: LINE_ICONS.refresh,
  pending: LINE_ICONS.upload,
  offline: LINE_ICONS.cloudOff,
  error: LINE_ICONS.alert,
};

/** Text/icon color token per tone. */
export const SYNC_TONE_COLOR: Record<SyncStatusBadgeTone, ThemeColor> = {
  idle: 'success',
  syncing: 'accent',
  pending: 'warning',
  offline: 'textSecondary',
  error: 'danger',
};

function SpinningIcon({ color }: { color: string }) {
  const rotation = useSpinnerRotation();
  return (
    <Animated.View style={rotation}>
      <LineIcon paths={ICONS.syncing} size={14} color={color} />
    </Animated.View>
  );
}

/** Tone icon of a {@link SyncStatusBadge}; the syncing one spins (slower under reduced motion). */
export function SyncStatusIcon({ tone }: { tone: SyncStatusBadgeTone }) {
  const theme = useTheme();
  const color = theme.colors[SYNC_TONE_COLOR[tone]];
  if (tone === 'syncing') return <SpinningIcon color={color} />;
  return <LineIcon paths={ICONS[tone]} size={14} color={color} />;
}
