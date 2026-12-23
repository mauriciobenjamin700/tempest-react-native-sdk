/**
 * Image preprocessing in plain JavaScript: resize, letterbox, normalize and
 * HWC→CHW packing.
 *
 * Same names and arithmetic contract as `tempest-react-sdk/vision`
 * (`preprocess/image` and the fused `preprocess/pipeline` helpers). The web
 * resamples through a canvas; React Native has none, so resampling is a
 * bilinear filter with half-pixel centres — the `cv2.INTER_LINEAR` convention
 * the Python SDK and Ultralytics use — and the interpolated value is rounded
 * back to an 8-bit pixel before normalization, so the fused path and the
 * composable `resize` → `normalize` → `toCHW` path produce identical tensors.
 *
 * Cost scales with the **output** size (one pass over the model input, four
 * source reads per pixel), not with the source resolution. The source still
 * has to be in memory, so downscale large photos before turning them into
 * pixels.
 */

import { ortRuntime } from '../onnx/runtime';
import type { OrtTensor } from '../onnx/types';
import { ImageLoadError } from './exceptions';
import { RGBImage } from './types';

const INV_255 = 1 / 255;

/** Default letterbox padding: the YOLO grey. */
const YOLO_FILL: readonly [number, number, number] = [114, 114, 114];

/** Per-axis bilinear sampling coefficients. */
interface AxisSamples {
  /** Lower source index per output index. */
  readonly low: Int32Array;
  /** Upper source index per output index. */
  readonly high: Int32Array;
  /** Weight of the upper index per output index. */
  readonly weight: Float32Array;
}

/**
 * Bilinear coefficients for one axis, half-pixel centred and edge-clamped.
 *
 * @param source Source length in pixels.
 * @param target Output length in pixels.
 * @returns Lower/upper indices and weights per output pixel.
 */
function axisSamples(source: number, target: number): AxisSamples {
  const low = new Int32Array(target);
  const high = new Int32Array(target);
  const weight = new Float32Array(target);
  const ratio = source / target;
  for (let i = 0; i < target; i++) {
    const position = Math.min(Math.max((i + 0.5) * ratio - 0.5, 0), source - 1);
    const lower = Math.floor(position);
    low[i] = lower;
    high[i] = Math.min(lower + 1, source - 1);
    weight[i] = position - lower;
  }
  return { low, high, weight };
}

/**
 * Bilinearly resample an image, handing each output pixel to `emit`.
 *
 * @param image Source image.
 * @param width Output width.
 * @param height Output height.
 * @param emit Receives the output coordinates and the rounded RGB values.
 */
function resample(
  image: RGBImage,
  width: number,
  height: number,
  emit: (x: number, y: number, r: number, g: number, b: number) => void,
): void {
  const src = image.data;
  const rowBytes = image.width * 3;
  const xs = axisSamples(image.width, width);
  const ys = axisSamples(image.height, height);
  for (let y = 0; y < height; y++) {
    const top = (ys.low[y] as number) * rowBytes;
    const bottom = (ys.high[y] as number) * rowBytes;
    const wy = ys.weight[y] as number;
    for (let x = 0; x < width; x++) {
      const left = (xs.low[x] as number) * 3;
      const right = (xs.high[x] as number) * 3;
      const wx = xs.weight[x] as number;
      emit(
        x,
        y,
        lerp2(src, top + left, top + right, bottom + left, bottom + right, wx, wy),
        lerp2(src, top + left + 1, top + right + 1, bottom + left + 1, bottom + right + 1, wx, wy),
        lerp2(src, top + left + 2, top + right + 2, bottom + left + 2, bottom + right + 2, wx, wy),
      );
    }
  }
}

/**
 * Interpolate one channel between four source bytes and round to a byte.
 *
 * @param src Source pixels.
 * @param a Offset of the top-left sample.
 * @param b Offset of the top-right sample.
 * @param c Offset of the bottom-left sample.
 * @param d Offset of the bottom-right sample.
 * @param wx Horizontal weight of the right samples.
 * @param wy Vertical weight of the bottom samples.
 * @returns The interpolated value, rounded.
 */
function lerp2(
  src: Uint8Array,
  a: number,
  b: number,
  c: number,
  d: number,
  wx: number,
  wy: number,
): number {
  const tl = src[a] as number;
  const tr = src[b] as number;
  const bl = src[c] as number;
  const br = src[d] as number;
  const upper = tl + (tr - tl) * wx;
  const lower = bl + (br - bl) * wx;
  return Math.round(upper + (lower - upper) * wy);
}

