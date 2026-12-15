import { type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Image, type LayoutChangeEvent, type ViewProps } from 'react-native';

import { clampOffset, type CropOffset, coverScale, type CropSize } from '@/services/media';

import { exportCrop, type ImageCropResult } from './cropExport';

/**
 * Imperative handle of `ImageCropper`. Mirrors the web SDK
 * `ImageCropperHandle`, except that `crop()` resolves the written file
 * (`{ uri, width, height }`) instead of a `Blob`.
 */
export type ImageCropperHandle = {
  crop: () => Promise<ImageCropResult | null>;
  reset: () => void;
};

type Options = {
  src: string;
  maxZoom: number;
  maxSize?: number;
  outputType: string;
  outputQuality: number;
  onCropChange?: (state: { zoom: number; offset: CropOffset }) => void;
  ref?: Ref<ImageCropperHandle>;
};

const ZERO: CropSize = { width: 0, height: 0 };

/**
 * Pan/zoom state of `ImageCropper`. The image always covers the frame
 * (`clampOffset`), so an export can never contain empty bands.
 */
export function useCropState({ src, maxZoom, maxSize, outputType, outputQuality, onCropChange, ref }: Options) {
  const [image, setImage] = useState<CropSize>(ZERO);
  const [frame, setFrame] = useState<CropSize>(ZERO);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<CropOffset>({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; offset: CropOffset } | null>(null);
  const scale = coverScale(image, frame);
  const displayed = (z: number): CropSize => ({ width: image.width * scale * z, height: image.height * scale * z });

  useEffect(() => {
    Image.getSize(src, (width, height) => setImage({ width, height }), () => setImage(ZERO));
  }, [src]);

  const update = (nextZoom: number, nextOffset: CropOffset): void => {
    const z = Math.min(maxZoom, Math.max(1, nextZoom));
    const o = clampOffset(nextOffset, displayed(z), frame);
    setZoom(z);
    setOffset(o);
    onCropChange?.({ zoom: z, offset: o });
  };

  const reset = (): void => update(1, { x: 0, y: 0 });

  useImperativeHandle(ref, () => ({
    crop: () => exportCrop({ src, image, frame, zoom, offset, maxSize, outputType, outputQuality }),
    reset,
  }));

  const responder: ViewProps = {
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponder: () => true,
    onResponderGrant: (event) => {
      drag.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY, offset };
    },
    onResponderMove: (event) => {
      const start = drag.current;
      if (start) {
        update(zoom, {
          x: start.offset.x + event.nativeEvent.pageX - start.x,
          y: start.offset.y + event.nativeEvent.pageY - start.y,
        });
      }
    },
    onResponderRelease: () => {
      drag.current = null;
    },
    onLayout: (event: LayoutChangeEvent) => {
      const { width, height } = event.nativeEvent.layout;
      setFrame({ width, height });
    },
  };

  return { zoom, offset, size: displayed(zoom), frame, update, reset, responder };
}
