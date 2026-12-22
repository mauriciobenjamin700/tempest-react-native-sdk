import { Pressable, Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import {
  type DateRangePreset,
  PRESET_LABEL_KEYS,
  type RelativeRangePresetId,
} from './dateRangePresets';
import type { DateRangeText } from './dateRangeText';
import { createStyles } from './styles.module';

/** Props of {@link DateRangePresets}. */
export type DateRangePresetsProps = {
  presets: readonly DateRangePreset[];
  activeId: string | null;
  text: DateRangeText;
  onSelect: (preset: DateRangePreset) => void;
};

/** Shortcut chips row above the calendar grids of `DateRangePicker`. */
export function DateRangePresets({ presets, activeId, text, onSelect }: DateRangePresetsProps) {
  const styles = useStyles(createStyles);

  const labelOf = (item: DateRangePreset): string => {
    if (item.label) return item.label;
    const key = PRESET_LABEL_KEYS[item.id as RelativeRangePresetId];
    return key ? text.t(key) : item.id;
  };

  return (
    <View style={styles.presets} accessibilityLabel={text.t('tempest.dateRange.presets')}>
      {presets.map((item) => {
        const active = activeId === item.id;
        return (
          <Pressable
            key={item.id}
            testID={`date-range-preset-${item.id}`}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[styles.presetChip, active && styles.presetChipActive]}
            onPress={() => onSelect(item)}>
            <Text style={[styles.presetLabel, active && styles.presetLabelActive]}>
              {labelOf(item)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
