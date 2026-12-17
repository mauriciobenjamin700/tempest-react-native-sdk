import { useState } from 'react';
import {
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
  type GestureResponderEvent,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';

import { useTheme } from '../../../hooks/useTheme';

/** Props of {@link MediaSeekBar}. */
export type MediaSeekBarProps = {
  value: number;
  max: number;
  step: number;
  label: string;
  valueText: string;
  disabled?: boolean;
  onSeek: (value: number) => void;
};

/**
 * Seek track shared by `AudioPlayer` and `VideoPlayer`, the native stand-in
 * for the bare `<input type="range">` of the web SDK (React Native has no
 * built-in slider). A tap seeks to the touched position; assistive
 * technologies get an `adjustable` control (`slider` on web) whose increment
 * and decrement actions move by `step`.
 */
export function MediaSeekBar({ value, max, step, label, valueText, disabled, onSeek }: MediaSeekBarProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const enabled = !disabled && max > 0;
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const clamp = (next: number): number => Math.min(max, Math.max(0, next));

  const handlePress = (event: GestureResponderEvent): void => {
    if (!enabled || width <= 0) {
      return;
    }
    onSeek(clamp((event.nativeEvent.locationX / width) * max));
  };

  const handleAction = (event: AccessibilityActionEvent): void => {
    if (!enabled) {
      return;
    }
    const delta = event.nativeEvent.actionName === 'increment' ? step : -step;
    onSeek(clamp(value + delta));
  };

  return (
    <Pressable
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !enabled }}
      accessibilityValue={{ min: 0, max: Math.round(max), now: Math.round(value), text: valueText }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={handleAction}
      disabled={!enabled}
      onPress={handlePress}
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      hitSlop={{ top: 12, bottom: 12 }}
      style={[styles.track, { backgroundColor: theme.colors.border }, !enabled && styles.disabled]}>
      <View
        pointerEvents="none"
        style={[styles.fill, { width: `${ratio * 100}%`, backgroundColor: theme.colors.accent }]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  fill: {
    height: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
});
