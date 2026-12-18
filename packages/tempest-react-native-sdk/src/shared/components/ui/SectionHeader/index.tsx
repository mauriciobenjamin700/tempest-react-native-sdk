import type { ReactNode } from 'react';
import { type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { createStyles } from './styles.module';

export type SectionHeaderLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type SectionHeaderAlign = 'start' | 'center';

/**
 * Props of {@link SectionHeader}. Same slots and switches as the web SDK.
 *
 * Platform divergences: `className` and the HTML attribute spread are replaced
 * by `style` and `testID`; `id` becomes the heading's `nativeID` (React Native
 * has no `useId`-driven `aria-labelledby` wiring, so the web `Section` wrapper
 * is not ported).
 */
export type SectionHeaderProps = {
  /** Heading text, announced as a header. */
  title?: ReactNode;
  /** Short label above the title (category, breadcrumbs). */
  eyebrow?: ReactNode;
  /** Supporting text rendered below the title. */
  description?: ReactNode;
  /** Trailing slot for buttons or menus. Text-like values are wrapped in a `Text`. */
  actions?: ReactNode;
  /** Heading level, semantics only (`aria-level` on web). Default `2`. */
  level?: SectionHeaderLevel;
  /** Horizontal alignment of the text block. Default `'start'`. */
  align?: SectionHeaderAlign;
  /** Native id of the heading element. */
  id?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * Header of a screen or of one section of it: eyebrow, title, description
 * and actions. Text-like `eyebrow` / `description` / `actions` (strings, numbers, arrays
 * mixing them) get the themed `Text`; React elements (a Badge as eyebrow) are
 * rendered as they are, never nested in a `Text`. The title gets `accessibilityRole="header"` so screen readers
 * can jump between headings; the level only changes semantics (`aria-level`
 * through react-native-web), never the look. Renders nothing when every slot
 * is empty.
 */
export function SectionHeader({
  title,
  eyebrow,
  description,
  actions,
  level = 2,
  align = 'start',
  id,
  style,
  testID,
}: SectionHeaderProps) {
  const styles = useStyles(createStyles);
  if (!title && !eyebrow && !description && !actions) return null;
  const centered = align === 'center';
  const headingProps = { 'aria-level': level };

  return (
    <View testID={testID} style={[styles.header, centered && styles.center, style]}>
      <View style={[styles.text, centered && styles.textCenter]}>
        {eyebrow
          ? renderTextChildren(eyebrow, (text) => <Text style={styles.eyebrow}>{text}</Text>)
          : null}
        {title ? (
          <Text
            nativeID={id}
            accessibilityRole="header"
            style={[styles.title, centered && styles.alignCenter]}
            {...headingProps}>
            {title}
          </Text>
        ) : null}
        {description
          ? renderTextChildren(description, (text) => (
              <Text style={[styles.description, centered && styles.alignCenter]}>{text}</Text>
            ))
          : null}
      </View>
      {actions ? (
        <View style={styles.actions}>
          {renderTextChildren(actions, (text) => (
            <Text style={styles.actionText}>{text}</Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}
