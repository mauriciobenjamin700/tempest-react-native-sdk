import { usePanGesture } from 'react-native-gesture-handler';

/** The part of a pan event the JS-thread handlers read. */
export type JsPanEvent = {
  x: number;
  y: number;
  translationX: number;
  translationY: number;
};

/** The part of the begin event the JS-thread handlers read (no translation yet). */
export type JsPanPoint = Pick<JsPanEvent, 'x' | 'y'>;

type Options = {
  enabled: boolean;
  testId: string;
  onBegin: (event: JsPanPoint) => void;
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
 * Built on the hook API (`usePanGesture`), the same one `Kanban` uses; the
 * `Gesture.Pan()` builder is deprecated in react-native-gesture-handler 3.
 * The handlers must still be referentially stable (`useCallback` reading
 * refs), so a re-render never swaps callbacks mid-interaction.
 */
export function useJsPanGesture({ enabled, testId, onBegin, onUpdate, onFinalize }: Options) {
  return usePanGesture({
    runOnJS: true,
    enabled,
    minDistance: 0,
    shouldCancelWhenOutside: false,
    testID: testId,
    onBegin,
    onUpdate,
    onFinalize: () => onFinalize(),
  });
}
