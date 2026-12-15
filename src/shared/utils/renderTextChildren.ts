import {
  Children,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';

/**
 * Tells whether `children` contain text that React Native must render inside
 * a `Text`: a string, a number, or an array/fragment holding any of them (e.g.
 * `Você tem {n} itens`). `null`, booleans, empty strings (which React never
 * mounts) and React elements alone are not text-like.
 *
 * @param children - Any React children.
 * @returns `true` when a string or number would end up directly in a view.
 */
export function hasTextChildren(children: ReactNode): boolean {
  return Children.toArray(children).some((child) => {
    if ((typeof child === 'string' && child !== '') || typeof child === 'number') {
      return true;
    }
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      return hasTextChildren(child.props.children);
    }
    return false;
  });
}

/**
 * Renders children that may be plain text inside a view-based component.
 *
 * Bare strings or numbers inside a `View` make React Native throw "Text
 * strings must be rendered within a <Text> component", while the web SDK's
 * DOM accepts them. Text-like children (see {@link hasTextChildren}) are
 * passed whole to `wrap`, so mixed content stays in one `Text`; anything else
 * (elements, `null`) is returned as given.
 *
 * @param children - Children received by the component.
 * @param wrap - Builds the `Text` element that receives text-like children.
 * @returns `wrap(children)` for text-like children, otherwise `children`.
 */
export function renderTextChildren(
  children: ReactNode,
  wrap: (text: ReactNode) => ReactElement
): ReactNode {
  return hasTextChildren(children) ? wrap(children) : children;
}
