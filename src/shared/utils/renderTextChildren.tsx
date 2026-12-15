import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';
import { type StyleProp, Text, type TextStyle } from 'react-native';

/**
 * Returns `true` when `node` is a string or number, the child kinds React
 * Native refuses to render outside a `Text`.
 */
function isTextLike(node: ReactNode): node is string | number {
  return typeof node === 'string' || typeof node === 'number';
}

/**
 * Flattens `children` into a list, unwrapping arrays and keyless `Fragment`s so
 * that text nested in them is visible to {@link renderTextChildren}.
 */
function flattenChildren(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((child) => {
    if (isValidElement(child) && child.type === Fragment) {
      return flattenChildren((child as ReactElement<{ children?: ReactNode }>).props.children);
    }
    return [child];
  });
}

/**
 * Makes arbitrary `children` safe to place inside a React Native `View`.
 *
 * On native, a raw string or number child of a `View` throws "Text strings must
 * be rendered within a <Text> component", while the web SDK accepts it in a
 * `<span>`. This helper keeps parity:
 *
 * - children made only of strings and numbers (e.g. `Filtros ({count})`) are
 *   wrapped in a single `Text` with `style`, so they flow as one line;
 * - mixed children keep React elements as-is and wrap each string/number run
 *   in its own `Text` with `style`;
 * - empty children (`null`, `undefined`, booleans) yield `null`.
 *
 * @param children Any React children.
 * @param style Style applied to the generated `Text` nodes.
 * @returns Children safe to render inside a `View`.
 *
 * @example
 * <View>{renderTextChildren(children, styles.label)}</View>
 */
export function renderTextChildren(
  children: ReactNode,
  style?: StyleProp<TextStyle>
): ReactNode {
  const items = flattenChildren(children);
  if (items.length === 0) {
    return null;
  }
  if (items.every(isTextLike)) {
    return <Text style={style}>{items.join('')}</Text>;
  }
  return items.map((item, index) =>
    isTextLike(item) ? (
      <Text key={`text-${index}`} style={style}>
        {item}
      </Text>
    ) : (
      item
    )
  );
}
