import {
  computeImageLuminance,
  isLuminanceAcceptable,
  LUMINANCE_SAMPLE_MAX_EDGE,
  LowLuminanceError,
} from '../luminance';
import { ImageLoadError } from '../../vision/exceptions';
import { RGBImage } from '../../vision/types';

function solid(r: number, g: number, b: number, width = 2, height = 2): Uint8Array {
  const data = new Uint8Array(width * height * 3);
  for (let i = 0; i < data.length; i += 3) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }
  return data;
}

function solidRgba(
  r: number,
  g: number,
  b: number,
  a = 255,
  width = 2,
  height = 2,
): Uint8Array {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = a;
  }
  return data;
}

describe('luminance', () => {
  it('exports LUMINANCE_SAMPLE_MAX_EDGE as 256', () => {
    expect(LUMINANCE_SAMPLE_MAX_EDGE).toBe(256);
  });

  it('computes BT.709 mean luminance for primary and neutral colors', () => {
    expect(computeImageLuminance({ data: solid(255, 255, 255), width: 2, height: 2 })).toBeCloseTo(255);
    expect(computeImageLuminance({ data: solid(0, 0, 0), width: 2, height: 2 })).toBe(0);
    expect(computeImageLuminance({ data: solid(255, 0, 0), width: 2, height: 2 })).toBeCloseTo(54.213);
    expect(computeImageLuminance({ data: solid(0, 255, 0), width: 2, height: 2 })).toBeCloseTo(182.376);
    expect(computeImageLuminance({ data: solid(0, 0, 255), width: 2, height: 2 })).toBeCloseTo(18.411);
  });

  it('averages half black and half white to 127.5', () => {
    const data = new Uint8Array([0, 0, 0, 255, 255, 255]);
    expect(computeImageLuminance({ data, width: 2, height: 1 })).toBeCloseTo(127.5);
  });

  it('produces identical luminance for RGB, RGBA and RGBImage inputs', () => {
    const rgb = solid(120, 45, 200, 3, 2);
    const rgba = solidRgba(120, 45, 200, 128, 3, 2);
    const image = new RGBImage(rgb, 3, 2);

    const lumRgb = computeImageLuminance({ data: rgb, width: 3, height: 2, format: 'rgb' });
    const lumRgba = computeImageLuminance({ data: rgba, width: 3, height: 2, format: 'rgba' });
    const lumImage = computeImageLuminance(image);

    expect(lumRgba).toBeCloseTo(lumRgb);
    expect(lumImage).toBeCloseTo(lumRgb);
  });

  it('returns 0 for zero-sized images', () => {
    expect(computeImageLuminance({ data: new Uint8Array(0), width: 0, height: 0 })).toBe(0);
    expect(computeImageLuminance(new RGBImage(new Uint8Array(0), 0, 0))).toBe(0);
  });

  it('throws ImageLoadError for invalid pixel inputs', () => {
    expect(() =>
      computeImageLuminance({ data: new Uint8Array(5), width: 2, height: 2 }),
    ).toThrow(ImageLoadError);
  });

  it('checks luminance against an explicit threshold', () => {
    expect(isLuminanceAcceptable(70, 70)).toBe(true);
    expect(isLuminanceAcceptable(69.9, 70)).toBe(false);
  });

  it('exposes literal name, message, luminance and threshold on LowLuminanceError', () => {
    const error = new LowLuminanceError(12, 70);
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(LowLuminanceError);
    expect(error.name).toBe('LowLuminanceError');
    expect(error.message).toBe(
      'Image is too dark to analyse. Capture again in a brighter environment.',
    );
    expect(error.luminance).toBe(12);
    expect(error.threshold).toBe(70);
  });
});
