import { act, fireEvent, screen } from '@testing-library/react-native';
import { DeviceEventEmitter, StyleSheet } from 'react-native';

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

/**
 * Lays out the overlay's keyboard avoider over an 800px-tall window, shows
 * a 300px keyboard, and expects the avoider to pad its content above it,
 * with the dialog identified by `testID` inside that padded area.
 */
export async function expectAvoidsKeyboard(
  testID: string,
  event: 'keyboardWillShow' | 'keyboardDidShow' = 'keyboardWillShow'
): Promise<void> {
  const avoider = screen.getByTestId('tempest-overlay-keyboard-avoider');
  expect(isDescendant(screen.getByTestId(testID), avoider)).toBe(true);
  await fireEvent(avoider, 'layout', {
    persist: () => undefined,
    nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 800 } },
  });
  await act(async () => {
    DeviceEventEmitter.emit(event, {
      duration: 0,
      endCoordinates: { screenX: 0, screenY: 500, width: 400, height: 300 },
    });
  });
  expect(
    StyleSheet.flatten(screen.getByTestId('tempest-overlay-keyboard-avoider').props.style)
  ).toMatchObject({
    paddingBottom: 300,
  });
}

function isDescendant(element: HostElement, ancestor: HostElement): boolean {
  let node = element.parent;
  while (node && node !== ancestor) {
    node = node.parent;
  }
  return node === ancestor;
}
