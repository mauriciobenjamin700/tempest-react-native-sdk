import { loadImageSource, type ImageInput } from '../vision/image';
import { RGBImage } from '../vision/types';

/**
 * Longest edge (in pixels) used when downscaling a photo before measuring its
 * luminance. Matches `tempest-react-sdk`'s capture luminance sampling size.
 */
export const LUMINANCE_SAMPLE_MAX_EDGE = 256;

/**
 * Pixel input accepted by {@link computeImageLuminance}.
 *
 * Native divergence: unlike the web SDK (which also accepts URLs, `Blob`s and
 * DOM elements and downscales them on a canvas), React Native measures pixels
 * already decoded in memory. To measure a photo URI, call
 * `measurePhotoLuminance` from `tempest-react-native-sdk/imaging`.
 */
export type LuminanceSource = ImageInput;

/**
 * Raised when a captured image falls below the caller's minimum luminance
 * threshold. `name` is a literal string so minifiers cannot mangle it.
 */
export class LowLuminanceError extends Error {
  /** Measured mean BT.709 luminance on the 0–255 scale. */
  readonly luminance: number;
  /** Minimum acceptable luminance supplied by the caller. */
  readonly threshold: number;

  /**
   * Create a low-luminance error.
   *
   * @param luminance - Measured mean luminance (0–255).
   * @param threshold - Required minimum luminance (0–255).
   */
  constructor(luminance: number, threshold: number) {
    super('Image is too dark to analyse. Capture again in a brighter environment.');
    this.name = 'LowLuminanceError';
    this.luminance = luminance;
    this.threshold = threshold;
  }
}

function isEmptySource(source: LuminanceSource): boolean {
  if (source instanceof RGBImage) {
    return source.width === 0 || source.height === 0;
  }
  if (typeof source !== 'object' || source === null || !('data' in source)) {
    return false;
  }
  const { width, height, data } = source;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 0 || height < 0) {
    return false;
  }
  if (width !== 0 && height !== 0) {
    return false;
  }
  return data.byteLength === 0;
}

/**
 * Compute the mean BT.709 luminance of an image on the 0–255 scale using
 * `0.2126 * R + 0.7152 * G + 0.0722 * B`.
 *
 * Native divergence: this function does not downscale the image; callers must
 * pass an already-downscaled pixel buffer (for example with max edge
 * {@link LUMINANCE_SAMPLE_MAX_EDGE}). Use `measurePhotoLuminance` from
 * `tempest-react-native-sdk/imaging` when starting from a photo URI.
 *
 * @param source - Decoded RGB/RGBA pixels or an {@link RGBImage}.
 * @returns Mean luminance in `[0, 255]`, or `0` when width or height is `0`.
 * @throws {ImageLoadError} When the input is not a valid pixel buffer.
 */
export function computeImageLuminance(source: LuminanceSource): number {
  if (isEmptySource(source)) return 0;
  const { image } = loadImageSource(source);
  const { data, width, height } = image;
  const pixelCount = width * height;
  if (pixelCount === 0) return 0;

  let sum = 0;
  for (let i = 0; i < data.length; i += 3) {
    sum += 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!;
  }
  return sum / pixelCount;
}

/**
 * Check whether a measured luminance meets the required minimum threshold.
 *
 * @param luminance - Measured mean luminance (0–255).
 * @param threshold - Required minimum luminance (0–255).
 * @returns `true` when `luminance >= threshold`.
 */
export function isLuminanceAcceptable(luminance: number, threshold: number): boolean {
  return luminance >= threshold;
}
