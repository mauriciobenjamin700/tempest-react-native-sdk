import { useEffect, useState, useSyncExternalStore } from 'react';
import { type LayoutChangeEvent, useWindowDimensions } from 'react-native';

import { useOverlayInsets } from '../internal/useOverlayInsets';
import { placeCard, type TourPlacement, type TourRect, type TourViewport } from './tourPosition';
import { findTourTarget, getTourTargetsVersion, subscribeTourTargets } from './tourTargetRegistry';

/** Card size assumed before the first layout, the web SDK fallback. */
const DEFAULT_CARD = { width: 320, height: 160 };

function isVisibleInViewport(rect: TourRect, viewport: TourViewport): boolean {
  return (
    rect.left + rect.width > 0 &&
    rect.left < viewport.width &&
    rect.top + rect.height > 0 &&
    rect.top < viewport.height
  );
}

/**
 * Measures the step's {@link TourTarget} and the card, and places the card
 * with {@link placeCard}.
 *
 * The target is measured in window coordinates whenever the step changes, a
 * target registers or lays out again, or the window resizes; a step whose
 * target is not mounted yields `null`, which `placeCard` centers.
 *
 * @param open - Whether the tour is showing.
 * @param target - The current step's target, if any.
 * @param preferred - The current step's placement.
 */
export function useTourLayout(open: boolean, target: string | undefined, preferred?: TourPlacement) {
  const viewport = useWindowDimensions();
  const insets = useOverlayInsets();
  const [rect, setRect] = useState<{ key: string; rect: TourRect } | null>(null);
  const [card, setCard] = useState(DEFAULT_CARD);
  const targets = useSyncExternalStore(subscribeTourTargets, getTourTargetsVersion, getTourTargetsVersion);

  useEffect(() => {
    if (!open || !target) return;
    findTourTarget(target)?.current?.measureInWindow((x, y, width, height) => {
      setRect({ key: target, rect: { top: y, left: x, width, height } });
    });
  }, [open, target, targets, viewport.width, viewport.height]);

  const measured = target && rect?.key === target && findTourTarget(target) ? rect.rect : null;
  const current = measured && isVisibleInViewport(measured, viewport) ? measured : null;
  const onCardLayout = (event: LayoutChangeEvent): void => {
    const { width, height } = event.nativeEvent.layout;
    if (width !== card.width || height !== card.height) setCard({ width, height });
  };

  const safeViewport: TourViewport = {
    width: Math.max(0, viewport.width - insets.left - insets.right),
    height: Math.max(0, viewport.height - insets.top - insets.bottom),
  };
  const shiftedTarget = current
    ? {
        top: current.top - insets.top,
        left: current.left - insets.left,
        width: current.width,
        height: current.height,
      }
    : null;
  const placed = placeCard({ target: shiftedTarget, card, viewport: safeViewport, preferred });
  const position = {
    placement: placed.placement,
    top: placed.top + insets.top,
    left: placed.left + insets.left,
  };

  return { target: current, viewport, position, onCardLayout };
}
