import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewProps, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { createStyles } from './styles.module';

/** One term/description pair of a {@link DescriptionList}. */
export type DescriptionListItem = {
  /** The key/label. Text is wrapped in a themed `Text`. */
  term: ReactNode;
  /** The value. Text is wrapped in a themed `Text`. */
  description: ReactNode;
};

/**
 * Props of {@link DescriptionList}. Mirrors the web SDK `DescriptionListProps`;
 * `className` and the `<dl>` attributes become `style` plus `ViewProps`.
 */
export type DescriptionListProps = Omit<ViewProps, 'style' | 'children'> & {
  /** Term/description pairs, one row each. */
  items: DescriptionListItem[];
  style?: StyleProp<ViewStyle>;
};

/**
 * Key/value list of term/description pairs, styled with theme tokens.
 *
 * React Native has no `<dl>`, so each pair is a `role="listitem"` row inside a
 * `role="list"`, and the term carries `role="term"` so a screen reader still
 * reads "term, value" in order.
 *
 * @example
 * <DescriptionList items={[{ term: 'CPF', description: '123.456.789-00' }]} />
 */
export function DescriptionList({ items, style, ...rest }: DescriptionListProps) {
  const styles = useStyles(createStyles);

  return (
    <View role="list" style={[styles.list, style]} {...rest}>
      {items.map((item, index) => (
        <View key={index} role="listitem" style={[styles.row, index > 0 && styles.divided]}>
          <View role="term" style={styles.termCell}>
            {renderTextChildren(item.term, styles.term)}
          </View>
          <View style={styles.descriptionCell}>
            {renderTextChildren(item.description, styles.description)}
          </View>
        </View>
      ))}
    </View>
  );
}
