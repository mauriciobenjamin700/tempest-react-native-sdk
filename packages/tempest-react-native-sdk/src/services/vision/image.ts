/**
 * Image inputs — turn raw pixels into the canonical {@link RGBImage}.
 *
 * The web SDK decodes URLs, `Blob`s and DOM elements through a canvas. React
 * Native has no canvas and no API in the Expo SDK that returns decoded pixels:
 * `expo-image-manipulator` resizes, crops and re-encodes, but only hands back a
 * file URI or JPEG/PNG base64. So the tasks take pixels, not files.
 *
 * Ways to get them:
 *
 * - A frame processor (`react-native-vision-camera`'s `frame.toArrayBuffer()`
 *   on an RGB/RGBA pixel format) or a GL readback (`expo-gl`'s
 *   `gl.readPixels`), both RGBA.
 * - A still photo: shrink it first with `expo-image-manipulator`
 *   (`resize` → `saveAsync({ format: SaveFormat.PNG, base64: true })`), then
 *   decode the PNG with a pure-JS decoder of your choice into RGBA.
 * - Pixels from a server or another model, already in memory.
 *
 * Downscaling before decoding matters: the tasks resize to the model's input
 * (224 or 640 pixels) anyway, and a 12 MP photo is 48 MB of RGBA.
 */

import { ImageLoadError } from './exceptions';
import { RGBImage } from './types';

/** Channel layout of a raw pixel buffer. */
export type PixelFormat = 'rgb' | 'rgba' | 'bgr' | 'bgra';

/**
 * Raw interleaved 8-bit pixels, row-major, top to bottom.
 *
 * Structurally compatible with a DOM `ImageData` (`data`, `width`, `height`,
 * RGBA), so code shared with the web keeps compiling.
 */
export interface PixelData {
  /** The pixels: `width * height * channels` bytes. */
  readonly data: Uint8Array | Uint8ClampedArray | ArrayBuffer;
  /** Width in pixels. */
  readonly width: number;
  /** Height in pixels. */
  readonly height: number;
  /**
   * Channel layout. Defaults to `"rgb"` when the buffer holds 3 bytes per
   * pixel and `"rgba"` when it holds 4. Alpha is dropped, not composited.
   */
  readonly format?: PixelFormat;
}

/**
 * Anything the vision tasks accept as an image.
 *
 * Narrower than the web SDK's `ImageInput`, which also takes URLs, `Blob`s and
 * DOM elements — see the module docs for how to get pixels on a device.
 */
export type ImageInput = RGBImage | PixelData;

/**
 * A decoded input, plus whether the SDK owns its buffer.
 *
 * Internal to the SDK: tasks need {@link owned} to decide whether per-detection
 * crops may be taken lazily.
 */
export interface LoadedImage {
  /** The input as the canonical HWC RGB image. */
  readonly image: RGBImage;
  /**
   * Whether {@link image}'s buffer was allocated here rather than passed in.
   *
   * A buffer the caller handed over is theirs, and a camera loop may refill it
   * every frame; anything derived from it lazily would then read a later
   * frame, so lazy crops are only taken on owned buffers.
   */
  readonly owned: boolean;
}

/**
 * Bytes per pixel and channel order of a format.
 *
 * @param format The layout.
 * @returns Stride and whether red and blue are swapped.
 */
function layoutOf(format: PixelFormat): { stride: 3 | 4; bgr: boolean } {
  return {
    stride: format === 'rgba' || format === 'bgra' ? 4 : 3,
    bgr: format === 'bgr' || format === 'bgra',
  };
}

/**
 * Decide the format of a buffer that did not name one.
 *
 * @param length Buffer length in bytes.
 * @param width Width in pixels.
 * @param height Height in pixels.
 * @returns The inferred format.
 * @throws {@link ImageLoadError} When the length fits neither 3 nor 4 bytes per pixel.
 */
function inferFormat(length: number, width: number, height: number): PixelFormat {
  if (length === width * height * 3) return 'rgb';
  if (length === width * height * 4) return 'rgba';
  throw new ImageLoadError(
    `Pixel buffer of ${length} bytes fits neither RGB (${width * height * 3}) nor RGBA ` +
      `(${width * height * 4}) for a ${width}x${height} image.`,
  );
}

/**
 * Turn an input into an {@link RGBImage}, reporting who owns the buffer.
 *
 * An `RGBImage` and an RGB buffer are wrapped without copying; any other
 * layout is converted into a new buffer.
 *
 * @param input The image.
 * @returns The image and its ownership.
 * @throws {@link ImageLoadError} For a string, a malformed buffer or a
 *   non-positive size.
 */
export function loadImageSource(input: ImageInput): LoadedImage {
  if (input instanceof RGBImage) return { image: input, owned: false };
  if (typeof input !== 'object' || input === null || !('data' in input)) {
    throw new ImageLoadError(
      typeof input === 'string'
        ? 'On React Native the vision tasks take pixels, not a URI: decode the image into an ' +
            'RGBImage or { data, width, height } first (see the tempest-react-native-sdk/vision docs).'
        : 'Unsupported image input: expected an RGBImage or { data, width, height }.',
    );
  }
  const { width, height } = input;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new ImageLoadError(`Invalid image size ${width}x${height}.`);
  }
  const bytes = ArrayBuffer.isView(input.data)
    ? new Uint8Array(input.data.buffer, input.data.byteOffset, input.data.byteLength)
    : new Uint8Array(input.data);
  const format = input.format ?? inferFormat(bytes.length, width, height);
  const { stride, bgr } = layoutOf(format);
  if (bytes.length !== width * height * stride) {
    throw new ImageLoadError(
      `A ${width}x${height} ${format} image needs ${width * height * stride} bytes, got ${bytes.length}.`,
    );
  }
  if (stride === 3 && !bgr) return { image: new RGBImage(bytes, width, height), owned: false };

  const rgb = new Uint8Array(width * height * 3);
  const red = bgr ? 2 : 0;
  const blue = bgr ? 0 : 2;
  for (let src = 0, dst = 0; dst < rgb.length; src += stride, dst += 3) {
    rgb[dst] = bytes[src + red] as number;
    rgb[dst + 1] = bytes[src + 1] as number;
    rgb[dst + 2] = bytes[src + blue] as number;
  }
  return { image: new RGBImage(rgb, width, height), owned: true };
}

/**
 * Load an image input into a HWC uint8 RGB image.
 *
 * Same name and promise shape as `loadImage` in `tempest-react-sdk/vision`;
 * the accepted inputs are the React Native ones ({@link ImageInput}).
 *
 * @param input The image.
 * @returns The canonical image.
 * @throws {@link ImageLoadError} When the input cannot be read.
 */
export async function loadImage(input: ImageInput): Promise<RGBImage> {
  return loadImageSource(input).image;
}
