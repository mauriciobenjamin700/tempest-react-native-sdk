import type { ReactNode } from 'react';

import { ThemedText } from '../ThemedText';

/**
 * Wraps a text run of a slot in the theme's body text, so a bare string
 * passed to a `ReactNode` slot renders on native with the theme color
 * instead of throwing "Text strings must be rendered within a <Text>".
 *
 * @param text - The text run collected by `renderTextChildren`.
 * @returns A `ThemedText` holding the run.
 */
export function themedTextWrap(text: ReactNode) {
  return <ThemedText>{text}</ThemedText>;
}