/**
 * Resize an image to `(targetWidth, targetHeight)` with bilinear filtering.
 *
 * @param image Source image.
 * @param targetWidth Output width in pixels.
 * @param targetHeight Output height in pixels.
 * @returns The resized image, or `image` itself when the size already matches.
 * @throws {ImageLoadError} For a non-positive target size.
 */
export function resize(image: RGBImage, targetWidth: number, targetHeight: number): RGBImage {
  if (targetWidth <= 0 || targetHeight <= 0) {
    throw new ImageLoadError(`Invalid resize target ${targetWidth}x${targetHeight}.`);
  }
  if (targetWidth === image.width && targetHeight === image.height) return image;
  const out = new Uint8Array(targetWidth * targetHeight * 3);
  resample(image, targetWidth, targetHeight, (x, y, r, g, b) => {
    const offset = (y * targetWidth + x) * 3;
    out[offset] = r;
    out[offset + 1] = g;
    out[offset + 2] = b;
  });
  return new RGBImage(out, targetWidth, targetHeight);
}

/**
 * Convert a uint8 image to a normalized float32 array (HWC layout preserved).
 *
 * Applies `(pixel * scale - mean) / std` channel-wise.
 *
 * @param image Source image.
 * @param mean Per-channel RGB mean, in `[0, 1]`.
 * @param std Per-channel RGB standard deviation.
 * @param scale Factor applied to each byte first. Defaults to `1 / 255`.
 * @returns `width * height * 3` floats.
 */
export function normalize(
  image: RGBImage,
  mean: readonly [number, number, number],
  std: readonly [number, number, number],
  scale: number = INV_255,
): Float32Array {
  const data = image.data;
  const out = new Float32Array(data.length);
  for (let i = 0; i < data.length; i += 3) {
    out[i] = ((data[i] as number) * scale - mean[0]) / std[0];
    out[i + 1] = ((data[i + 1] as number) * scale - mean[1]) / std[1];
    out[i + 2] = ((data[i + 2] as number) * scale - mean[2]) / std[2];
  }
  return out;
}

/**
 * Convert a uint8 image to a `Float32Array` in `[0, 1]` (HWC layout preserved).
 *
 * @param image Source image.
 * @param scale Factor applied to each byte. Defaults to `1 / 255`.
 * @returns `width * height * 3` floats.
 */
export function toFloat32(image: RGBImage, scale: number = INV_255): Float32Array {
  const data = image.data;
  const out = new Float32Array(data.length);
  for (let i = 0; i < data.length; i++) out[i] = (data[i] as number) * scale;
  return out;
}

/**
 * Transpose interleaved HWC data to planar CHW layout.
 *
 * @param hwc Source array of length `width * height * channels`.
 * @param width Width in pixels.
 * @param height Height in pixels.
 * @param channels Channels per pixel. Defaults to 3.
 * @returns The planar copy.
 * @throws {ImageLoadError} When the length does not match the size.
 */
export function toCHW(
  hwc: Float32Array,
  width: number,
  height: number,
  channels: number = 3,
): Float32Array {
  const expected = width * height * channels;
  if (hwc.length !== expected) {
    throw new ImageLoadError(
      `toCHW: expected length ${expected} for ${width}x${height}x${channels}, got ${hwc.length}.`,
    );
  }
  const chw = new Float32Array(expected);
  const plane = width * height;
  for (let pixel = 0; pixel < plane; pixel++) {
    for (let c = 0; c < channels; c++) {
      chw[c * plane + pixel] = hwc[pixel * channels + c] as number;
    }
  }
  return chw;
}

/**
 * Wrap a float32 buffer into a runtime tensor.
 *
 * @param data Flat values.
 * @param dims Shape.
 * @returns The tensor.
 * @throws {OrtRuntimeUnavailableError} When `onnxruntime-react-native` is missing.
 */
export function toFloat32Tensor(data: Float32Array, dims: readonly number[]): OrtTensor {
  return new (ortRuntime().Tensor)('float32', data, dims);
}

/**
 * Convert an HWC uint8 image to a CHW `Float32Array` scaled to `[0, 1]`
 * (`torchvision.transforms.ToTensor()` semantics).
 *
 * @param image Source image.
 * @returns CHW floats, `width * height * 3` long.
 */
export function toTensor(image: RGBImage): Float32Array {
  return toCHW(toFloat32(image), image.width, image.height, 3);
}

/**
 * Convert an HWC BGR uint8 buffer (OpenCV layout) to the SDK's HWC RGB.
 *
 * @param bgr Flat BGR bytes, `width * height * 3` long.
 * @param width Width in pixels.
 * @param height Height in pixels.
 * @returns The RGB image.
 * @throws {ImageLoadError} When the length does not match the size.
 */
