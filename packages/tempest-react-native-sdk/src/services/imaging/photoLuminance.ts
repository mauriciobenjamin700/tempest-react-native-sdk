import { computeImageLuminance, LUMINANCE_SAMPLE_MAX_EDGE } from '../capture/luminance';
import { decodePng } from './png/decodePng';
import { resizeImage } from './transform';
import type { ImageSource } from './types';

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Downscale a photo to a PNG fitting inside a `256 × 256` box with
 * `expo-image-manipulator`, decode it in JavaScript, and return its mean
 * BT.709 luminance on the 0–255 scale.
 *
 * The downscaled PNG file created by `expo-image-manipulator` remains in the
 * app cache directory until the operating system clears it.
 *
 * @param source - Local photo URI (or `data:` URI) supported by `expo-image-manipulator`.
 * @returns Mean BT.709 luminance in `[0, 255]`.
 * @throws {ImagingUnavailableError} When `expo-image-manipulator` is unavailable.
 * @throws {ImageDecodeError} When the source cannot be loaded or the PNG cannot be decoded.
 * @throws {ImageEncodeError} When the resized PNG cannot be encoded.
 */
export async function measurePhotoLuminance(source: ImageSource): Promise<number> {
  const resized = await resizeImage(source, {
    width: LUMINANCE_SAMPLE_MAX_EDGE,
    height: LUMINANCE_SAMPLE_MAX_EDGE,
    fit: 'contain',
    type: 'image/png',
  });
  const bytes = base64ToUint8Array(resized.base64);
  const decoded = decodePng(bytes);
  return computeImageLuminance(decoded);
}
