import { type BarcodeFormat, fromExpoBarcodeType } from '../../../services/media/barcodeFormat';
import type { CameraBarcodeResult } from '../CameraPreview';

/** A corner of a read symbol, in preview coordinates. */
export type BarcodePoint = { x: number; y: number };

/**
 * One decoded symbol. Mirrors the web SDK `BarcodeScanResult`; `boundingBox`
 * is a plain `{ x, y, width, height }` instead of a `DOMRectReadOnly`.
 */
export type BarcodeScanResult = {
  /** The decoded payload — a GTIN, a URL, a Pix BR Code. */
  rawValue: string;
  /** Symbology, in web SDK spelling. `"unknown"` when unmapped. */
  format: BarcodeFormat;
  /** Box in preview coordinates, or `null` when not reported. */
  boundingBox: { x: number; y: number; width: number; height: number } | null;
  /** Corners in preview coordinates. Empty when not reported. */
  cornerPoints: readonly BarcodePoint[];
};

/**
 * Normalises a `CameraPreview` read into a {@link BarcodeScanResult}, so a
 * consumer never branches on three kinds of absence.
 *
 * @param raw - What `CameraPreview` reported.
 * @returns The normalised result.
 */
export function toBarcodeScanResult(raw: CameraBarcodeResult): BarcodeScanResult {
  return {
    rawValue: raw.data,
    format: fromExpoBarcodeType(raw.type),
    boundingBox: raw.bounds
      ? { x: raw.bounds.origin.x, y: raw.bounds.origin.y, width: raw.bounds.size.width, height: raw.bounds.size.height }
      : null,
    cornerPoints: raw.cornerPoints ?? [],
  };
}
