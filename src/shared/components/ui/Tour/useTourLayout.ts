import { useEffect, useState, useSyncExternalStore } from 'react';
import { type LayoutChangeEvent, useWindowDimensions } from 'react-native';

import { placeCard, type TourPlacement, type TourRect } from './tourPosition';
import { findTourTarget, getTourTargetsVersion, subscribeTourTargets } from './tourTargetRegistry';

/** Card size assumed before the first layout, the web SDK fallback. */
const DEFAULT_CARD = { width: 320, height: 160 };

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
  const [rect, setRect] = useState<{ key: string; rect: TourRect } | null>(null);
  const [card, setCard] = useState(DEFAULT_CARD);
  const targets = useSyncExternalStore(subscribeTourTargets, getTourTargetsVersion, getTourTargetsVersion);

  useEffect(() => {
    if (!open || !target) return;
    findTourTarget(target)?.current?.measureInWindow((x, y, width, height) => {
      setRect({ key: target, rect: { top: y, left: x, width, height } });
    });
  }, [open, target, targets, viewport.width, viewport.height]);

  const current = target && rect?.key === target && findTourTarget(target) ? rect.rect : null;
  const onCardLayout = (event: LayoutChangeEvent): void => {
    const { width, height } = event.nativeEvent.layout;
    if (width !== card.width || height !== card.height) setCard({ width, height });
  };
  const position = placeCard({ target: current, card, viewport, preferred });

  return { target: current, viewport, position, onCardLayout };
}
