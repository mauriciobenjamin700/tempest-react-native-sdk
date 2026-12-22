import { renderImage, withImage } from './engine';
import { resizeImage } from './transform';
import type { CompressOptions, EncodeOptions, ImageSource, ProcessedImage } from './types';

/** Binary-search steps of {@link compressToTarget}. */
export const DEFAULT_COMPRESS_STEPS = 6;
/** Lowest quality {@link compressToTarget} tries. */
export const DEFAULT_MIN_QUALITY = 0.4;
/** Highest quality {@link compressToTarget} tries. */
export const DEFAULT_MAX_QUALITY = 0.92;

/** Result of {@link compressToTarget}. */
export interface CompressedImage extends ProcessedImage {
  /** The quality it settled on. */
  readonly quality: number;
  /** How many encodes it took. */
  readonly attempts: number;
  /** Whether it fits `maxBytes` (`false` is reported, not thrown). */
  readonly withinBudget: boolean;
}

/**
 * Resize and binary-search the encode quality until the image fits `maxBytes`
 * — same algorithm and result as the web SDK.
 *
 * PNG is lossless and its encoder ignores `quality`, so for `type:
 * "image/png"` the search could only repeat the same encode: one encode is
 * done (`attempts: 1`, `quality` = `maxQuality`) and `withinBudget` says
 * whether it fits. To shrink a PNG, lower `width`/`height` or encode as
 * JPEG/WebP.
 *
 * @param source - The image URI.
 * @param options - Byte budget, quality bounds and resize options.
 * @returns The compressed image with the quality it used.
 */
export async function compressToTarget(source: ImageSource, options: CompressOptions): Promise<CompressedImage> {
  const minQuality = options.minQuality ?? DEFAULT_MIN_QUALITY;
  const maxQuality = options.maxQuality ?? DEFAULT_MAX_QUALITY;
  const steps = Math.max(1, options.steps ?? DEFAULT_COMPRESS_STEPS);
  let low = minQuality;
  let high = maxQuality;
  let attempts = 1;
  const first = await resizeImage(source, { ...options, quality: maxQuality });
  if (first.bytes <= options.maxBytes || options.type === 'image/png') {
    return { ...first, quality: maxQuality, attempts, withinBudget: first.bytes <= options.maxBytes };
  }
  let fitting: ProcessedImage | null = null;
  let fittingQuality = minQuality;
  for (let step = 0; step < steps; step += 1) {
    const quality = (low + high) / 2;
    const candidate = await resizeImage(source, { ...options, quality });
    attempts += 1;
    if (candidate.bytes <= options.maxBytes) {
      fitting = candidate;
      fittingQuality = quality;
      low = quality;
    } else {
      high = quality;
    }
  }
  if (fitting !== null) return { ...fitting, quality: fittingQuality, attempts, withinBudget: true };
  const smallest = await resizeImage(source, { ...options, quality: minQuality });
  attempts += 1;
  return { ...smallest, quality: minQuality, attempts, withinBudget: smallest.bytes <= options.maxBytes };
}

/** One thumbnail to produce. */
export interface ThumbnailSpec {
  /** Name to find it by in the result. */
  readonly name: string;
  /** Longest edge in pixels. */
  readonly size: number;
  /** Format and quality, overriding the shared options. */
  readonly encode?: EncodeOptions;
}

/** A produced thumbnail. */
export interface Thumbnail extends ProcessedImage {
  readonly name: string;
}

/**
 * Produce several downscaled copies from one decode.
 *
 * @param source - The image URI.
 * @param specs - Names and longest edges.
 * @param options - Shared encoding.
 * @returns The thumbnails, in `specs` order.
 */
export function createThumbnails(
  source: ImageSource,
  specs: readonly ThumbnailSpec[],
  options: EncodeOptions = {}
): Promise<Thumbnail[]> {
  return withImage(source, async (image) => {
    const results: Thumbnail[] = [];
    for (const spec of specs) {
      const scale = Math.min(1, spec.size / Math.max(image.width, image.height));
      const width = Math.max(1, Math.round(image.width * scale));
      const height = Math.max(1, Math.round(image.height * scale));
      const encoded = await renderImage(image, (context) => context.resize({ width, height }), {
        ...options,
        ...spec.encode,
      });
      results.push({ ...encoded, name: spec.name });
    }
    return results;
  });
}
