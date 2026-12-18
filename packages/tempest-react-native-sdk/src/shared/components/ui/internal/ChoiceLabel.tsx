import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { ThemedText } from '../ThemedText';

/** Props of {@link ChoiceLabel}. */
export type ChoiceLabelProps = {
  /** Main text or node. Text-like values are rendered with the themed body style. */
  label?: ReactNode;
  /** Secondary text or node rendered under the label in a muted tone. */
  description?: ReactNode;
};

/**
 * Label/description column shared by Checkbox, Radio and Switch, matching the
 * `labelWrap` block of the web SDK. Renders nothing when both are empty;
 * text-like values (strings, numbers, arrays mixing them) are wrapped in a
 * themed `Text`, React elements are rendered as given.
 *
 * @param props - {@link ChoiceLabelProps}.
 * @returns The label column, or `null`.
 */
export function ChoiceLabel({ label, description }: ChoiceLabelProps) {
  const theme = useTheme();

  if (!label && !description) {
    return null;
  }

  return (
    <View style={[styles.column, { gap: theme.spacing.xs / 2 }]}>
      {renderTextChildren(label, (text) => (
        <ThemedText type="small">{text}</ThemedText>
      ))}
      {renderTextChildren(description, (text) => (
        <ThemedText type="caption" themeColor="textSecondary">
          {text}
        </ThemedText>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    flexShrink: 1,
  },
});
