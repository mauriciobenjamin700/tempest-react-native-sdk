import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, type ScrollViewInstance, Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { useRovingOptions } from '../internal/useRovingOptions';
import { createStyles } from './styles.module';

/** One option of a {@link TimeColumn}. */
export type TimeCell<T extends string | number> = {
  value: T;
  text: string;
};

/** Props of {@link TimeColumn}. */
export type TimeColumnProps<T extends string | number> = {
  label: string;
  /** Accessibility hint of the group (the field error, else its helper text). */
  hint?: string;
  cells: TimeCell<T>[];
  selected: T | null;
  disabled: boolean;
  onSelect: (value: T) => void;
};

const SCROLL_CONTEXT_PADDING = 40;

/**
 * One scrollable spinner column of `TimePicker`. It is a `radiogroup` of
 * `radio` cells — React Native has no `listbox`/`option` roles, and radio is
 * what TalkBack/VoiceOver announce for a one-of-many choice. The selected
 * cell is scrolled into view on mount and whenever it changes using its
 * measured `onLayout` offset.
 *
 * @returns The column.
 */
export function TimeColumn<T extends string | number>({
  label,
  hint,
  cells,
  selected,
  disabled,
  onSelect,
}: TimeColumnProps<T>) {
  const styles = useStyles(createStyles);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef(new Map<number, number>());
  const selectedIndex = cells.findIndex((cell) => cell.value === selected);

  const getOptionProps = useRovingOptions({
    count: cells.length,
    selectedIndex,
    isDisabled: () => disabled,
    selectOnArrow: true,
    onSelect: (index) => {
      const cell = cells[index];
      if (cell) onSelect(cell.value);
    },
  });

  useEffect(() => {
    if (selectedIndex < 0) return;
    const y = offsets.current.get(selectedIndex);
    if (y !== undefined) {
      scrollRef.current?.scrollTo({
        y: Math.max(0, y - SCROLL_CONTEXT_PADDING),
        animated: false,
      });
    }
  }, [selectedIndex]);

  const storeOffset = (index: number, y: number): void => {
    offsets.current.set(index, y);
    if (index === selectedIndex) {
      scrollRef.current?.scrollTo({
        y: Math.max(0, y - SCROLL_CONTEXT_PADDING),
        animated: false,
      });
    }
  };

  return (
    <View role="radiogroup" accessibilityLabel={label} accessibilityHint={hint} style={styles.column}>
      <ScrollView
        ref={scrollRef}
        nestedScrollEnabled
        contentContainerStyle={styles.columnContent}
        showsVerticalScrollIndicator={false}>
        {cells.map((cell, index) => {
          const active = cell.value === selected;
          return (
            <Pressable
              key={cell.value}
              {...getOptionProps(index)}
              role="radio"
              aria-checked={active}
              accessibilityLabel={cell.text}
              accessibilityState={{ checked: active, disabled }}
              disabled={disabled}
              onPress={() => onSelect(cell.value)}
              onLayout={(event) => storeOffset(index, event.nativeEvent.layout.y)}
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
