/**
 * Symbology names of the web SDK (`BarcodeDetector` spelling), kept so a
 * `formats` array written for the web works unchanged here.
 */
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

/** Same default as the web SDK: QR (Pix), EAN-13 (retail) and Code 128 (shipping). */
export const DEFAULT_BARCODE_FORMATS: readonly BarcodeFormat[] = ['qr_code', 'ean_13', 'code_128'];

const TO_EXPO: Record<Exclude<BarcodeFormat, 'unknown'>, string> = {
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

/**
 * Converts web format names into `expo-camera` barcode types, dropping
 * `"unknown"` and duplicates.
 *
 * @param formats - Web SDK format names.
 * @returns `barcodeTypes` for `CameraView`.
 */
export function toExpoBarcodeTypes(formats: readonly BarcodeFormat[]): string[] {
  const types = formats.flatMap((format) => (format === 'unknown' ? [] : [TO_EXPO[format]]));
  return [...new Set(types)];
}

/**
 * Converts an `expo-camera` barcode type back into the web format name.
 * Android reports numeric or upper-case types on some devices, so the match
 * ignores case and separators; anything unmatched is `"unknown"`.
 *
 * @param type - The `type` reported by `onBarcodeScanned`.
 * @returns The web SDK format name.
 */
export function fromExpoBarcodeType(type: string): BarcodeFormat {
  const key = type.toLowerCase().replace(/[^a-z0-9]/g, '');
  const entry = (Object.entries(TO_EXPO) as [BarcodeFormat, string][]).find(
    ([, expo]) => expo.replace(/[^a-z0-9]/g, '') === key
  );
  return entry ? entry[0] : 'unknown';
}
