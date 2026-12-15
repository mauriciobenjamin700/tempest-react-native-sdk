import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/shared/hooks';

import { ThemedText } from '../ThemedText';

/** Props of {@link ChoiceLabel}. */
export type ChoiceLabelProps = {
  /** Main text or node. Strings are rendered with the themed body style. */
  label?: ReactNode;
  /** Secondary text or node rendered under the label in a muted tone. */
  description?: ReactNode;
};

/**
 * Label/description column shared by Checkbox, Radio and Switch, matching the
 * `labelWrap` block of the web SDK. Renders nothing when both are empty;
 * non-string nodes are rendered as given.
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
      {typeof label === 'string' ? (
        <ThemedText type="small">{label}</ThemedText>
      ) : (
        label
      )}
      {typeof description === 'string' ? (
        <ThemedText type="caption" themeColor="textSecondary">
          {description}
        </ThemedText>
      ) : (
        description
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    flexShrink: 1,
  },
});
