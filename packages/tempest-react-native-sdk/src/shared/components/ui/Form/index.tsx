import { Children, type ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { ThemedText } from '../ThemedText';
import { arrangeFormChildren, formTextSafe, resolveFormColumns, resolveFormGap, type FormActionsAlign, type FormLayout } from './layout';
import { createStyles } from './styles.module';

export type { FormActionsAlign, FormLayout } from './layout';

interface LayoutProps {
  /** `stack` (default), `inline` (wrapping row) or `grid` (`columns` equal cells). */
  layout?: FormLayout;
  /** Grid columns. Default `2`. A CSS template string is not supported on native. */
  columns?: number | string;
  /** Gap: a number is a 4px step (default `4` -> 16px); a string is pixels. */
  gap?: number | string;
}

export type FormProps = ViewProps & LayoutProps;

/**
 * Form wrapper with a layout variant. Divergence from the web SDK: React
 * Native has no `<form>` element nor submit event, so there is no `onSubmit`;
 * call `form.handleSubmit(save)` from the submit button's `onPress`. Exposed
 * with `role="form"`.
 */
export function Form({ layout = 'stack', columns, gap, style, children, ...rest }: FormProps) {
  const styles = useStyles(createStyles);
  const arranged = arrangeFormChildren(children, layout, resolveFormGap(gap, 4), resolveFormColumns(columns));
  return (
    <View role="form" style={[styles[layout], arranged.style, style]} {...rest}>
      {arranged.content}
    </View>
  );
}

export type FormSectionProps = ViewProps &
  LayoutProps & {
    title?: ReactNode;
    description?: ReactNode;
  };

/** Titled group of fields with its own layout. */
export function FormSection({
  title,
  description,
  layout = 'stack',
  columns,
  gap,
  style,
  children,
  ...rest
}: FormSectionProps) {
  const styles = useStyles(createStyles);
  const arranged = arrangeFormChildren(children, layout, resolveFormGap(gap, 4), resolveFormColumns(columns));
  return (
    <View style={[styles.section, style]} {...rest}>
      {title || description ? (
        <View style={styles.sectionHeader}>
          {renderTextChildren(title, (text) => (
            <ThemedText type="subtitle" role="heading">
              {text}
            </ThemedText>
          ))}
          {renderTextChildren(description, (text) => (
            <ThemedText type="small" themeColor="textMuted">
              {text}
            </ThemedText>
          ))}
        </View>
      ) : null}
      <View style={[styles[layout], arranged.style]}>{arranged.content}</View>
    </View>
  );
}

export type FormRowProps = ViewProps & {
  /** Gap between items: 4px step (default `3` -> 12px) or pixels as a string. */
  gap?: number | string;
};

/** Forces a horizontal row of equal-width fields. */
export function FormRow({ gap, style, children, ...rest }: FormRowProps) {
  const styles = useStyles(createStyles);
  return (
    <View style={[styles.row, { gap: resolveFormGap(gap, 3) }, style]} {...rest}>
      {Children.toArray(children).map((child, index) => (
        <View key={index} style={styles.rowItem}>
          {formTextSafe(child)}
        </View>
      ))}
    </View>
  );
}

export type FormActionsProps = ViewProps & {
  /** Horizontal alignment. Default `end`. */
  align?: FormActionsAlign;
  /** Gap between buttons: 4px step (default `2` -> 8px) or pixels as a string. */
  gap?: number | string;
};

/** Footer row for the form buttons. */
export function FormActions({ align = 'end', gap, style, children, ...rest }: FormActionsProps) {
  const styles = useStyles(createStyles);
  return (
    <View style={[styles.actions, styles[`align_${align}`], { gap: resolveFormGap(gap, 2) }, style]} {...rest}>
      {formTextSafe(children)}
    </View>
  );
}
