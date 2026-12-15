import { useMemo } from 'react';
import { Gesture } from 'react-native-gesture-handler';

/** The part of a pan event the JS-thread handlers read. */
export type JsPanEvent = {
  x: number;
  y: number;
  translationX: number;
  translationY: number;
};

type Options = {
  enabled: boolean;
  testId: string;
  onBegin: (event: JsPanEvent) => void;
  onUpdate: (event: JsPanEvent) => void;
  onFinalize: () => void;
};

/**
 * A `react-native-gesture-handler` pan whose callbacks run on the JS thread
 * (`runOnJS`), for surfaces that keep their state in React (signature
 * strokes, crop offset). Unlike the JS responder, an active pan wins over the
 * native scroll of a surrounding `ScrollView`, so a vertical drag is not
 * handed to the page halfway. `onFinalize` runs on both end and
 * cancellation.
 *
 * The handlers must be referentially stable (`useCallback` reading refs):
 * the gesture is memoized on them, and rebuilding it reattaches the native
 * handler mid-interaction.
 */
export function useJsPanGesture({ enabled, testId, onBegin, onUpdate, onFinalize }: Options) {
  return useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .enabled(enabled)
        .minDistance(0)
        .shouldCancelWhenOutside(false)
        .withTestId(testId)
        .onBegin(onBegin)
        .onUpdate(onUpdate)
        .onFinalize(() => onFinalize()),
    [enabled, testId, onBegin, onUpdate, onFinalize]
  );
}
