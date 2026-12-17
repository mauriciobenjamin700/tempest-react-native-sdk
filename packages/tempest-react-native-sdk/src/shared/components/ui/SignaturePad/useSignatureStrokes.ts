import { type Ref, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';

import { type JsPanEvent, type JsPanPoint, useJsPanGesture } from '../internal/useJsPanGesture';

import { type SignaturePoint, signatureToSvg, svgToDataUrl } from './signatureSvg';

/**
 * Imperative handle of `SignaturePad`. Mirrors the web SDK
 * `SignaturePadHandle`, plus `toSVG()`.
 *
 * Platform divergence: the signature is vector (SVG), not a canvas bitmap.
 * `toDataURL` returns an SVG data URL and `toBlob` an SVG `Blob`; asking for
 * `"image/png"` (or any other raster type) returns `""` / `null`, because
 * rasterising needs a view-capture module that is not a dependency.
 */
export type SignaturePadHandle = {
  clear: () => void;
  undo: () => void;
  isEmpty: () => boolean;
  toSVG: () => string;
  toDataURL: (type?: string) => string;
  toBlob: (type?: string) => Promise<Blob | null>;
};

type Options = {
  width: number;
  height: number;
  penColor: string;
  penWidth: number;
  disabled: boolean;
  ref?: Ref<SignaturePadHandle>;
  onBegin?: () => void;
  onEnd?: (dataUrl: string) => void;
  onEmptyChange?: (isEmpty: boolean) => void;
};

const SVG_TYPE = 'image/svg+xml';

const clampPoint = (x: number, y: number, size: { width: number; height: number }): SignaturePoint => ({
  x: Math.min(size.width, Math.max(0, x)),
  y: Math.min(size.height, Math.max(0, y)),
});

/** Test id of the drawing gesture, for `getByGestureTestId` in tests. */
export const SIGNATURE_GESTURE_TEST_ID = 'signature-pad-gesture';

/**
 * Stroke buffer of `SignaturePad`: the pan gesture that records points,
 * clear/undo (which share the same array as the history), the emptiness
 * notifications and the imperative export handle.
 *
 * Drawing is a `react-native-gesture-handler` pan (`useJsPanGesture`), not
 * the JS responder: an activated pan wins over the native scroll of a
 * surrounding `ScrollView`, so a vertical stroke is not handed to the page
 * mid-signature. The gesture is rebuilt only when `disabled` changes; every
 * other option is read through a ref so a parent re-render never reattaches
 * it mid-stroke. A cancelled gesture still closes the stroke and fires
 * `onEnd`.
 */
export function useSignatureStrokes(options: Options) {
  const [strokes, setStrokes] = useState<SignaturePoint[][]>([]);
  const strokesRef = useRef<SignaturePoint[][]>([]);
  const drawing = useRef(false);
  const live = useRef(options);

  useEffect(() => {
    live.current = options;
  });

  const svg = (): string => {
    const { width, height, penColor, penWidth } = live.current;
    return signatureToSvg(strokesRef.current, {
      width,
      height,
      penColor,
      penWidth,
    });
  };

  const commit = (next: SignaturePoint[][]): void => {
    const wasEmpty = strokesRef.current.length === 0;
    strokesRef.current = next;
    setStrokes(next);
    if (wasEmpty !== (next.length === 0)) {
      live.current.onEmptyChange?.(next.length === 0);
    }
  };

  const clear = (): void => commit([]);
  const undo = (): void => commit(strokesRef.current.slice(0, -1));

  useImperativeHandle(options.ref, () => ({
    clear,
    undo,
    isEmpty: () => strokesRef.current.length === 0,
    toSVG: svg,
    toDataURL: (type = SVG_TYPE) => (type === SVG_TYPE ? svgToDataUrl(svg()) : ''),
    toBlob: async (type = SVG_TYPE) => {
      if (type !== SVG_TYPE) {
        return null;
      }
      try {
        return new Blob([svg()], { type: SVG_TYPE });
      } catch {
        return null;
      }
    },
  }));

  const begin = useCallback(({ x, y }: JsPanPoint): void => {
    const current = live.current;
    if (current.disabled) {
      return;
    }
    drawing.current = true;
    current.onBegin?.();
    const wasEmpty = strokesRef.current.length === 0;
    strokesRef.current = [...strokesRef.current, [clampPoint(x, y, current)]];
    setStrokes(strokesRef.current);
    if (wasEmpty) {
      current.onEmptyChange?.(false);
    }
  }, []);

  const move = useCallback(({ x, y }: JsPanEvent): void => {
    if (!drawing.current) {
      return;
    }
    const current = strokesRef.current;
    const last = current[current.length - 1] ?? [];
    strokesRef.current = [...current.slice(0, -1), [...last, clampPoint(x, y, live.current)]];
    setStrokes(strokesRef.current);
  }, []);

  const finish = useCallback((): void => {
    if (!drawing.current) {
      return;
    }
    drawing.current = false;
    const { width, height, penColor, penWidth, onEnd } = live.current;
    onEnd?.(
      svgToDataUrl(
        signatureToSvg(strokesRef.current, {
          width,
          height,
          penColor,
          penWidth,
        })
      )
    );
  }, []);

  const gesture = useJsPanGesture({
    enabled: !options.disabled,
    testId: SIGNATURE_GESTURE_TEST_ID,
    onBegin: begin,
    onUpdate: move,
    onFinalize: finish,
  });

  return { strokes, clear, undo, gesture };
}
