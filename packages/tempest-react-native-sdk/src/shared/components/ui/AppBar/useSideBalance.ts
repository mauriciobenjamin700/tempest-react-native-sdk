import { useCallback, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

/**
 * Measures the natural width of both sides of a centered {@link AppBar} and
 * returns extra padding for the narrower side so the title stays centered.
 *
 * Attach `onLeadingLayout` and `onActionsLayout` to inner `View`s inside the
 * padded outer containers so adding padding never feeds back into the layout
 * measurement.
 *
 * @returns Padding values (`leadingPad`, `actionsPad`) and layout handlers.
 */
export function useSideBalance() {
  const [widths, setWidths] = useState({ leading: 0, actions: 0 });

  const onLeadingLayout = useCallback((event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    setWidths((prev) => (prev.leading === width ? prev : { ...prev, leading: width }));
  }, []);

  const onActionsLayout = useCallback((event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    setWidths((prev) => (prev.actions === width ? prev : { ...prev, actions: width }));
  }, []);

  return {
    leadingPad: Math.max(0, widths.actions - widths.leading),
    actionsPad: Math.max(0, widths.leading - widths.actions),
    onLeadingLayout,
    onActionsLayout,
  };
}
