import { type ReactNode, useState } from 'react';
import {
  Pressable,
  type StyleProp,
  Text,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '@/shared/hooks';

import { createStyles } from './styles.module';

/**
 * Props of {@link TruncateText}. Same `lines` + `children` API as the web SDK.
 *
 * Platform divergences: the CSS line-clamp becomes `Text.numberOfLines`, so
 * `children` must be text content (strings or nested `Text`); `className`
 * becomes `style` / `textStyle`. Additive native-only props: `expandable` and
 * its controlled/uncontrolled state, since a touch screen has no hover
 * tooltip to reveal the clamped text.
 */
export type TruncateTextProps = {
  /** Maximum number of lines before clamping. Default `1`. */
  lines?: number;
  /** Text content to clamp. */
  children: ReactNode;
  /** Shows a "ver mais / ver menos" toggle under the text. Default `false`. */
  expandable?: boolean;
  /** Controlled expanded state. */
  expanded?: boolean;
  /** Uncontrolled initial expanded state. Default `false`. */
  defaultExpanded?: boolean;
  /** Called with the next expanded state when the toggle is pressed. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Toggle label while clamped. Default `'Ver mais'`. */
  expandLabel?: string;
  /** Toggle label while expanded. Default `'Ver menos'`. */
  collapseLabel?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  testID?: string;
};

/**
 * Clamps text to `lines` lines with a trailing ellipsis. With `expandable`
 * a link-styled toggle (`accessibilityRole="button"`,
 * `accessibilityState.expanded`) shows the full text and back.
 */
export function TruncateText({
  lines = 1,
  children,
  expandable = false,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  expandLabel = 'Ver mais',
  collapseLabel = 'Ver menos',
  style,
  textStyle,
  testID,
}: TruncateTextProps) {
  const styles = useStyles(createStyles);
  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
  const isExpanded = expandable && (expanded ?? internalExpanded);

  const toggle = () => {
    const next = !isExpanded;
    if (expanded === undefined) setInternalExpanded(next);
    onExpandedChange?.(next);
  };

  return (
    <View testID={testID} style={[styles.container, style]}>
      <Text
        testID={testID ? `${testID}-text` : undefined}
        numberOfLines={isExpanded ? undefined : lines}
        ellipsizeMode="tail"
        style={[styles.text, textStyle]}>
        {children}
      </Text>
      {expandable ? (
        <Pressable
          testID={testID ? `${testID}-toggle` : undefined}
          accessibilityRole="button"
          accessibilityState={{ expanded: isExpanded }}
          hitSlop={8}
          onPress={toggle}
          style={({ pressed }) => [styles.toggle, pressed && styles.togglePressed]}>
          <Text style={styles.toggleLabel}>{isExpanded ? collapseLabel : expandLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
