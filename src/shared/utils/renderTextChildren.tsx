import {
  Children,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';
import { type StyleProp, Text, type TextStyle } from 'react-native';

/**
 * Tells whether a node, once flattened, holds a raw string or number that
 * React Native would refuse to render outside a `Text`. Fragments are
 * inspected too, because `<>Você tem {n} itens</>` is a single element whose
 * children are still bare strings.
 */
function hasTextLeaf(node: ReactNode): boolean {
  return Children.toArray(node).some((child) => {
    if (typeof child === 'string' || typeof child === 'number') {
      return true;
    }
    if (isValidElement(child) && child.type === Fragment) {
      return hasTextLeaf((child as ReactElement<{ children?: ReactNode }>).props.children);
    }
    return false;
  });
}

/**
 * Renders slot content that may be plain copy or arbitrary elements.
 *
 * Any text-like content (a string, a number, or an array or fragment mixing
 * them with elements, as JSX interpolation such as `Você tem {n} itens`
 * produces) is wrapped in one `Text` with `style`, so React Native never sees
 * a bare string inside a `View`. Content made only of elements is returned
 * untouched. Empty content (`null`, `undefined`, booleans, `""`) yields
 * `null` so callers can skip the slot.
 *
 * @example
 * renderTextChildren(children, [styles.description, tone.text])
 */
export function renderTextChildren(
  node: ReactNode,
  style?: StyleProp<TextStyle>
): ReactNode {
  if (Children.toArray(node).length === 0 || node === '') {
    return null;
  }
  if (hasTextLeaf(node)) {
    return <Text style={style}>{node}</Text>;
  }
  return node;
}
