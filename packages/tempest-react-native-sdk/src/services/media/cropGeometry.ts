/** A width/height pair in pixels. */
export type CropSize = {
  width: number;
  height: number;
};

/** A pan offset in frame pixels, measured from the centred position. */
export type CropOffset = {
  x: number;
  y: number;
};

/** The source rectangle read out of the natural-size image. */
export type CropRect = {
  originX: number;
  originY: number;
  width: number;
  height: number;
};

/**
 * Scale that makes `image` exactly cover `frame`. Ported from the web SDK
 * `coverScale`; `max` because a crop frame must never show background.
 *
 * @param image - Natural image size.
 * @param frame - Crop frame size.
 * @returns The cover scale, or `0` when a dimension is unusable.
 */
export function coverScale(image: CropSize, frame: CropSize): number {
  if (image.width <= 0 || image.height <= 0 || frame.width <= 0 || frame.height <= 0) {
    return 0;
  }
  return Math.max(frame.width / image.width, frame.height / image.height);
}

/**
 * Clamps a pan offset so the frame stays fully covered. Ported from the web
 * SDK `clampOffset`, including the `-0` normalisation.
 *
 * @param offset - Desired offset.
 * @param displayed - On-screen image size, after scale and zoom.
 * @param frame - Crop frame size.
 * @returns The offset, clamped per axis.
 */
export function clampOffset(offset: CropOffset, displayed: CropSize, frame: CropSize): CropOffset {
  const maxX = Math.max(0, (displayed.width - frame.width) / 2);
  const maxY = Math.max(0, (displayed.height - frame.height) / 2);
  const x = Math.min(maxX, Math.max(-maxX, offset.x));
  const y = Math.min(maxY, Math.max(-maxY, offset.y));
  return { x: x === 0 ? 0 : x, y: y === 0 ? 0 : y };
}

/**
 * Maps the crop frame back onto the natural-size image, in the shape
 * `expo-image-manipulator`'s `crop()` takes. Ported from the web SDK
 * `computeCropRect`: every on-screen quantity is divided by the effective
 * scale, so a 4000 px photo is cropped from its real pixels.
 *
 * @param params - Natural image size, frame size, zoom over cover and offset.
 * @returns The source rectangle, clamped to the image bounds.
 */
export function computeCropRect({
  image,
  frame,
  zoom,
  offset,
}: {
  image: CropSize;
  frame: CropSize;
  zoom: number;
  offset: CropOffset;
}): CropRect {
  const scale = coverScale(image, frame) * zoom;
  if (scale <= 0) {
    return { originX: 0, originY: 0, width: 0, height: 0 };
  }
  const width = frame.width / scale;
  const height = frame.height / scale;
  const centerX = image.width / 2 - offset.x / scale;
  const centerY = image.height / 2 - offset.y / scale;
  return {
    originX: Math.max(0, Math.min(image.width - width, centerX - width / 2)),
    originY: Math.max(0, Math.min(image.height - height, centerY - height / 2)),
    width,
    height,
  };
}

/**
 * Output size for a crop, capping the long edge at `maxSize` while keeping
 * the ratio. Ported from the web SDK `outputSize`.
 *
 * @param crop - The source rectangle being exported.
 * @param maxSize - Cap on the longest output edge, if any.
 * @returns Integer dimensions, at least 1 px per axis.
 */
export function cropOutputSize(crop: CropRect, maxSize?: number): CropSize {
  const { width, height } = crop;
  if (!maxSize || maxSize <= 0 || (width <= maxSize && height <= maxSize)) {
    return { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) };
  }
  const ratio = maxSize / Math.max(width, height);
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}
