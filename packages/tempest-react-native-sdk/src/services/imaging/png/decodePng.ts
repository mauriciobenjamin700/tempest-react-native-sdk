import { ImageDecodeError } from '../exceptions';
import { inflateZlib } from './inflate';

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const MAX_PNG_PIXELS = 64_000_000;

/** Decoded RGBA pixel buffer returned by {@link decodePng}. */
export interface DecodedPng {
  readonly data: Uint8Array;
  readonly width: number;
  readonly height: number;
  readonly format: 'rgba';
}

function hasValidSignature(bytes: Uint8Array): boolean {
  if (bytes.length < PNG_SIGNATURE.length) return false;
  for (let i = 0; i < PNG_SIGNATURE.length; i++) {
    if (bytes[i] !== PNG_SIGNATURE[i]) return false;
  }
  return true;
}

function readChunkType(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(
    bytes[offset]!,
    bytes[offset + 1]!,
    bytes[offset + 2]!,
    bytes[offset + 3]!,
  );
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function channelsForColorType(colorType: number): number {
  switch (colorType) {
    case 0:
      return 1;
    case 2:
      return 3;
    case 4:
      return 2;
    case 6:
      return 4;
    default:
      throw new ImageDecodeError(`Unsupported PNG color type: ${colorType}.`);
  }
}

function concatChunks(chunks: Uint8Array[]): Uint8Array {
  if (chunks.length === 1) return chunks[0]!;
  let total = 0;
  for (const chunk of chunks) total += chunk.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

/**
 * Decode a non-interlaced 8-bit or 16-bit PNG (color types 0, 2, 4 or 6) into
 * an RGBA buffer. For 16-bit samples, only the high byte is kept.
 *
 * @param bytes - Raw PNG file bytes.
 * @returns Width, height and RGBA pixel buffer.
 * @throws {ImageDecodeError} When the PNG is malformed, truncated, interlaced,
 *   or uses an unsupported bit depth, color type, compression or filter.
 */
export function decodePng(bytes: Uint8Array): DecodedPng {
  if (!hasValidSignature(bytes)) {
    throw new ImageDecodeError('Invalid PNG signature.');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = PNG_SIGNATURE.length;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = -1;
  let sawIhdr = false;
  let sawIend = false;
  const idatChunks: Uint8Array[] = [];

  while (offset < bytes.length) {
    if (bytes.length - offset < 12) {
      throw new ImageDecodeError('Truncated PNG chunk.');
    }
    const length = view.getUint32(offset, false);
    if (length > bytes.length - offset - 12) {
      throw new ImageDecodeError('Truncated PNG chunk.');
    }
    const type = readChunkType(bytes, offset + 4);
    const dataStart = offset + 8;
    const data = bytes.subarray(dataStart, dataStart + length);
    offset = dataStart + length + 4;

    if (!sawIhdr) {
      if (type !== 'IHDR' || length !== 13) {
        throw new ImageDecodeError('PNG must begin with a valid IHDR chunk.');
      }
      width = view.getUint32(dataStart, false);
      height = view.getUint32(dataStart + 4, false);
      bitDepth = data[8]!;
      colorType = data[9]!;
      const compression = data[10]!;
      const filterMethod = data[11]!;
      const interlace = data[12]!;

      if (width <= 0 || height <= 0 || width * height > MAX_PNG_PIXELS) {
        throw new ImageDecodeError(`Invalid PNG dimensions: ${width}x${height}.`);
      }
      if (bitDepth !== 8 && bitDepth !== 16) {
        throw new ImageDecodeError(`Unsupported PNG bit depth: ${bitDepth}.`);
      }
      channelsForColorType(colorType);
      if (compression !== 0) {
        throw new ImageDecodeError(`Unsupported PNG compression method: ${compression}.`);
      }
      if (filterMethod !== 0) {
        throw new ImageDecodeError(`Unsupported PNG filter method: ${filterMethod}.`);
      }
      if (interlace !== 0) {
        throw new ImageDecodeError('Interlaced PNG images are not supported.');
      }
      sawIhdr = true;
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      sawIend = true;
      break;
    }
  }

  if (!sawIhdr || idatChunks.length === 0 || !sawIend) {
    throw new ImageDecodeError('Truncated PNG image: missing required chunk.');
  }

  const channels = channelsForColorType(colorType);
  const sampleBytes = bitDepth === 16 ? 2 : 1;
  const bytesPerPixel = channels * sampleBytes;
  const stride = width * bytesPerPixel;
  const expectedRawLength = height * (1 + stride);
  if (!Number.isSafeInteger(expectedRawLength)) {
    throw new ImageDecodeError(`PNG image size overflow: ${width}x${height}.`);
  }

  const raw = inflateZlib(concatChunks(idatChunks), expectedRawLength);
  const rgba = new Uint8Array(width * height * 4);
  const prevRow = new Uint8Array(stride);
  const currRow = new Uint8Array(stride);

  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + stride);
    const filter = raw[rowStart]!;
    if (filter > 4) {
      throw new ImageDecodeError(`Unsupported PNG scanline filter: ${filter}.`);
    }

    for (let x = 0; x < stride; x++) {
      const value = raw[rowStart + 1 + x]!;
      const left = x >= bytesPerPixel ? currRow[x - bytesPerPixel]! : 0;
      const up = prevRow[x]!;
      const upLeft = x >= bytesPerPixel ? prevRow[x - bytesPerPixel]! : 0;

      if (filter === 0) {
        currRow[x] = value;
      } else if (filter === 1) {
        currRow[x] = (value + left) & 0xff;
      } else if (filter === 2) {
        currRow[x] = (value + up) & 0xff;
      } else if (filter === 3) {
        currRow[x] = (value + ((left + up) >> 1)) & 0xff;
      } else {
        currRow[x] = (value + paethPredictor(left, up, upLeft)) & 0xff;
      }
    }

    const rowOut = y * width * 4;
    for (let x = 0; x < width; x++) {
      const src = x * bytesPerPixel;
      const dst = rowOut + x * 4;
      if (colorType === 0) {
        const gray = currRow[src]!;
        rgba[dst] = gray;
        rgba[dst + 1] = gray;
        rgba[dst + 2] = gray;
        rgba[dst + 3] = 255;
      } else if (colorType === 2) {
        rgba[dst] = currRow[src]!;
        rgba[dst + 1] = currRow[src + sampleBytes]!;
        rgba[dst + 2] = currRow[src + sampleBytes * 2]!;
        rgba[dst + 3] = 255;
      } else if (colorType === 4) {
        const gray = currRow[src]!;
        rgba[dst] = gray;
        rgba[dst + 1] = gray;
        rgba[dst + 2] = gray;
        rgba[dst + 3] = currRow[src + sampleBytes]!;
      } else {
        rgba[dst] = currRow[src]!;
        rgba[dst + 1] = currRow[src + sampleBytes]!;
        rgba[dst + 2] = currRow[src + sampleBytes * 2]!;
        rgba[dst + 3] = currRow[src + sampleBytes * 3]!;
      }
    }

    prevRow.set(currRow);
  }

  return { data: rgba, width, height, format: 'rgba' };
}
