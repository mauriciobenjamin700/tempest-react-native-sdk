import { type ComponentRef, type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { useWindowDimensions, type View } from 'react-native';

import type { AnchorRect } from './anchorPosition';

/** The anchor ref, its measured rect and the on-demand re-measure. */
export interface AnchorRectState {
  ref: RefObject<ComponentRef<typeof View> | null>;
  rect: AnchorRect | null;
  measure: () => void;
}

/**
 * Measures an anchor `View` in window coordinates every time `open` becomes
 * `true`, and forgets the rect when it becomes `false`.
 *
 * Measuring is driven by `open` rather than by the trigger press, so a panel
 * opened with `defaultOpen` or a controlled `open={true}` is measured too; it
 * happens on open rather than on layout because the anchor may have scrolled
 * since it was laid out. The rect is dropped on close, so a reopen stays
 * hidden (`null`) until the fresh measure lands instead of flashing the panel
 * at the previous position for a frame.
 *
 * @param open - Whether the floating panel attached to the anchor is open.
 * @returns The ref to attach to the anchor, the rect (`null` while closed or
 * not measured yet), and `measure` to re-measure on demand.
 */
export function useAnchorRect(open: boolean): AnchorRectState {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [rect, setRect] = useState<AnchorRect | null>(null);
  const [wasOpen, setWasOpen] = useState(open);
  const { width, height } = useWindowDimensions();

  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) setRect(null);
  }

  const measure = useCallback((): void => {
    ref.current?.measureInWindow((x, y, w, h) => {
      setRect({ x, y, width: w, height: h });
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    measure();
  }, [open, measure, width, height]);

  return { ref, rect: open ? rect : null, measure };
}
