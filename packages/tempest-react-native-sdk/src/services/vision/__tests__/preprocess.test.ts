import { ImageLoadError } from '../exceptions';
import { loadImage, loadImageSource } from '../image';
import { decodeUtf8, modelNames, parseNames, readModelMetadata } from '../metadata';
import {
  letterbox,
  letterboxToTensorData,
  normalize,
  resize,
  resizeToTensorData,
  toCHW,
  toTensor,
  zeroTensorData,
} from '../preprocess';
import { RGBImage } from '../types';
import { modelBytesWithMetadata } from '../../onnx/__testUtils__/fakeOrt';

function gradient(width: number, height: number): RGBImage {
  const data = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = (y * width + x) * 3;
      data[offset] = (x * 37) % 256;
      data[offset + 1] = (y * 53) % 256;
      data[offset + 2] = (x * y * 7) % 256;
    }
  }
  return new RGBImage(data, width, height);
}

describe('resize', () => {
  it('returns the same image when the size matches', () => {
    const image = gradient(4, 3);
    expect(resize(image, 4, 3)).toBe(image);
  });

  it('averages neighbours when halving, with half-pixel centres', () => {
    const image = new RGBImage(Uint8Array.from([0, 0, 0, 100, 100, 100]), 2, 1);
    const out = resize(image, 1, 1);
    expect(Array.from(out.data)).toEqual([50, 50, 50]);
  });

  it('keeps a constant image constant', () => {
    const image = new RGBImage(new Uint8Array(5 * 7 * 3).fill(42), 5, 7);
    expect(Array.from(resize(image, 13, 2).data).every((value) => value === 42)).toBe(true);
  });

  it('rejects a non-positive target', () => {
    expect(() => resize(gradient(2, 2), 0, 2)).toThrow(/Invalid resize target/);
  });
});

describe('fused preprocessing', () => {
  it('resizeToTensorData matches resize → normalize → toCHW bit for bit', () => {
    const image = gradient(37, 23);
    const mean: [number, number, number] = [0.485, 0.456, 0.406];
    const std: [number, number, number] = [0.229, 0.224, 0.225];
    const composed = toCHW(normalize(resize(image, 16, 12), mean, std), 16, 12);
    const fused = resizeToTensorData(image, 16, 12, mean, std);
    expect(fused.data).toEqual(composed);
    expect(fused.reused).toBe(false);
  });

  it('letterboxToTensorData matches letterbox → toTensor and reports the geometry', () => {
    const image = gradient(40, 20);
    const composed = letterbox(image, 32, 32);
    const fused = letterboxToTensorData(image, 32, 32);
    expect(fused.data).toEqual(toTensor(composed.image));
    expect(fused.scale).toBeCloseTo(0.8);
    expect(fused.padLeft).toBe(0);
    expect(fused.padTop).toBe(8);
    expect(fused.data[0]).toBeCloseTo(114 / 255);
  });

  it('fills a caller buffer of the right length', () => {
    const out = zeroTensorData(8, 8);
    const fused = letterboxToTensorData(gradient(10, 10), 8, 8, undefined, out);
    expect(fused.reused).toBe(true);
    expect(fused.data).toBe(out);
    const wrong = new Float32Array(3);
    expect(letterboxToTensorData(gradient(10, 10), 8, 8, undefined, wrong).data).not.toBe(wrong);
  });
});

describe('image inputs', () => {
  it('wraps an RGBImage and an RGB buffer without copying', () => {
    const image = gradient(2, 2);
    expect(loadImageSource(image)).toEqual({ image, owned: false });
    const wrapped = loadImageSource({ data: image.data, width: 2, height: 2 });
    expect(wrapped.owned).toBe(false);
    expect(wrapped.image.data.buffer).toBe(image.data.buffer);
  });

  it('converts RGBA and BGRA into a new RGB buffer', async () => {
    const rgba = Uint8ClampedArray.from([1, 2, 3, 255, 4, 5, 6, 0]);
    const fromRgba = loadImageSource({ data: rgba, width: 2, height: 1 });
    expect(fromRgba.owned).toBe(true);
    expect(Array.from(fromRgba.image.data)).toEqual([1, 2, 3, 4, 5, 6]);
    const fromBgra = await loadImage({ data: rgba.buffer, width: 2, height: 1, format: 'bgra' });
    expect(Array.from(fromBgra.data)).toEqual([3, 2, 1, 6, 5, 4]);
  });

  it('rejects a URI, a wrong length and a bad size with ImageLoadError', () => {
    expect(() => loadImageSource('file:///photo.jpg' as never)).toThrow(/take pixels, not a URI/);
    expect(() => loadImageSource({ data: new Uint8Array(5), width: 2, height: 1 })).toThrow(
      ImageLoadError,
    );
    expect(() =>
      loadImageSource({ data: new Uint8Array(6), width: 2, height: 1, format: 'rgba' }),
    ).toThrow(/needs 8 bytes/);
    expect(() => loadImageSource({ data: new Uint8Array(0), width: 0, height: 1 })).toThrow(
      /Invalid image size/,
    );
  });
});

describe('model metadata', () => {
  it('reads metadata_props out of the model bytes', () => {
    const bytes = modelBytesWithMetadata({ names: "{0: 'cat', 1: 'dog'}", task: 'classify' });
    const metadata = readModelMetadata(bytes);
    expect(metadata).toEqual({ names: "{0: 'cat', 1: 'dog'}", task: 'classify' });
    expect(modelNames(metadata)).toEqual(['cat', 'dog']);
  });

  it('yields an empty map for garbage', () => {
    expect(readModelMetadata(Uint8Array.from([0xff, 0xff, 0xff]))).toEqual({});
  });

  it('rejects non-contiguous names', () => {
    expect(parseNames("{0: 'a', 2: 'b'}")).toBeNull();
  });

  it('decodes UTF-8 without TextDecoder', () => {
    const original = globalThis.TextDecoder;
    const bytes = new TextEncoder().encode('café 🐄');
    try {
      (globalThis as { TextDecoder?: unknown }).TextDecoder = undefined;
      expect(decodeUtf8(bytes)).toBe('café 🐄');
      expect(decodeUtf8(Uint8Array.from([0x61, 0xc3]))).toBe('a\uFFFD');
    } finally {
      globalThis.TextDecoder = original;
    }
  });
});
