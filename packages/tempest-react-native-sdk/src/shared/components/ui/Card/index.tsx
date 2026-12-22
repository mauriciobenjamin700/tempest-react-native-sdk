import type { PropsWithChildren, ReactNode } from 'react';
import { type StyleProp, View, type ViewProps, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';

/** Surface of a {@link Card}: `elevated` (shadow), `subtle` (tinted, no border), `outlined` (border only). */
export type CardVariant = 'elevated' | 'subtle' | 'outlined';
/** Inner padding step of a {@link Card}. */
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

/**
 * Props of {@link Card}. `title`, `actions` and `footer` follow the web SDK
 * `CardProps`.
 *
 * Platform divergences: `className` → `style`; `variant` and `padding` are
 * the native look controls (the web has `elevation` and `flush`;
 * `padding="none"` is the web `flush`); `interactive` is not ported, wrap
 * the card in a `Pressable` instead.
 */
export type CardProps = PropsWithChildren<
  Omit<ViewProps, 'style'> & {
    /** Surface style. Default `'elevated'`. */
    variant?: CardVariant;
    /** Inner padding. Default `'md'`. */
    padding?: CardPadding;
    /** Header title. Text renders as a `header`-role `Text`; any other node as given. */
    title?: ReactNode;
    /** Header actions, on the title's row at the end; they wrap under a long title. */
    actions?: ReactNode;
    /** Actions row at the bottom, aligned to the end, above a divider line. */
    footer?: ReactNode;
    style?: StyleProp<ViewStyle>;
  }
>;

/**
 * Rounded surface that groups related content. With `title`, `actions` or
 * `footer` it gets a header and/or footer separated by divider lines, and
 * the padding moves into each section (header, body, footer) so the lines
 * reach the card edges, as in the web SDK.
 *
 * @example
 * <Card title="Pedidos" actions={<Button label="Ver todos" variant="ghost" size="sm" />}>
 *   <OrderList />
 * </Card>
 */
export function Card({
  children,
  variant = 'elevated',
  padding = 'md',
  title,
  actions,
  footer,
  style,
  testID,
  ...rest
}: CardProps) {
  const styles = useStyles(createStyles);
  const hasHeader = Boolean(title || actions);
  const sectioned = hasHeader || Boolean(footer);
  const inset = styles[`inset_${padding}`];

  return (
    <View
      testID={testID}
      style={[
        styles.base,
        styles[`variant_${variant}`],
        sectioned ? styles.padding_none : styles[`padding_${padding}`],
        style,
      ]}
      {...rest}>
      {hasHeader ? (
        <View style={[styles.header, inset]}>
          <View style={styles.titleSlot}>
            {renderTextChildren(title, (text) => (
              <ThemedText type="default" accessibilityRole="header" style={styles.title}>
                {text}
              </ThemedText>
            ))}
          </View>
          {actions ? <View style={styles.actions}>{actions}</View> : null}
        </View>
      ) : null}
      {sectioned ? (
        <View testID={testID ? `${testID}-body` : undefined} style={styles[`padding_${padding}`]}>
          {children}
        </View>
      ) : (
        children
      )}
      {footer ? <View style={[styles.footer, inset]}>{renderTextChildren(footer)}</View> : null}
    </View>
  );
}
