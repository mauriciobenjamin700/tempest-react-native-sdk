import { type ReactNode, useState } from 'react';
import {
  Platform,
  Pressable,
  type StyleProp,
  Text,
  type TextLayoutEvent,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { TRUNCATE_TEXT_MESSAGES } from '../../../../services/i18n/messages/truncateText';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { createStyles } from './styles.module';

/**
 * Props of {@link TruncateText}. Same `lines` + `children` API as the web SDK.
 *
 * Platform divergences: the CSS line-clamp becomes `Text.numberOfLines`, so
 * `children` must be text content (strings or nested `Text`); `className`
 * becomes `style` / `textStyle`. Additive native-only props: `expandable` and
 * its controlled/uncontrolled state, the toggle labels and `locale`, since a touch screen has no hover
 * tooltip to reveal the clamped text.
 */
export type TruncateTextProps = {
  /** Maximum number of lines before clamping. Default `1`. */
  lines?: number;
  /** Text content to clamp. */
  children: ReactNode;
  /** Shows a "see more / see less" toggle under the text. Default `false`. */
  expandable?: boolean;
  /** Controlled expanded state. */
  expanded?: boolean;
  /** Uncontrolled initial expanded state. Default `false`. */
  defaultExpanded?: boolean;
  /** Called with the next expanded state when the toggle is pressed. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Toggle label while clamped. Default: `tempest.truncateText.expand`. */
  expandLabel?: string;
  /** Toggle label while expanded. Default: `tempest.truncateText.collapse`. */
  collapseLabel?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  testID?: string;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};

/**
 * Clamps text to `lines` lines with a trailing ellipsis. With `expandable`
 * a link-styled toggle (`accessibilityRole="button"`, `aria-expanded`) shows
 * the full text and back, but only when
 * the text actually overflows `lines`. Overflow is measured on native by an
 * invisible, unclamped copy of the text laid out at the same width (the
 * clamped `Text` cannot tell "exactly `lines` lines" from "cut off", since
 * Android reports the clamped line count). Until that first measurement
 * arrives the toggle stays hidden, so text that fits never flashes a
 * "Ver mais" that disappears a frame later. react-native-web has no
 * `onTextLayout`, so there the toggle stays visible.
 */
export function TruncateText({
  lines = 1,
  children,
  expandable = false,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  expandLabel,
  collapseLabel,
  style,
  textStyle,
  testID,
  locale,
}: TruncateTextProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(TRUNCATE_TEXT_MESSAGES, locale);
  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
  const [measuredLines, setMeasuredLines] = useState<number | undefined>(undefined);
  const isExpanded = expandable && (expanded ?? internalExpanded);
  const measure = expandable && Platform.OS !== 'web';
  const overflows = measure
    ? measuredLines !== undefined && measuredLines > lines
    : true;

  const onMeasure = (event: TextLayoutEvent) =>
    setMeasuredLines(event.nativeEvent.lines.length);

  const toggle = () => {
    const next = !isExpanded;
    if (expanded === undefined) setInternalExpanded(next);
    onExpandedChange?.(next);
  };

  return (
    <View testID={testID} style={[styles.container, style]}>
      <View>
        <Text
          testID={testID ? `${testID}-text` : undefined}
          numberOfLines={isExpanded ? undefined : lines}
          ellipsizeMode="tail"
          style={[styles.text, textStyle]}>
          {children}
        </Text>
        {measure ? (
          <Text
            testID={testID ? `${testID}-measure` : undefined}
            aria-hidden
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            onTextLayout={onMeasure}
            style={[styles.text, textStyle, styles.measure]}>
            {children}
          </Text>
        ) : null}
      </View>
      {expandable && overflows ? (
        <Pressable
          testID={testID ? `${testID}-toggle` : undefined}
          accessibilityRole="button"
          aria-expanded={isExpanded}
          hitSlop={8}
          onPress={toggle}
          style={({ pressed }) => [styles.toggle, pressed && styles.togglePressed]}>
          <Text style={styles.toggleLabel}>{isExpanded
              ? (collapseLabel ?? text.t('tempest.truncateText.collapse'))
              : (expandLabel ?? text.t('tempest.truncateText.expand'))}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
