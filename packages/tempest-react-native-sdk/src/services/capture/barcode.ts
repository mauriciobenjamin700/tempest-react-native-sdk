import type { BarcodeType } from 'expo-camera';

/** Symbologies, named as the web `BarcodeDetector` API names them. */
export type BarcodeFormat =
  | 'aztec'
  | 'codabar'
  | 'code_128'
  | 'code_39'
  | 'code_93'
  | 'data_matrix'
  | 'ean_13'
  | 'ean_8'
  | 'itf'
  | 'pdf417'
  | 'qr_code'
  | 'upc_a'
  | 'upc_e'
  | 'unknown';

/** Every symbology in the spec, used to validate what a scanner reports back. */
export const ALL_BARCODE_FORMATS: readonly BarcodeFormat[] = [
  'aztec',
  'codabar',
  'code_128',
  'code_39',
  'code_93',
  'data_matrix',
  'ean_13',
  'ean_8',
  'itf',
  'pdf417',
  'qr_code',
  'upc_a',
  'upc_e',
  'unknown',
];

/**
 * What a scanner looks for when you do not say: `qr_code` (Pix), `ean_13` (retail)
 * and `code_128` (shipping labels). Fewer symbologies lock on faster.
 */
export const DEFAULT_BARCODE_FORMATS: readonly BarcodeFormat[] = ['qr_code', 'ean_13', 'code_128'];

/** A corner of a detected symbol, in the preview's coordinates. */
export interface BarcodePoint {
  x: number;
  y: number;
}

/** Box of a detected symbol. Native stand-in for the web `DOMRectReadOnly`. */
export interface BarcodeBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** One decoded symbol, normalised. */
export interface BarcodeScanResult {
  /** The decoded payload — a GTIN, a URL, a Pix BR Code. */
  rawValue: string;
  /** Which symbology it was read as. `"unknown"` when the engine does not say. */
  format: BarcodeFormat;
  /** Box in preview coordinates, or `null` when the engine reports an empty one. */
  boundingBox: BarcodeBox | null;
  /** Corners, or empty when unreported. */
  cornerPoints: readonly BarcodePoint[];
}

/**
 * What a scanner hands over before normalisation: either the web detector shape
 * (`rawValue`, `format`) or `expo-camera`'s `BarcodeScanningResult` (`data`,
 * `type`, `bounds`).
 */
export interface DetectedBarcodeLike {
  rawValue?: string;
  format?: string;
  data?: string;
  type?: string | number;
  boundingBox?: BarcodeBox;
  bounds?: { origin: BarcodePoint; size: { width: number; height: number } };
  cornerPoints?: readonly BarcodePoint[];
}

const TO_EXPO: Record<Exclude<BarcodeFormat, 'unknown'>, BarcodeType> = {
  aztec: 'aztec',
  codabar: 'codabar',
  code_128: 'code128',
  code_39: 'code39',
  code_93: 'code93',
  data_matrix: 'datamatrix',
  ean_13: 'ean13',
  ean_8: 'ean8',
  itf: 'itf14',
  pdf417: 'pdf417',
  qr_code: 'qr',
  upc_a: 'upc_a',
  upc_e: 'upc_e',
};

const FROM_KEY: Record<string, BarcodeFormat> = {
  aztec: 'aztec',
  codabar: 'codabar',
  code128: 'code_128',
  code39: 'code_39',
  code39mod43: 'code_39',
  code93: 'code_93',
  datamatrix: 'data_matrix',
  ean13: 'ean_13',
  ean8: 'ean_8',
  itf: 'itf',
  itf14: 'itf',
  interleaved2of5: 'itf',
  pdf417: 'pdf417',
  qr: 'qr_code',
  qrcode: 'qr_code',
  upca: 'upc_a',
  upce: 'upc_e',
};

/**
 * Translate web format names into the `barcodeTypes` of `expo-camera`'s
 * `barcodeScannerSettings`. `"unknown"` has no counterpart and is dropped.
 *
 * @param formats - Symbologies to look for. Defaults to {@link DEFAULT_BARCODE_FORMATS}.
 * @returns `expo-camera` barcode types, without duplicates.
 */
export function toExpoBarcodeTypes(formats: readonly BarcodeFormat[] = DEFAULT_BARCODE_FORMATS): BarcodeType[] {
  const types = formats.filter((format) => format !== 'unknown').map((format) => TO_EXPO[format as keyof typeof TO_EXPO]);
  return [...new Set(types)];
}

function formatFromRaw(raw: DetectedBarcodeLike): BarcodeFormat | undefined {
  if (raw.format !== undefined) return raw.format as BarcodeFormat;
  if (typeof raw.type !== 'string') return undefined;
  const key = raw.type
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/^(org(iso|gs1|ansi)?|comintermec)/, '');
  return FROM_KEY[key];
}

function boxFromRaw(raw: DetectedBarcodeLike): BarcodeBox | null {
  if (raw.boundingBox) return raw.boundingBox;
  if (!raw.bounds) return null;
  const { origin, size } = raw.bounds;
  if (size.width <= 0 || size.height <= 0) return null;
  return { x: origin.x, y: origin.y, width: size.width, height: size.height };
}

/**
 * Turn one raw detection into a {@link BarcodeScanResult}.
 *
 * Accepts `expo-camera`'s `onBarcodeScanned` payload directly: its `type` (`"qr"`
 * on Android/web, `"org.iso.QRCode"` on iOS) is mapped to the web format name, and
 * an empty `bounds` rectangle becomes `null`. An unrecognised format becomes
 * `"unknown"`; missing geometry becomes `null`/`[]`.
 *
 * @param raw - What the scanner resolved with.
 * @param known - The formats considered valid. Defaults to the whole spec list.
 * @returns The normalised result.
 */
export function normalizeBarcode(
  raw: DetectedBarcodeLike,
  known: readonly BarcodeFormat[] = ALL_BARCODE_FORMATS,
): BarcodeScanResult {
  const format = formatFromRaw(raw);
  return {
    rawValue: raw.rawValue ?? raw.data ?? '',
    format: format !== undefined && known.includes(format) ? format : 'unknown',
    boundingBox: boxFromRaw(raw),
    cornerPoints: raw.cornerPoints ?? [],
  };
}
