import { type ComponentRef, type RefObject, useEffect, useState } from 'react';
import { useWindowDimensions, type View, type ViewStyle } from 'react-native';

/** Largest height of the web option list, matching the in-flow dropdown. */
export const PICKER_DROPDOWN_MAX_HEIGHT = 280;

/** Gap between the field and the web option list, in px. */
export const PICKER_DROPDOWN_GAP = 4;

/** Distance kept between the web option list and the viewport edge, in px. */
export const PICKER_DROPDOWN_MARGIN = 8;

/** Minimum width of the portalled web option list, in px, when the viewport fits. */
export const PICKER_DROPDOWN_MIN_WIDTH = 200;

/** A box in window (viewport) coordinates, as `measureInWindow` reports it. */
export type PickerAnchorRect = { x: number; y: number; width: number; height: number };

/**
 * `position: fixed` style that places a portalled web option list under its
 * field, with the field's width, flipped above it when there is less room
 * below than the list needs and more room above, like the web SDK
 * `useAnchorPosition` (`side: "bottom"`, `align: "start"`, `matchWidth`).
 *
 * React Native types `position` without `fixed`; react-native-web renders it.
 *
 * @param rect - Field box in viewport coordinates.
 * @param viewportHeight - Window height.
 * @param viewportWidth - Window width.
 * @returns The style for the list container.
 */
export function placeWebDropdown(
  rect: PickerAnchorRect,
  viewportHeight: number,
  viewportWidth: number
): ViewStyle {
  const below = viewportHeight - (rect.y + rect.height) - PICKER_DROPDOWN_GAP;
  const above = rect.y - PICKER_DROPDOWN_GAP;
  const flip = below < PICKER_DROPDOWN_MAX_HEIGHT && above > below;
  const room = Math.max(0, (flip ? above : below) - PICKER_DROPDOWN_MARGIN);
  const minWidth = Math.min(
    PICKER_DROPDOWN_MIN_WIDTH,
    Math.max(0, viewportWidth - PICKER_DROPDOWN_MARGIN * 2)
  );
  const width = Math.max(rect.width, minWidth);
  const left =
    width > rect.width
      ? Math.max(
          PICKER_DROPDOWN_MARGIN,
          Math.min(rect.x, viewportWidth - PICKER_DROPDOWN_MARGIN - width)
        )
      : rect.x;
  return {
    position: 'fixed' as ViewStyle['position'],
    left,
    width,
    maxHeight: Math.min(PICKER_DROPDOWN_MAX_HEIGHT, room),
    ...(flip
      ? { bottom: viewportHeight - rect.y + PICKER_DROPDOWN_GAP }
      : { top: rect.y + rect.height + PICKER_DROPDOWN_GAP }),
  };
}

/**
 * Keeps a portalled web option list glued to its field: measures the anchor
 * with `measureInWindow` whenever the list opens, and again on any scroll
 * (captured, so a scrolling `ScrollView` counts) and window resize, on the next
 * animation frame, and when the field changes size (`ResizeObserver` on the
 * DOM node), so a `MultiSelect` field that grows a line of chips moves the
 * list with it.
 *
 * The style is `null` until the first measure lands, so the list is never
 * painted at a wrong position; the rect is dropped on close so a reopen does
 * not flash at the previous spot.
 *
 * @param anchorRef - The field `View`.
 * @param enabled - `true` while a portalled web list is open.
 * @returns The placement style, `null` while disabled or unmeasured.
 */
export function useWebDropdownPlacement(
  anchorRef: RefObject<ComponentRef<typeof View> | null>,
  enabled: boolean
): ViewStyle | null {
  const { width, height } = useWindowDimensions();
  const [rect, setRect] = useState<PickerAnchorRect | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const measure = (): void => {
      anchorRef.current?.measureInWindow((x, y, width, h) => setRect({ x, y, width, height: h }));
    };
    measure();
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
      return () => setRect(null);
    }
    let frame = 0;
    const schedule = (): void => {
      if (frame === 0) {
        frame = requestAnimationFrame(() => {
          frame = 0;
          measure();
        });
      }
    };
    window.addEventListener('scroll', schedule, { capture: true, passive: true });
    window.addEventListener('resize', schedule);
    const node: unknown = anchorRef.current;
    const observer =
      typeof ResizeObserver !== 'undefined' && typeof Element !== 'undefined' && node instanceof Element
        ? new ResizeObserver(schedule)
        : null;
    if (observer) {
      observer.observe(node as Element);
    }
    return () => {
      observer?.disconnect();
      if (frame !== 0) {
        cancelAnimationFrame(frame);
      }
      window.removeEventListener('scroll', schedule, { capture: true });
      window.removeEventListener('resize', schedule);
      setRect(null);
    };
  }, [enabled, anchorRef]);

  return enabled && rect ? placeWebDropdown(rect, height, width) : null;
}
