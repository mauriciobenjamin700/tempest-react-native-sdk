import type { ImageManipulatorContext } from 'expo-image-manipulator';
import { Platform } from 'react-native';

import { isDevBuild } from '../utils/devMode';
import { renderImage, withImage } from './engine';
import type { CropRect, EncodeOptions, ImageInfo, ImageSource, ProcessedImage, ResizeFit, ResizeOptions } from './types';

/** Fill used where a format has no alpha channel or a `pad` letterbox is drawn. */
export const DEFAULT_BACKGROUND = '#ffffff';

type Box = { width: number; height: number };

/**
 * Compute the output size and where the scaled source lands — the same layout
 * the web SDK draws on a canvas.
 *
 * @param source - Source dimensions.
 * @param box - Requested width and/or height.
 * @param fit - The fit mode.
 * @param withoutEnlargement - Never upscale.
 * @returns The surface size and the drawn rectangle.
 */
export function layoutResize(
  source: Box,
  box: { width?: number; height?: number },
  fit: ResizeFit,
  withoutEnlargement: boolean
): { surface: Box; draw: Box & { x: number; y: number } } {
  const ratio = source.width / source.height;
  let targetWidth = box.width ?? (box.height !== undefined ? box.height * ratio : source.width);
  let targetHeight = box.height ?? (box.width !== undefined ? box.width / ratio : source.height);
  if (withoutEnlargement) {
    const scale = Math.min(1, source.width / targetWidth, source.height / targetHeight);
    targetWidth *= scale;
    targetHeight *= scale;
  }
  targetWidth = Math.max(1, Math.round(targetWidth));
  targetHeight = Math.max(1, Math.round(targetHeight));
  if (fit === 'fill') {
    return {
      surface: { width: targetWidth, height: targetHeight },
      draw: { x: 0, y: 0, width: targetWidth, height: targetHeight },
    };
  }
  const scale =
    fit === 'cover'
      ? Math.max(targetWidth / source.width, targetHeight / source.height)
      : Math.min(targetWidth / source.width, targetHeight / source.height);
  const drawWidth = Math.max(1, Math.round(source.width * scale));
  const drawHeight = Math.max(1, Math.round(source.height * scale));
  if (fit === 'contain') {
    return {
      surface: { width: drawWidth, height: drawHeight },
      draw: { x: 0, y: 0, width: drawWidth, height: drawHeight },
    };
  }
  return {
    surface: { width: targetWidth, height: targetHeight },
    draw: {
      x: Math.round((targetWidth - drawWidth) / 2),
      y: Math.round((targetHeight - drawHeight) / 2),
      width: drawWidth,
      height: drawHeight,
    },
  };
}

let warnedPad = false;

/**
 * Say once, in development, that `pad` cannot letterbox on this platform.
 *
 * `expo-image-manipulator` implements `extent` on web only and has no other
 * way to grow the canvas, so on Android/iOS the result is the `contain`
 * image, without the filled bands, and smaller than the box.
 */
function warnPadUnsupported(): void {
  if (warnedPad || !isDevBuild()) return;
  warnedPad = true;
  console.warn(
    '[imaging] resizeImage fit "pad" cannot letterbox on Android/iOS (expo-image-manipulator ' +
      'has no native extent), so it returns the "contain" image without the background bands. ' +
      'Draw the bands in the layout, or pad on the server.',
  );
}

/**
 * Resize (and re-encode) an image into a box with `contain`, `cover`, `fill`
 * or `pad`, never upscaling unless `withoutEnlargement: false`. Same options
 * as the web SDK; `pad` letterboxes only on web (`extent` is web-only in
 * `expo-image-manipulator`) and behaves like `contain` on Android/iOS, where
 * a development build warns once. Re-encoding drops EXIF, GPS included.
 *
 * @param source - The image URI.
 * @param options - Box, fit and encoding.
 * @returns The processed image.
 */
