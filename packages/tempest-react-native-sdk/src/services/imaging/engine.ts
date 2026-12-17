import {
  ImageManipulator,
  SaveFormat,
  type ImageManipulatorContext,
  type ImageRef,
} from 'expo-image-manipulator';

import {
  ImageDecodeError,
  ImageEncodeError,
  ImagingUnavailableError,
  UnsupportedImageTypeError,
} from './exceptions';
import type { EncodeOptions, ImageSource, ImageType, ProcessedImage } from './types';

/** Default encode quality. */
export const DEFAULT_QUALITY = 0.85;

/** Default output type. */
export const DEFAULT_TYPE: ImageType = 'image/jpeg';

const FORMATS: Partial<Record<ImageType, SaveFormat>> = {
  'image/jpeg': SaveFormat.JPEG,
  'image/png': SaveFormat.PNG,
  'image/webp': SaveFormat.WEBP,
};

/**
 * Bytes carried by a base64 string.
 *
 * @param base64 - Standard base64, possibly padded.
 * @returns The decoded length.
 */
export function base64ByteLength(base64: string): number {
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

/**
 * Release a native shared object, ignoring runtimes without `release`.
 *
 * @param object - A context or image ref.
 */
function release(object: { release?: () => void } | null | undefined): void {
  try {
    object?.release?.();
  } catch {
    return;
  }
}

/**
 * Decode a source into a native image.
 *
 * @param source - The image URI.
 * @returns The rendered image ref (caller releases it).
 * @throws {ImagingUnavailableError} When the native module is missing.
 * @throws {ImageDecodeError} When it cannot be loaded.
 */
export async function loadImage(source: ImageSource): Promise<ImageRef> {
  if (typeof ImageManipulator?.manipulate !== 'function') {
    throw new ImagingUnavailableError('expo-image-manipulator is not available in this runtime.');
  }
  const context = ImageManipulator.manipulate(source);
  try {
    return await context.renderAsync();
  } catch (error) {
    throw new ImageDecodeError(`Could not decode image: ${source}`, { cause: error });
  } finally {
    release(context);
  }
}

/**
 * Apply transforms to a loaded image and encode the result.
 *
 * @param image - The loaded image (released by the caller).
 * @param apply - Chains transforms on the context.
 * @param options - Output type and quality.
 * @returns The processed image.
 * @throws {UnsupportedImageTypeError} For a type the platform cannot encode.
 * @throws {ImageEncodeError} When encoding fails.
 */
export async function renderImage(
  image: ImageRef,
  apply: (context: ImageManipulatorContext) => ImageManipulatorContext,
  options: EncodeOptions = {}
): Promise<ProcessedImage> {
  const type = options.type ?? DEFAULT_TYPE;
  const format = FORMATS[type];
  if (!format) throw new UnsupportedImageTypeError(`This platform cannot encode ${type}.`);
  const context = apply(ImageManipulator.manipulate(image));
  let rendered: ImageRef | null = null;
  try {
    rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({
      format,
      compress: options.quality ?? DEFAULT_QUALITY,
      base64: true,
    });
    const base64 = saved.base64 ?? '';
    return {
      uri: saved.uri,
      base64,
      width: saved.width,
      height: saved.height,
      type,
      bytes: base64ByteLength(base64),
    };
  } catch (error) {
    if (error instanceof UnsupportedImageTypeError) throw error;
    throw new ImageEncodeError(`Could not encode image as ${type}.`, { cause: error });
  } finally {
    release(context);
    release(rendered);
  }
}

/**
 * Load `source`, run `work` with it, and release it afterwards.
 *
 * @param source - The image URI.
 * @param work - What to do with the loaded image.
 * @returns What `work` returns.
 */
export async function withImage<T>(source: ImageSource, work: (image: ImageRef) => Promise<T>): Promise<T> {
  const image = await loadImage(source);
  try {
    return await work(image);
  } finally {
    release(image);
  }
}

/**
 * Whether the platform encodes `type` (JPEG, PNG and WebP; not AVIF).
 *
 * @param type - The format.
 * @returns Whether {@link encodeImage} can produce it.
 */
export async function supportsImageType(type: ImageType): Promise<boolean> {
  return FORMATS[type] !== undefined;
}

/**
 * The first encodable format of `preferences`, falling back to JPEG.
 *
 * @param preferences - Formats in preference order.
 * @returns The chosen format.
 */
export async function bestSupportedType(
  preferences: readonly ImageType[] = ['image/webp', 'image/jpeg']
): Promise<ImageType> {
  for (const type of preferences) {
    if (await supportsImageType(type)) return type;
  }
  return 'image/jpeg';
}

/**
 * Re-encode an image in another format or quality. Re-encoding drops EXIF —
 * including GPS coordinates — as on web.
 *
 * @param source - The image URI.
 * @param options - Output type and quality.
 * @returns The processed image.
 */
export function encodeImage(source: ImageSource, options: EncodeOptions = {}): Promise<ProcessedImage> {
  return withImage(source, (image) => renderImage(image, (context) => context, options));
}
