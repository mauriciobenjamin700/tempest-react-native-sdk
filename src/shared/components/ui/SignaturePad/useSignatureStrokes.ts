import { type Ref, useImperativeHandle, useRef, useState } from 'react';
import type { GestureResponderEvent, ViewProps } from 'react-native';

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

/**
 * Stroke buffer of `SignaturePad`: the responder handlers that record points,
 * clear/undo (which share the same array as the history), the emptiness
 * notifications and the imperative export handle.
 */
export function useSignatureStrokes(options: Options) {
  const { width, height, penColor, penWidth, disabled } = options;
  const [strokes, setStrokes] = useState<SignaturePoint[][]>([]);
  const strokesRef = useRef<SignaturePoint[][]>([]);
  const svg = (): string => signatureToSvg(strokesRef.current, { width, height, penColor, penWidth });

  const commit = (next: SignaturePoint[][]): void => {
    const wasEmpty = strokesRef.current.length === 0;
    strokesRef.current = next;
    setStrokes(next);
    if (wasEmpty !== (next.length === 0)) {
      options.onEmptyChange?.(next.length === 0);
    }
  };

  const point = (event: GestureResponderEvent): SignaturePoint => ({
    x: Math.min(width, Math.max(0, event.nativeEvent.locationX)),
    y: Math.min(height, Math.max(0, event.nativeEvent.locationY)),
  });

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

  const responder: ViewProps = {
    onStartShouldSetResponder: () => !disabled,
    onMoveShouldSetResponder: () => !disabled,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (event) => {
      options.onBegin?.();
      commit([...strokesRef.current, [point(event)]]);
    },
    onResponderMove: (event) => {
      const current = strokesRef.current;
      const last = current[current.length - 1] ?? [];
      const next = [...current.slice(0, -1), [...last, point(event)]];
      strokesRef.current = next;
      setStrokes(next);
    },
    onResponderRelease: () => options.onEnd?.(svgToDataUrl(svg())),
  };

  return { strokes, clear, undo, responder };
}
