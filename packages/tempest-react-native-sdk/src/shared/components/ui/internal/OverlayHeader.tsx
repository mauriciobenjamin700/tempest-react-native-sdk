import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { OverlayCloseButton } from './OverlayCloseButton';

/** Props of {@link OverlayHeader}. */
export type OverlayHeaderProps = {
  title?: ReactNode;
  hideCloseButton?: boolean;
  closeLabel: string;
  onClose: () => void;
  closeTestID?: string;
};

/**
 * Header row of the SDK's Modal and Drawer: a heading (text content wrapped
 * in a `Text` with `role="heading"`) and the close button.
 *
 * Renders nothing when there is neither a title nor a close button, so a
 * bare dialog does not keep an empty bar on top, like the web SDK, which
 * only renders the `<header>` when one of them is present.
 */
export function OverlayHeader({
  title,
  hideCloseButton = false,
  closeLabel,
  onClose,
  closeTestID,
}: OverlayHeaderProps) {
  const theme = useTheme();
  const heading = renderTextChildren(title, (text) => (
    <Text
      role="heading"
      style={[theme.typography.heading, { color: theme.colors.text }, styles.title]}>
      {text}
    </Text>
  ));
  if (heading === null && hideCloseButton) {
    return null;
  }
  return (
    <View
      style={[
        styles.row,
        {
          gap: theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          paddingTop: theme.spacing.lg,
          paddingBottom: theme.spacing.sm,
        },
      ]}>
      <View style={styles.title}>{heading}</View>
      {hideCloseButton ? null : (
        <OverlayCloseButton label={closeLabel} onPress={onClose} testID={closeTestID} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flex: 1,
  },
});
