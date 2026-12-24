import zlib from 'node:zlib';

import { ImageDecodeError } from '../exceptions';
import { decodePng } from '../png/decodePng';

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

function crc32(type: Uint8Array, data: Uint8Array): number {
  let crc = 0xffffffff;
  const update = (buf: Uint8Array) => {
    for (let i = 0; i < buf.length; i++) {
      crc ^= buf[i]!;
      for (let bit = 0; bit < 8; bit++) {
        crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
      }
    }
  };
  update(type);
  update(data);
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(name: string, data: Uint8Array): Uint8Array {
  const type = new Uint8Array([
    name.charCodeAt(0),
    name.charCodeAt(1),
    name.charCodeAt(2),
    name.charCodeAt(3),
  ]);
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length, false);
  out.set(type, 4);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(type, data), false);
  return out;
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function applyFilter(
  raw: Uint8Array,
  width: number,
  height: number,
  bytesPerPixel: number,
  filterForRow: (y: number) => number,
): Uint8Array {
  const stride = width * bytesPerPixel;
  const out = new Uint8Array(height * (1 + stride));
  for (let y = 0; y < height; y++) {
    const filter = filterForRow(y);
    const dstStart = y * (1 + stride);
    out[dstStart] = filter;
    const rowStart = y * stride;
    const prevStart = (y - 1) * stride;
    for (let x = 0; x < stride; x++) {
      const curr = raw[rowStart + x]!;
      const left = x >= bytesPerPixel ? raw[rowStart + x - bytesPerPixel]! : 0;
      const up = y > 0 ? raw[prevStart + x]! : 0;
      const upLeft = y > 0 && x >= bytesPerPixel ? raw[prevStart + x - bytesPerPixel]! : 0;
      let filtered = curr;
      if (filter === 1) filtered = (curr - left) & 0xff;
      else if (filter === 2) filtered = (curr - up) & 0xff;
      else if (filter === 3) filtered = (curr - Math.floor((left + up) / 2)) & 0xff;
      else if (filter === 4) filtered = (curr - paeth(left, up, upLeft)) & 0xff;
      out[dstStart + 1 + x] = filtered;
    }
  }
  return out;
}

function buildPng(options: {
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
  interlace?: number;
  rawSamples: Uint8Array;
  filterForRow?: (y: number) => number;
  zlibOptions?: zlib.ZlibOptions;
  splitIdat?: boolean;
}): Uint8Array {
  const channels =
    options.colorType === 0 ? 1 : options.colorType === 2 ? 3 : options.colorType === 4 ? 2 : 4;
  const bytesPerPixel = channels * (options.bitDepth / 8);
  const filtered = applyFilter(
    options.rawSamples,
    options.width,
    options.height,
    bytesPerPixel,
    options.filterForRow ?? (() => 0),
  );
  const compressed = new Uint8Array(zlib.deflateSync(filtered, options.zlibOptions));

  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, options.width, false);
  ihdrView.setUint32(4, options.height, false);
  ihdr[8] = options.bitDepth;
  ihdr[9] = options.colorType;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = options.interlace ?? 0;

  const idats = options.splitIdat
    ? [
        makeChunk('IDAT', compressed.subarray(0, Math.floor(compressed.length / 2))),
        makeChunk('IDAT', compressed.subarray(Math.floor(compressed.length / 2))),
      ]
    : [makeChunk('IDAT', compressed)];

  return concatBytes([PNG_SIGNATURE, makeChunk('IHDR', ihdr), ...idats, makeChunk('IEND', new Uint8Array(0))]);
}

function deterministicNoise(size: number): Uint8Array {
  let seed = 0x12345678;
  const out = new Uint8Array(size);
  for (let i = 0; i < size; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    out[i] = seed >>> 24;
  }
  return out;
}

function rgbaToSamples(
  rgba: Uint8Array,
  colorType: number,
  bitDepth: number,
): Uint8Array {
  const pixelCount = rgba.length / 4;
  const channels = colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 4 ? 2 : 4;
  const out = new Uint8Array(pixelCount * channels * (bitDepth / 8));
  let dst = 0;
  for (let i = 0; i < pixelCount; i++) {
    const r = rgba[i * 4]!;
    const g = rgba[i * 4 + 1]!;
    const b = rgba[i * 4 + 2]!;
    const a = rgba[i * 4 + 3]!;
    const vals =
      colorType === 0
        ? [r]
        : colorType === 2
          ? [r, g, b]
          : colorType === 4
            ? [r, a]
            : [r, g, b, a];
    for (const v of vals) {
      if (bitDepth === 16) {
        out[dst++] = v;
        out[dst++] = (v * 37) & 0xff; // low byte ignored on decode
      } else {
        out[dst++] = v;
      }
    }
  }
  return out;
}

function expectedRgbaForColorType(rgba: Uint8Array, colorType: number): Uint8Array {
  const out = new Uint8Array(rgba.length);
  for (let i = 0; i < rgba.length; i += 4) {
    const r = rgba[i]!;
    const g = rgba[i + 1]!;
    const b = rgba[i + 2]!;
    const a = rgba[i + 3]!;
    if (colorType === 0) {
      out[i] = r;
      out[i + 1] = r;
      out[i + 2] = r;
      out[i + 3] = 255;
    } else if (colorType === 2) {
      out[i] = r;
      out[i + 1] = g;
      out[i + 2] = b;
      out[i + 3] = 255;
    } else if (colorType === 4) {
      out[i] = r;
      out[i + 1] = r;
      out[i + 2] = r;
      out[i + 3] = a;
    } else {
      out[i] = r;
      out[i + 1] = g;
      out[i + 2] = b;
      out[i + 3] = a;
    }
  }
  return out;
}

