import { Pressable, Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { createStyles } from './styles.module';

/** Props of the internal {@link OptionPills}. */
export type OptionPillsProps = {
  /** Accessible name of the group (the web `<select>` label). */
  label: string;
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
};

/**
 * Single choice rendered as wrapping pills, the native stand-in for the web
 * `<select>`: every option is visible and one tap away, with `radiogroup` /
 * `radio` semantics for screen readers.
 */
export function OptionPills({ label, options, value, onChange }: OptionPillsProps) {
  const styles = useStyles(createStyles);

  return (
    <View role="radiogroup" aria-label={label} style={styles.pills}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(option.value)}
            style={[styles.pill, selected && styles.pillSelected]}>
            <Text style={[styles.pillText, selected && styles.pillTextSelected]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
