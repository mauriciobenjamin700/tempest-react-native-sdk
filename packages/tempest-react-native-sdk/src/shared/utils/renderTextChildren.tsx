import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  type Key,
  type ReactElement,
  type ReactNode,
} from 'react';
import { type StyleProp, Text, type TextStyle } from 'react-native';

/**
 * How {@link renderTextChildren} builds the `Text` around a text run: either a
 * function returning the `Text` element, or the style of a plain `Text`.
 */
export type TextWrap = ((text: ReactNode) => ReactElement) | StyleProp<TextStyle>;

type FlatChild = string | number | ReactElement;

/**
 * Tells whether a single child is a string or a number, the kinds React Native
 * refuses to render outside a `Text`. Empty strings do not count: React never
 * mounts them.
 */
function isTextItem(child: unknown): child is string | number {
  return (typeof child === 'string' && child !== '') || typeof child === 'number';
}

/**
 * Flattens children into a list, unwrapping arrays and `Fragment`s so text
 * nested in them is visible. Keys of fragment children are prefixed with the
 * fragment key, so they never repeat the keys of their siblings. `null`,
 * booleans and empty strings are dropped.
 */
function flattenChildren(children: ReactNode, prefix = ''): FlatChild[] {
  return Children.toArray(children).flatMap((child): FlatChild[] => {
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      return flattenChildren(child.props.children, `${prefix}${String(child.key)}/`);
    }
    if (isValidElement(child)) {
      return prefix ? [cloneElement(child, { key: `${prefix}${String(child.key)}` })] : [child];
    }
    return isTextItem(child) ? [child] : [];
  });
}

/**
 * Whether `children` hold text that React Native can only render inside a
 * `Text`: a string, a number, or an array/fragment with at least one of them
 * (e.g. `Você tem {n} itens`).
 *
 * @param children - Any React children.
 * @returns `true` when rendering `children` raw in a `View` would throw "Text
 *   strings must be rendered within a <Text> component" on native.
 */
export function isTextLike(children: ReactNode): boolean {
  return flattenChildren(children).some(isTextItem);
}

/**
 * Alias of {@link isTextLike}, kept for call sites that read better as a
 * question about children.
 */
export const hasTextChildren = isTextLike;

/**
 * Makes arbitrary children safe to place inside a React Native `View`, keeping
 * parity with the web SDK, whose DOM accepts bare text anywhere.
 *
 * - Only strings and numbers (e.g. `Filtros ({count})`): one `Text`, so the
 *   run flows as a single line.
 * - Text mixed with elements (e.g. `<Icon /> Negrito`): each contiguous text
 *   run gets its own `Text`, elements stay as they are, so a `View`-based
 *   element is never nested inside a `Text`.
 * - Nothing renderable (`null`, booleans, empty strings): `null`.
 *
 * @param children - Children or slot content received by the component.
 * @param wrap - Builds the `Text` for each text run: a function returning the
 *   element, or the style of a plain `Text`.
 * @returns Children safe to render inside a `View`.
 *
 * @example
 * <View>{renderTextChildren(children, styles.label)}</View>
 * <View>{renderTextChildren(title, (text) => <ThemedText type="smallBold">{text}</ThemedText>)}</View>
 */
export function renderTextChildren(children: ReactNode, wrap?: TextWrap): ReactNode {
  const items = flattenChildren(children);
  if (items.length === 0) {
    return null;
  }
  const build = (text: ReactNode, key?: Key): ReactElement => {
    const element =
      typeof wrap === 'function' ? wrap(text) : <Text style={wrap}>{text}</Text>;
    return key === undefined ? element : cloneElement(element, { key });
  };
  if (items.every(isTextItem)) {
    return build(items.join(''));
  }
  if (!items.some(isTextItem)) {
    return children;
  }
  const output: ReactElement[] = [];
  let run: (string | number)[] = [];
  const flush = (index: number): void => {
    if (run.length > 0) {
      output.push(build(run.join(''), `text-${index}`));
      run = [];
    }
  };
  items.forEach((item, index) => {
    if (isTextItem(item)) {
      run.push(item);
      return;
    }
    flush(index);
    output.push(item);
  });
  flush(items.length);
  return output;
}

/**
 * Plain-text form of text-only content, for an `accessibilityLabel`.
 *
 * @param children - Slot content.
 * @returns The concatenated strings and numbers, or `undefined` when the
 *   content holds a React element (its text cannot be read without rendering
 *   it) or no text at all.
 */
export function textOf(children: ReactNode): string | undefined {
  const items = flattenChildren(children);
  if (items.length === 0 || !items.every(isTextItem)) {
    return undefined;
  }
  return items.join('');
}