describe('decodePng', () => {
  it.each([
    { level: 0, label: 'stored (level 0)' },
    { level: 1, label: 'fast deflate (level 1)' },
    { level: 9, label: 'max deflate (level 9)' },
    { level: 6, strategy: zlib.constants.Z_FIXED, label: 'fixed Huffman (Z_FIXED)' },
  ])('decodes RGBA with $label across all 5 filters and split IDAT', ({ level, strategy }) => {
    const width = 17;
    const height = 15;
    const rgba = deterministicNoise(width * height * 4);
    const png = buildPng({
      width,
      height,
      bitDepth: 8,
      colorType: 6,
      rawSamples: rgba,
      filterForRow: (y) => y % 5,
      zlibOptions: strategy !== undefined ? { level, strategy } : { level },
      splitIdat: true,
    });

    const decoded = decodePng(png);
    expect(decoded.width).toBe(width);
    expect(decoded.height).toBe(height);
    expect(decoded.format).toBe('rgba');
    expect(decoded.data).toEqual(rgba);
  });

  it.each([0, 2, 4, 6])('decodes color type %i at 8-bit and 16-bit depth', (colorType) => {
    const width = 8;
    const height = 7;
    const sourceRgba = deterministicNoise(width * height * 4);
    const expected = expectedRgbaForColorType(sourceRgba, colorType);

    for (const bitDepth of [8, 16]) {
      const png = buildPng({
        width,
        height,
        bitDepth,
        colorType,
        rawSamples: rgbaToSamples(sourceRgba, colorType, bitDepth),
        filterForRow: (y) => y % 5,
      });

      const decoded = decodePng(png);
      expect(decoded.width).toBe(width);
      expect(decoded.height).toBe(height);
      expect(decoded.format).toBe('rgba');
      expect(decoded.data).toEqual(expected);
    }
  });

  it('decodes a 256x256 deterministic noise image identically', () => {
    const width = 256;
    const height = 256;
    const rgba = deterministicNoise(width * height * 4);
    const png = buildPng({
      width,
      height,
      bitDepth: 8,
      colorType: 6,
      rawSamples: rgba,
      filterForRow: (y) => y % 5,
    });

    const decoded = decodePng(png);
    expect(decoded.width).toBe(width);
    expect(decoded.height).toBe(height);
    expect(decoded.data).toEqual(rgba);
  });

  it('throws ImageDecodeError for invalid PNG signature', () => {
    const bad = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(() => decodePng(bad)).toThrow(ImageDecodeError);
  });

  it('throws ImageDecodeError for truncated IDAT', () => {
    const png = buildPng({
      width: 10,
      height: 10,
      bitDepth: 8,
      colorType: 6,
      rawSamples: deterministicNoise(10 * 10 * 4),
    });
    const truncated = png.subarray(0, Math.floor(png.length / 2));
    expect(() => decodePng(truncated)).toThrow(ImageDecodeError);
  });

  it('throws ImageDecodeError for valid PNG chunks with truncated zlib payload inside IDAT', () => {
    const width = 10;
    const height = 10;
    const filtered = applyFilter(
      deterministicNoise(width * height * 4),
      width,
      height,
      4,
      () => 0,
    );
    const compressed = new Uint8Array(zlib.deflateSync(filtered));
    const ihdr = new Uint8Array(13);
    const view = new DataView(ihdr.buffer);
    view.setUint32(0, width, false);
    view.setUint32(4, height, false);
    ihdr[8] = 8;
    ihdr[9] = 6;
    const png = concatBytes([
      PNG_SIGNATURE,
      makeChunk('IHDR', ihdr),
      makeChunk('IDAT', compressed.subarray(0, Math.floor(compressed.length / 2))),
      makeChunk('IEND', new Uint8Array(0)),
    ]);

    expect(() => decodePng(png)).toThrow(ImageDecodeError);
  });

  it('throws ImageDecodeError for wrong Adler-32 checksum inside IDAT', () => {
    const width = 8;
    const height = 8;
    const filtered = applyFilter(
      deterministicNoise(width * height * 4),
      width,
      height,
      4,
      () => 0,
    );
    const compressed = new Uint8Array(zlib.deflateSync(filtered));
    compressed[compressed.length - 1] = (compressed[compressed.length - 1]! ^ 0xff) & 0xff;
    const ihdr = new Uint8Array(13);
    const view = new DataView(ihdr.buffer);
    view.setUint32(0, width, false);
    view.setUint32(4, height, false);
    ihdr[8] = 8;
    ihdr[9] = 6;
    const png = concatBytes([
      PNG_SIGNATURE,
      makeChunk('IHDR', ihdr),
      makeChunk('IDAT', compressed),
      makeChunk('IEND', new Uint8Array(0)),
    ]);

    expect(() => decodePng(png)).toThrow(ImageDecodeError);
  });

  it('throws ImageDecodeError for interlaced PNG', () => {
    const png = buildPng({
      width: 4,
      height: 4,
      bitDepth: 8,
      colorType: 6,
      interlace: 1,
      rawSamples: deterministicNoise(4 * 4 * 4),
    });
    expect(() => decodePng(png)).toThrow(ImageDecodeError);
  });
});
