import { type Ref, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Image, type LayoutChangeEvent } from 'react-native';

import {
  clampOffset,
  type CropOffset,
  coverScale,
  type CropSize,
} from '../../../../services/media/cropGeometry';

import { type JsPanEvent, useJsPanGesture } from '../internal/useJsPanGesture';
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
const CENTER: CropOffset = { x: 0, y: 0 };

/** Test id of the pan gesture, for `getByGestureTestId` in tests. */
export const IMAGE_CROPPER_GESTURE_TEST_ID = 'image-cropper-gesture';

const displayedSize = (image: CropSize, frame: CropSize, zoom: number): CropSize => {
  const scale = coverScale(image, frame);
  return { width: image.width * scale * zoom, height: image.height * scale * zoom };
};

/**
 * Pan/zoom state of `ImageCropper`. The image always covers the frame
 * (`clampOffset`), so an export can never contain empty bands: the offset is
 * clamped on every pan and zoom and again when the frame is re-measured
 * (rotation, layout change). A new `src` recentres the crop at 100%, as the
 * web SDK does, without calling `onCropChange`, and forgets the previous
 * picture's natural size: until the new `Image.getSize` resolves, `crop()`
 * resolves `null` instead of exporting with the old dimensions, and a size
 * that resolves for a src that is no longer current is ignored.
 *
 * The pan is a `react-native-gesture-handler` gesture (`useJsPanGesture`),
 * so a vertical drag moves the image instead of scrolling a surrounding
 * `ScrollView`. Its handlers read the latest state through a ref and stay
 * stable across renders.
 */
export function useCropState({ src, maxZoom, maxSize, outputType, outputQuality, onCropChange, ref }: Options) {
  const [image, setImage] = useState<CropSize>(ZERO);
  const [frame, setFrame] = useState<CropSize>(ZERO);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<CropOffset>(CENTER);
  const [cropSrc, setCropSrc] = useState(src);
  if (cropSrc !== src) {
    setCropSrc(src);
    setImage(ZERO);
    setZoom(1);
    setOffset(CENTER);
  }
  const dragStart = useRef<CropOffset | null>(null);

  useEffect(() => {
    let cancelled = false;
    Image.getSize(
      src,
      (width, height) => {
        if (!cancelled) {
          setImage({ width, height });
        }
      },
      () => {
        if (!cancelled) {
          setImage(ZERO);
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [src]);

  const update = (nextZoom: number, nextOffset: CropOffset): void => {
    const z = Math.min(maxZoom, Math.max(1, nextZoom));
    const o = clampOffset(nextOffset, displayedSize(image, frame, z), frame);
    setZoom(z);
    setOffset(o);
    onCropChange?.({ zoom: z, offset: o });
  };

  const live = useRef({ zoom, offset, update });
  useEffect(() => {
    live.current = { zoom, offset, update };
  });

  const reset = (): void => update(1, CENTER);

  useImperativeHandle(ref, () => ({
    crop: () => exportCrop({ src, image, frame, zoom, offset, maxSize, outputType, outputQuality }),
    reset,
  }));

  const onLayout = (event: LayoutChangeEvent): void => {
    const { width, height } = event.nativeEvent.layout;
    const next = { width, height };
    setFrame(next);
    const clamped = clampOffset(offset, displayedSize(image, next, zoom), next);
    if (clamped.x !== offset.x || clamped.y !== offset.y) {
      setOffset(clamped);
      onCropChange?.({ zoom, offset: clamped });
    }
  };

  const panBegin = useCallback((): void => {
    dragStart.current = live.current.offset;
  }, []);
  const panUpdate = useCallback(({ translationX, translationY }: JsPanEvent): void => {
    const start = dragStart.current;
    if (start) {
      live.current.update(live.current.zoom, { x: start.x + translationX, y: start.y + translationY });
    }
  }, []);
  const panEnd = useCallback((): void => {
    dragStart.current = null;
  }, []);
  const gesture = useJsPanGesture({
    enabled: true,
    testId: IMAGE_CROPPER_GESTURE_TEST_ID,
    onBegin: panBegin,
    onUpdate: panUpdate,
    onFinalize: panEnd,
  });

  return { zoom, offset, size: displayedSize(image, frame, zoom), frame, update, reset, gesture, onLayout };
}
