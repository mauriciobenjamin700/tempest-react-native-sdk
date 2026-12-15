import { type ComponentRef, useCallback, useRef, useState } from 'react';
import type { View } from 'react-native';

import type { AnchorRect } from './anchorPosition';

/**
 * Measures an anchor `View` in window coordinates on demand.
 *
 * `measure` is called when the floating layer opens rather than on layout,
 * because the anchor may have scrolled since it was laid out; the rect stays
 * `null` until the platform answers, which lets the layer hide the panel for
 * that one frame instead of painting it at the wrong place.
 *
 * @returns The ref to attach to the anchor, the last rect, and `measure`.
 */
export function useAnchorRect() {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [rect, setRect] = useState<AnchorRect | null>(null);

  const measure = useCallback((): void => {
    ref.current?.measureInWindow((x, y, width, height) => {
      setRect({ x, y, width, height });
    });
  }, []);

  return { ref, rect, measure };
}
