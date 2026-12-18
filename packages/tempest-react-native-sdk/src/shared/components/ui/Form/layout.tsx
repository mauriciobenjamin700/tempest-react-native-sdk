import { Children, type ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';

import { renderTextChildren } from '../../../utils/renderTextChildren';

import { ThemedText } from '../ThemedText';

/** Field arrangement of `Form` / `FormSection`. */
export type FormLayout = 'stack' | 'inline' | 'grid';

/** Horizontal alignment of `FormActions`. */
export type FormActionsAlign = 'start' | 'center' | 'end' | 'between';

/**
 * Resolves a gap prop: a number is a step of the 4px scale (`4` -> 16), a
 * string such as `"24px"` or `"24"` is read as pixels.
 *
 * @param gap - The gap prop.
 * @param fallback - Step used when `gap` is undefined.
 * @returns The gap in pixels.
 */
export function resolveFormGap(gap: number | string | undefined, fallback: number): number {
  if (gap === undefined) return fallback * 4;
  if (typeof gap === 'number') return gap * 4;
  const parsed = Number.parseFloat(gap);
  return Number.isFinite(parsed) ? parsed : fallback * 4;
}

/**
 * Column count for `layout="grid"`. A CSS `grid-template-columns` string has
 * no React Native equivalent: a numeric string is honored, anything else falls
 * back to 2 columns.
 *
 * @param columns - The columns prop.
 * @returns The column count.
 */
export function resolveFormColumns(columns: number | string | undefined): number {
  const value = typeof columns === 'string' ? Number.parseInt(columns, 10) : columns;
  return value && value > 0 ? value : 2;
}

/**
 * Wraps bare strings/numbers in a `ThemedText`, so text children of the form
 * containers never render raw inside a `View` (which crashes on native).
 *
 * @param children - Any children.
 * @returns Children safe to place in a `View`.
 */
export function formTextSafe(children: ReactNode): ReactNode {
  return renderTextChildren(children, (text) => <ThemedText>{text}</ThemedText>);
}

/**
 * Lays out children for one of the three layouts. Grid wraps each child in a
 * cell sized `100% / columns`, with half-gap gutters. Text children are
 * wrapped with {@link formTextSafe}.
 *
 * @param children - The fields.
 * @param layout - The layout.
 * @param gap - Gap in pixels.
 * @param columns - Grid columns.
 * @returns The arranged children and the container style.
 */
export function arrangeFormChildren(
  children: ReactNode,
  layout: FormLayout,
  gap: number,
  columns: number
): { content: ReactNode; style: ViewStyle } {
  if (layout !== 'grid') return { content: formTextSafe(children), style: { gap } };
  const cell: ViewStyle = { width: `${100 / columns}%`, paddingHorizontal: gap / 2 };
  return {
    content: Children.toArray(children).map((child, index) => (
      <View key={index} style={cell}>
        {formTextSafe(child)}
      </View>
    )),
    style: { rowGap: gap, marginHorizontal: -gap / 2 },
  };
}