export function fromCv2(bgr: Uint8Array, width: number, height: number): RGBImage {
  if (bgr.length !== width * height * 3) {
    throw new ImageLoadError(
      `fromCv2: data length ${bgr.length} does not match width * height * 3 = ${width * height * 3}.`,
    );
  }
  const rgb = new Uint8Array(bgr.length);
  for (let i = 0; i < bgr.length; i += 3) {
    rgb[i] = bgr[i + 2] as number;
    rgb[i + 1] = bgr[i + 1] as number;
    rgb[i + 2] = bgr[i] as number;
  }
  return new RGBImage(rgb, width, height);
}

/**
 * Convert the SDK's HWC RGB image to an HWC BGR buffer (OpenCV layout).
 *
 * @param image Source image.
 * @returns BGR bytes.
 */
export function toCv2(image: RGBImage): Uint8Array {
  const rgb = image.data;
  const bgr = new Uint8Array(rgb.length);
  for (let i = 0; i < rgb.length; i += 3) {
    bgr[i] = rgb[i + 2] as number;
    bgr[i + 1] = rgb[i + 1] as number;
    bgr[i + 2] = rgb[i] as number;
  }
  return bgr;
}

/** What {@link letterbox} produced, and how to map coordinates back. */
export interface LetterboxResult {
  /** The padded image at the target size. */
  readonly image: RGBImage;
  /** The factor applied to the original image (`< 1` if downscaled). */
  readonly scale: number;
  /** Horizontal padding in pixels (left side; right side has the same or +1). */
  readonly padLeft: number;
  /** Vertical padding in pixels (top side). */
  readonly padTop: number;
}

/**
 * Geometry of a letterbox: scaled size and padding.
 *
 * @param width Source width.
 * @param height Source height.
 * @param targetWidth Output width.
 * @param targetHeight Output height.
 * @returns Scale, scaled size and top-left padding.
 */
function letterboxGeometry(
  width: number,
  height: number,
  targetWidth: number,
  targetHeight: number,
): { scale: number; newW: number; newH: number; padLeft: number; padTop: number } {
  const scale = Math.min(targetWidth / width, targetHeight / height);
  const newW = Math.max(1, Math.round(width * scale));
  const newH = Math.max(1, Math.round(height * scale));
  return {
    scale,
    newW,
    newH,
    padLeft: Math.floor((targetWidth - newW) / 2),
    padTop: Math.floor((targetHeight - newH) / 2),
  };
}

/**
 * Resize preserving aspect ratio, padding to `(targetWidth, targetHeight)`
 * with a constant fill colour — standard YOLO preprocessing.
 *
 * @param image Source image.
 * @param targetWidth Output width.
 * @param targetHeight Output height.
 * @param fill RGB padding colour. Defaults to the YOLO grey.
 * @returns The padded image plus the scale and padding to undo it.
 */
export function letterbox(
  image: RGBImage,
  targetWidth: number,
  targetHeight: number,
  fill: readonly [number, number, number] = YOLO_FILL,
): LetterboxResult {
  const { scale, newW, newH, padLeft, padTop } = letterboxGeometry(
    image.width,
    image.height,
    targetWidth,
    targetHeight,
  );
  const resized = resize(image, newW, newH);
  const out = new Uint8Array(targetWidth * targetHeight * 3);
  for (let i = 0; i < out.length; i += 3) {
    out[i] = fill[0];
    out[i + 1] = fill[1];
    out[i + 2] = fill[2];
  }
  const rowBytes = newW * 3;
  for (let y = 0; y < newH; y++) {
    const srcOffset = y * rowBytes;
    const dstOffset = ((padTop + y) * targetWidth + padLeft) * 3;
    out.set(resized.data.subarray(srcOffset, srcOffset + rowBytes), dstOffset);
  }
  return { image: new RGBImage(out, targetWidth, targetHeight), scale, padLeft, padTop };
}

/** Planar tensor data produced by {@link resizeToTensorData}. */
export interface FusedResizeResult {
  /** CHW floats, `3 * targetWidth * targetHeight` long. */
  readonly data: Float32Array;
  /** Whether the caller's `out` buffer was filled instead of a new one. */
  readonly reused: boolean;
}

/** Planar tensor data produced by {@link letterboxToTensorData}. */
export interface FusedLetterboxResult extends FusedResizeResult {
  /** The factor applied to the original image. */
  readonly scale: number;
  /** Horizontal padding in input-tensor pixels. */
  readonly padLeft: number;
  /** Vertical padding in input-tensor pixels. */
  readonly padTop: number;
}

/**
 * Pick the destination buffer.
 *
 * @param length Required length.
 * @param out Buffer offered by the caller.
 * @returns The buffer and whether it is the caller's.
 */
