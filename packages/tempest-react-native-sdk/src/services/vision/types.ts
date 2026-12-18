/**
 * Public output types returned by the SDK's vision tasks.
 *
 * These types form the contract between the SDK and its callers. They mirror
 * the Python `ort-vision-sdk` output dataclasses 1-to-1.
 *
 * Naming is intentionally compatible with the Ultralytics / torchvision idiom
 * (`cls`, `conf`, `box`, `xyxy`, `xywh`, normalized variants) so code ported
 * from those projects keeps working with minimal edits. The original verbose
 * names (`classId`, `className`, `confidence`, `bbox`) are still populated for
 * backwards compatibility.
 */

import type { BoundingBox } from './boundingBox';
import { ImageLoadError } from './exceptions';

/**
 * HWC RGB uint8 image — the canonical image format used across the SDK.
 *
 * `data.length` must equal `width * height * 3`. The buffer is laid out row
 * by row, top-to-bottom, with each pixel as `[R, G, B]`.
 *
 * The pixels can also be produced on first read — see {@link RGBImage.deferred}.
 * Reading `data` is the same either way.
 */
export class RGBImage {
  private _data: Uint8Array | null;
  private _materialize: (() => Uint8Array) | null = null;

  constructor(
    data: Uint8Array,
    public readonly width: number,
    public readonly height: number,
  ) {
    RGBImage._check(data, width, height);
    this._data = data;
  }

  /**
   * An image whose pixels are computed the first time `data` is read.
   *
   * For a source that can produce its pixels on demand, so the copy is only
   * paid when something reads `data`.
   *
   * @param width Width in pixels.
   * @param height Height in pixels.
   * @param materialize Produces the `width * height * 3` buffer; called at most
   *   once, and must keep returning the pixels of the moment the image was
   *   made — snapshot whatever it reads from.
   * @returns The image. Built without the constructor, which would need the
   *   very buffer this defers.
   */
  static deferred(width: number, height: number, materialize: () => Uint8Array): RGBImage {
    const image = Object.create(RGBImage.prototype) as RGBImage;
    Object.assign(image, { width, height, _data: null, _materialize: materialize });
    return image;
  }

  /**
   * The HWC RGB pixels, materialized on first read for a deferred image.
   *
   * @throws {@link ImageLoadError} if a deferred image's buffer has the wrong length.
   */
  get data(): Uint8Array {
    if (this._data === null) {
      const data = (this._materialize as () => Uint8Array)();
      RGBImage._check(data, this.width, this.height);
      this._data = data;
      this._materialize = null;
    }
    return this._data;
  }

  /**
   * Validate a buffer's length against the image size.
   *
   * @param data The pixels.
   * @param width Width in pixels.
   * @param height Height in pixels.
   * @throws {@link ImageLoadError} if `data.length !== width * height * 3`.
   */
  private static _check(data: Uint8Array, width: number, height: number): void {
    if (data.length !== width * height * 3) {
      throw new ImageLoadError(
        `RGBImage data length ${data.length} does not match width * height * 3 = ${
          width * height * 3
        }.`,
      );
    }
  }
}

/**
 * Probability assigned to a single class for a classification prediction.
 *
 * `cls` / `name` / `conf` are Ultralytics-style aliases populated alongside
 * the verbose `classId` / `className` / `probability` fields.
 */
export interface ClassProbability {
  readonly classId: number;
  readonly className: string;
  readonly probability: number;
  /** Alias for `classId` (Ultralytics-style). */
  readonly cls: number;
  /** Alias for `className`. */
  readonly name: string;
  /** Alias for `probability` (Ultralytics-style). */
  readonly conf: number;
}

/**
 * Output of an image classification inference.
 */
export interface ClassificationResult {
  readonly classId: number;
  readonly className: string;
  readonly confidence: number;
  /** Alias for `classId` (Ultralytics-style). */
  readonly cls: number;
  /** Alias for `className`. */
  readonly name: string;
  /** Alias for `confidence` (Ultralytics-style). */
  readonly conf: number;
  /** The original input image as an HWC RGB uint8 array. */
  readonly image: RGBImage;
  /**
   * Probabilities per class, sorted in descending order. The first entry
   * mirrors `classId`, `className`, and `confidence`. When `topK` was passed
   * to `predict`, the array is truncated to that length.
   */
  readonly probabilities: readonly ClassProbability[];
}

/**
 * Single detected object produced by an object-detection model.
 */
export interface DetectionResult {
  readonly classId: number;
  readonly className: string;
  readonly confidence: number;
  readonly bbox: BoundingBox;
  /** Alias for `classId` (Ultralytics-style). */
  readonly cls: number;
  /** Alias for `className`. */
  readonly name: string;
  /** Alias for `confidence` (Ultralytics-style). */
  readonly conf: number;
  /** Alias for `bbox` (Ultralytics-style). */
  readonly box: BoundingBox;
  /**
   * The original image cropped to `bbox`, HWC RGB uint8. Empty boxes
   * (zero area) yield a zero-sized `RGBImage`.
   */
  readonly croppedImage: RGBImage;
}

/**
 * Single-channel binary or grayscale mask, laid out row-major.
 *
 * `data.length` must equal `width * height`. For binary masks, values are
 * `0` (background) or `255` (foreground); soft masks may use the full
 * `[0, 255]` range.
 */
export class Mask {
  constructor(
    public readonly data: Uint8Array,
    public readonly width: number,
    public readonly height: number,
  ) {
    if (data.length !== width * height) {
      throw new ImageLoadError(
        `Mask data length ${data.length} does not match width * height = ${width * height}.`,
      );
    }
  }
}

/**
 * Single segmented instance produced by an instance-segmentation model.
 *
 * Mirrors {@link DetectionResult} and adds the per-instance binary mask
 * plus a "ready-to-display" background-removed crop.
 */
export interface SegmentationResult {
  readonly classId: number;
  readonly className: string;
  readonly confidence: number;
  readonly bbox: BoundingBox;
  /** Alias for `classId` (Ultralytics-style). */
  readonly cls: number;
  /** Alias for `className`. */
  readonly name: string;
  /** Alias for `confidence` (Ultralytics-style). */
  readonly conf: number;
  /** Alias for `bbox` (Ultralytics-style). */
  readonly box: BoundingBox;
  /**
   * Binary mask cropped to `bbox`. Values are `0` (background) or `255`
   * (foreground). Empty boxes yield a zero-sized `Mask`.
   */
  readonly mask: Mask;
  /**
   * The original image cropped to `bbox` with background pixels (where
   * `mask.data[i] === 0`) zeroed out. Empty boxes yield a zero-sized
   * `RGBImage`.
   */
  readonly segmentedImage: RGBImage;
}
