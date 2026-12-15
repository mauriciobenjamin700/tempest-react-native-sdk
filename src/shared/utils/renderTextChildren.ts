import { isValidElement, type ReactElement, type ReactNode } from 'react';

/**
 * Whether `node` contains text that React Native can only render inside a
 * `Text`: a string, a number, or an array (at any depth) that holds at least
 * one of them, such as `['Você tem ', n, ' itens']`.
 *
 * @param node Any React node.
 * @returns `true` when rendering `node` raw in a `View` would crash on native
 *   with "Text strings must be rendered within a <Text> component".
 */
export function isTextLike(node: ReactNode): boolean {
  if (typeof node === 'string' || typeof node === 'number') return true;
  if (Array.isArray(node)) return node.some((child: ReactNode) => isTextLike(child));
  return false;
}

/**
 * Renders `node` safely in a `View`: text-like content (see
 * {@link isTextLike}) goes through `wrap`, which must return a `Text`; React
 * elements, `null`, booleans and element-only arrays are returned as they are,
 * so a `View`-based node (a Badge, an icon) never ends up nested in a `Text`.
 *
 * @param node The slot content.
 * @param wrap Builds the `Text` around text-like content.
 * @returns The node itself, or the `Text` built by `wrap`.
 */
export function renderTextChildren(
  node: ReactNode,
  wrap: (text: ReactNode) => ReactElement
): ReactNode {
  return isTextLike(node) ? wrap(node) : node;
}

/**
 * Plain-text form of text-like content, for an `accessibilityLabel`.
 *
 * @param node The slot content.
 * @returns The concatenated strings and numbers, or `undefined` when `node`
 *   holds a React element (its text cannot be read without rendering it) or
 *   no text at all.
 */
export function textOf(node: ReactNode): string | undefined {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (!Array.isArray(node) || !isTextLike(node)) return undefined;
  const parts = node.map((child: ReactNode) =>
    isValidElement(child)
      ? undefined
      : child == null || typeof child === 'boolean'
        ? ''
        : textOf(child)
  );
  return parts.some((part) => part === undefined) ? undefined : parts.join('');
}
