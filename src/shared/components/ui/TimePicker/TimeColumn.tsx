import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, type ScrollViewInstance, Text, View } from 'react-native';

import { useStyles } from '@/shared/hooks';

import { createStyles } from './styles.module';

/** One option of a {@link TimeColumn}. */
export type TimeCell<T extends string | number> = {
  value: T;
  text: string;
};

/** Props of {@link TimeColumn}. */
export type TimeColumnProps<T extends string | number> = {
  label: string;
  cells: TimeCell<T>[];
  selected: T | null;
  disabled: boolean;
  onSelect: (value: T) => void;
};

const CELL_HEIGHT = 42;

/**
 * One scrollable spinner column of `TimePicker`. It is a `radiogroup` of
 * `radio` cells — React Native has no `listbox`/`option` roles, and radio is
 * what TalkBack/VoiceOver announce for a one-of-many choice. The selected
 * cell is scrolled into view on mount and whenever it changes.
 *
 * @returns The column.
 */
export function TimeColumn<T extends string | number>({
  label,
  cells,
  selected,
  disabled,
  onSelect,
}: TimeColumnProps<T>) {
  const styles = useStyles(createStyles);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const selectedIndex = cells.findIndex((cell) => cell.value === selected);

  useEffect(() => {
    if (selectedIndex < 0) return;
    scrollRef.current?.scrollTo({
      y: Math.max(0, (selectedIndex - 1) * CELL_HEIGHT),
      animated: false,
    });
  }, [selectedIndex]);

  return (
    <View role="radiogroup" accessibilityLabel={label} style={styles.column}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.columnContent}
        showsVerticalScrollIndicator={false}>
        {cells.map((cell) => {
          const active = cell.value === selected;
          return (
            <Pressable
              key={cell.value}
              role="radio"
              accessibilityLabel={cell.text}
              accessibilityState={{ checked: active, disabled }}
              disabled={disabled}
              onPress={() => onSelect(cell.value)}
              style={({ pressed }) => [
                styles.cell,
                pressed && styles.cellPressed,
                active && styles.cellActive,
              ]}>
              <Text style={[styles.cellText, active && styles.cellTextActive]}>
                {cell.text}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
