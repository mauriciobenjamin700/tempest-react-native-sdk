import { Image as ExpoImage } from 'expo-image';
import { useEffect, useState } from 'react';
import { PanResponder, Platform, type GestureResponderHandlers } from 'react-native';

import type { LightboxItem } from './types';

/** Horizontal travel, in px, that turns a drag into a swipe to the next image. */
export const LIGHTBOX_SWIPE_DISTANCE = 50;

type Options = {
  items: LightboxItem[];
  open: boolean;
  index: number;
  loop: boolean;
  onIndexChange?: (index: number) => void;
};

/** Current slide, the move action and the swipe handlers for the stage. */
export interface LightboxNavigation {
  current: number;
  move: (next: number) => void;
  panHandlers: GestureResponderHandlers;
}

/**
 * Index state and input wiring of a {@link Lightbox}.
 *
 * Controlled when `onIndexChange` is passed (the web SDK rule); otherwise the
 * internal index follows `index` whenever the prop changes, reset during
 * render instead of in an effect. `move` wraps with `loop` or clamps without
 * it. On web the arrow, Home and End keys walk the gallery; on every platform a
 * horizontal swipe does, and the neighbours are prefetched with
 * `expo-image` so the next image does not flash an empty frame.
 */
export function useLightboxNavigation({
  items,
  open,
  index,
  loop,
  onIndexChange,
}: Options): LightboxNavigation {
  const [internal, setInternal] = useState(index);
  const [seenIndex, setSeenIndex] = useState(index);
  const [wasOpen, setWasOpen] = useState(open);
  const controlled = onIndexChange !== undefined;
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open && !controlled) {
      setInternal(index);
      setSeenIndex(index);
    }
  }
  if (!controlled && seenIndex !== index) {
    setSeenIndex(index);
    setInternal(index);
  }
  const rawCurrent = controlled ? index : internal;
  const count = items.length;
  const current = count > 0 ? Math.max(0, Math.min(rawCurrent, count - 1)) : 0;

  const move = (next: number): void => {
    if (count === 0) return;
    const target = loop ? (next + count) % count : Math.max(0, Math.min(next, count - 1));
    if (!controlled) setInternal(target);
    onIndexChange?.(target);
  };

  const keyHandler = (event: KeyboardEvent): void => {
    const map: Record<string, number> = {
      ArrowRight: current + 1,
      ArrowLeft: current - 1,
      Home: 0,
      End: count - 1,
    };
    if (event.key in map) {
      event.preventDefault();
      move(map[event.key]);
    }
  };

  useEffect(() => {
    if (!open || Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.addEventListener('keydown', keyHandler);
    return () => document.removeEventListener('keydown', keyHandler);
  });

  useEffect(() => {
    if (!open || count < 2) return;
    const neighbours = [-1, 1].map((offset) => items[(current + offset + count) % count]?.src);
    ExpoImage.prefetch(neighbours.filter((src): src is string => Boolean(src))).catch(() => false);
  }, [open, current, items, count]);

  const pan = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderRelease: (_, g) => {
      if (g.dx <= -LIGHTBOX_SWIPE_DISTANCE) move(current + 1);
      if (g.dx >= LIGHTBOX_SWIPE_DISTANCE) move(current - 1);
    },
  });

  return { current, move, panHandlers: pan.panHandlers };
}
