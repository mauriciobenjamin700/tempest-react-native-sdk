import { screen } from '@testing-library/react-native';

type HostElement = ReturnType<typeof screen.getByTestId>;

/**
 * Walks up from a host element to the nearest ancestor of the given host
 * type, e.g. the `Modal` host whose `onRequestClose` stands for `Escape` on
 * web and the back button on Android.
 */
export function findHostAncestor(element: HostElement, type: string): HostElement {
  let node = element.parent;
  while (node && node.type !== type) {
    node = node.parent;
  }
  if (!node) {
    throw new Error(`No ${type} ancestor found`);
  }
  return node;
}