function destination(
  length: number,
  out: Float32Array | undefined,
): { data: Float32Array; reused: boolean } {
  if (out !== undefined && out.length === length) return { data: out, reused: true };
  return { data: new Float32Array(length), reused: false };
}

/**
 * Write normalized interleaved pixels into a planar float buffer.
 *
 * The expression is `(value / 255 - mean) / std`, evaluated in that order so
 * the result matches the composable `normalize` → `toCHW` path bit for bit.
 *
 * @param rgba Source pixels, `stride` bytes per pixel, `width * height` long.
 * @param width Image width in pixels.
 * @param height Image height in pixels.
 * @param mean Per-channel RGB mean, already in `[0, 1]`.
 * @param std Per-channel RGB standard deviation.
 * @param out Destination buffer, `3 * width * height` long.
 * @param stride Bytes per source pixel: 4 for RGBA, 3 for packed RGB.
 */
export function writePlanarFloat32(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  mean: readonly [number, number, number],
  std: readonly [number, number, number],
  out: Float32Array,
  stride: number = 4,
): void {
  const plane = width * height;
  for (let pixel = 0, offset = 0; pixel < plane; pixel++, offset += stride) {
    out[pixel] = ((rgba[offset] as number) * INV_255 - mean[0]) / std[0];
    out[plane + pixel] = ((rgba[offset + 1] as number) * INV_255 - mean[1]) / std[1];
    out[2 * plane + pixel] = ((rgba[offset + 2] as number) * INV_255 - mean[2]) / std[2];
  }
}

/**
 * Resize and normalize an image straight into planar float32, in one pass.
 *
 * @param image Source image.
 * @param targetWidth Model input width.
 * @param targetHeight Model input height.
 * @param mean Per-channel RGB mean in `[0, 1]`. Defaults to no shift.
 * @param std Per-channel RGB standard deviation. Defaults to no scaling.
 * @param out React Native extension: a buffer to fill instead of allocating,
 *   used when its length matches. A camera loop passes the previous frame's
 *   buffer once its run has resolved.
 * @returns The tensor data.
 */
export function resizeToTensorData(
  image: RGBImage,
  targetWidth: number,
  targetHeight: number,
  mean: readonly [number, number, number] = [0, 0, 0],
  std: readonly [number, number, number] = [1, 1, 1],
  out?: Float32Array,
): FusedResizeResult {
  const plane = targetWidth * targetHeight;
  const { data, reused } = destination(3 * plane, out);
  resample(image, targetWidth, targetHeight, (x, y, r, g, b) => {
    const pixel = y * targetWidth + x;
    data[pixel] = (r * INV_255 - mean[0]) / std[0];
    data[plane + pixel] = (g * INV_255 - mean[1]) / std[1];
    data[2 * plane + pixel] = (b * INV_255 - mean[2]) / std[2];
  });
  return { data, reused };
}

/**
 * Letterbox an image straight into planar float32 in `[0, 1]`, in one pass.
 *
 * @param image Source image.
 * @param targetWidth Model input width.
 * @param targetHeight Model input height.
 * @param fill RGB padding colour. Defaults to the YOLO grey.
 * @param out React Native extension: a buffer to fill instead of allocating —
 *   see {@link resizeToTensorData}.
 * @returns The tensor data plus the scale and padding to undo the letterbox.
 */
export function letterboxToTensorData(
  image: RGBImage,
  targetWidth: number,
  targetHeight: number,
  fill: readonly [number, number, number] = YOLO_FILL,
  out?: Float32Array,
): FusedLetterboxResult {
  const { scale, newW, newH, padLeft, padTop } = letterboxGeometry(
    image.width,
    image.height,
    targetWidth,
    targetHeight,
  );
  const plane = targetWidth * targetHeight;
  const { data, reused } = destination(3 * plane, out);
  data.fill(fill[0] * INV_255, 0, plane);
  data.fill(fill[1] * INV_255, plane, 2 * plane);
  data.fill(fill[2] * INV_255, 2 * plane, 3 * plane);
  resample(image, newW, newH, (x, y, r, g, b) => {
    const pixel = (y + padTop) * targetWidth + x + padLeft;
    data[pixel] = r * INV_255;
    data[plane + pixel] = g * INV_255;
    data[2 * plane + pixel] = b * INV_255;
  });
  return { data, reused, scale, padLeft, padTop };
}

/**
 * Build a zero-filled CHW tensor payload for a warm-up run.
 *
 * @param width Model input width in pixels.
 * @param height Model input height in pixels.
 * @returns `3 * width * height` zeros.
 */
export function zeroTensorData(width: number, height: number): Float32Array {
  return new Float32Array(3 * height * width);
}
