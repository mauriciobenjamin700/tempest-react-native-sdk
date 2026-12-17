import type { Context, ReactNode } from 'react';
import { type DimensionValue, ScrollView } from 'react-native';

type ScrollContext = Context<{ horizontal: boolean } | null>;

/** Props of the internal {@link BoundedScrollScope}. */
export type BoundedScrollScopeProps = {
  height: DimensionValue;
  children: ReactNode;
};

/**
 * Detaches a list with a **fixed numeric** viewport from the enclosing
 * `ScrollView` context.
 *
 * React Native logs "VirtualizedLists should never be nested inside plain
 * ScrollViews" for any same-direction nesting, because a list without a
 * bounded height grows to fit and renders every row. A list whose height is
 * a number owns a bounded viewport, so windowing still works and the error
 * is a false positive. Percent or `"auto"` heights keep the check, since
 * they can be unbounded inside a scroller. `ScrollView.Context` does not
 * exist on react-native-web, which never logs the error, so web renders the
 * list unchanged.
 */
export function BoundedScrollScope({ height, children }: BoundedScrollScopeProps) {
  const ScrollViewContext = (ScrollView as { Context?: ScrollContext }).Context;
  if (typeof height !== 'number' || !ScrollViewContext) {
    return children;
  }
  return <ScrollViewContext.Provider value={null}>{children}</ScrollViewContext.Provider>;
}
