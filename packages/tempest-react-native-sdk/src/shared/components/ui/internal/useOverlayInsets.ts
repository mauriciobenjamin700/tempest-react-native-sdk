import { createContext, useContext } from 'react';
import { type EdgeInsets, SafeAreaInsetsContext } from 'react-native-safe-area-context';

const ZERO_INSETS: EdgeInsets = { top: 0, right: 0, bottom: 0, left: 0 };
/** Tests that mock `react-native-safe-area-context` may leave the context out. */
const FallbackContext = createContext<EdgeInsets | null>(null);
const InsetsContext = SafeAreaInsetsContext ?? FallbackContext;

/**
 * Reads safe-area insets without throwing when rendered outside a
 * `SafeAreaProvider` (for example in unit tests), defaulting to all zeros.
 */
export function useOverlayInsets(): EdgeInsets {
  return useContext(InsetsContext) ?? ZERO_INSETS;
}