export function resizeImage(source: ImageSource, options: ResizeOptions = {}): Promise<ProcessedImage> {
  return withImage(source, (image) => {
    const fit = options.fit ?? 'contain';
    const { surface, draw } = layoutResize(
      image,
      { width: options.width, height: options.height },
      fit,
      options.withoutEnlargement !== false
    );
    const apply = (context: ImageManipulatorContext): ImageManipulatorContext => {
      const resized = context.resize({ width: draw.width, height: draw.height });
      if (fit === 'cover') {
        return resized.crop({ originX: -draw.x, originY: -draw.y, width: surface.width, height: surface.height });
      }
      if (fit === 'pad') {
        if (Platform.OS !== 'web') {
          warnPadUnsupported();
          return resized;
        }
        return resized.extent({
          originX: -draw.x,
          originY: -draw.y,
          width: surface.width,
          height: surface.height,
          backgroundColor: options.background ?? DEFAULT_BACKGROUND,
        });
      }
      return resized;
    };
    return renderImage(image, apply, options);
  });
}

/**
 * Crop a rectangle (clamped to the image) and re-encode.
 *
 * @param source - The image URI.
 * @param rect - Rectangle in source pixels.
 * @param options - Encoding.
 * @returns The processed image.
 */
export function cropImage(source: ImageSource, rect: CropRect, options: EncodeOptions = {}): Promise<ProcessedImage> {
  return withImage(source, (image) => {
    const x = Math.max(0, Math.min(Math.round(rect.x), image.width - 1));
    const y = Math.max(0, Math.min(Math.round(rect.y), image.height - 1));
    const width = Math.max(1, Math.min(Math.round(rect.width), image.width - x));
    const height = Math.max(1, Math.min(Math.round(rect.height), image.height - y));
    return renderImage(image, (context) => context.crop({ originX: x, originY: y, width, height }), options);
  });
}

/**
 * Rotate by a multiple of 90 degrees (clockwise for positive values).
 *
 * @param source - The image URI.
 * @param degrees - A multiple of 90.
 * @param options - Encoding.
 * @returns The processed image.
 * @throws {RangeError} For an angle that is not a multiple of 90.
 */
export async function rotateImage(source: ImageSource, degrees: number, options: EncodeOptions = {}): Promise<ProcessedImage> {
  if (degrees % 90 !== 0) {
    throw new RangeError(`rotateImage takes multiples of 90 degrees; got ${degrees}.`);
  }
  const turns = (((degrees / 90) % 4) + 4) % 4;
  return withImage(source, (image) => renderImage(image, (context) => context.rotate(turns * 90), options));
}

/**
 * Mirror an image horizontally and/or vertically.
 *
 * @param source - The image URI.
 * @param axes - Which axes to flip.
 * @param options - Encoding.
 * @returns The processed image.
 */
export function flipImage(
  source: ImageSource,
  axes: { horizontal?: boolean; vertical?: boolean },
  options: EncodeOptions = {}
): Promise<ProcessedImage> {
  return withImage(source, (image) =>
    renderImage(
      image,
      (context) => {
        const horizontal = axes.horizontal === true ? context.flip('horizontal') : context;
        return axes.vertical === true ? horizontal.flip('vertical') : horizontal;
      },
      options
    )
  );
}

/**
 * Guess the MIME type from a data URI or a file extension.
 *
 * @param source - The image URI.
 * @returns The type, or `""` when unknown.
 */
function typeOf(source: string): string {
  const data = /^data:([^;,]+)/.exec(source);
  if (data) return data[1];
  const extension = /\.([a-z0-9]+)(?:[?#].*)?$/i.exec(source)?.[1]?.toLowerCase();
  const known: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', gif: 'image/gif' };
  return extension ? (known[extension] ?? '') : '';
}

/**
 * Read dimensions, type and size of an image without re-encoding it.
 * Native divergence: takes a URI; `bytes` is read with `fetch` (which serves
 * `file://` and `data:` URIs on every platform) and is `0` when it cannot be.
 *
 * @param source - The image URI.
 * @returns Width, height, type, bytes and aspect ratio.
 */
export async function readImageInfo(source: ImageSource): Promise<ImageInfo> {
  const { width, height } = await withImage(source, async (image) => ({ width: image.width, height: image.height }));
  let bytes = 0;
  try {
    bytes = (await (await fetch(source)).blob()).size;
  } catch {
    bytes = 0;
  }
  return { width, height, type: typeOf(source), bytes, aspectRatio: width / height };
}
