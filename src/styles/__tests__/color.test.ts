import {
  BRAND_DARK_LIGHTNESS,
  BRAND_LIGHT_LIGHTNESS,
  CHROMA_CURVE,
  COLOR_SCALE_STEPS,
  DEFAULT_DARK_FOREGROUND,
  LIGHTNESS_CEILING,
  LIGHTNESS_FLOOR,
  NEUTRAL_DARK_LIGHTNESS,
  NEUTRAL_LIGHT_LIGHTNESS,
} from '../color';
import {
  contrastRatio,
  createColorScale,
  hexToOklch,
  hexToRgb,
  hexToRgbaString,
  oklchToHex,
  readableForeground,
  relativeLuminance,
  rgbToHex,
} from '@/styles';

describe('ported color constants', () => {
  test('pin the web SDK lightness curves, chroma curve and bounds', () => {
    expect(COLOR_SCALE_STEPS).toEqual([50, 100, 200, 300, 400, 500, 600, 700, 800, 900]);
    expect(Object.values(BRAND_LIGHT_LIGHTNESS)).toEqual([
      0.966, 0.923, 0.844, 0.743, 0.642, 0.563, 0.48, 0.391, 0.325, 0.251,
    ]);
    expect(Object.values(BRAND_DARK_LIGHTNESS)).toEqual([
      0.238, 0.288, 0.362, 0.452, 0.544, 0.632, 0.712, 0.788, 0.862, 0.928,
    ]);
    expect(Object.values(NEUTRAL_LIGHT_LIGHTNESS)).toEqual([
      0.982, 0.963, 0.927, 0.872, 0.71, 0.544, 0.442, 0.369, 0.278, 0.21,
    ]);
    expect(Object.values(NEUTRAL_DARK_LIGHTNESS)).toEqual([
      0.159, 0.205, 0.254, 0.314, 0.381, 0.5, 0.571, 0.762, 0.86, 0.964,
    ]);
    expect(Object.values(CHROMA_CURVE)).toEqual([
      0.18, 0.34, 0.6, 0.82, 0.95, 1, 0.98, 0.88, 0.74, 0.58,
    ]);
    expect(LIGHTNESS_CEILING).toBe(0.985);
    expect(LIGHTNESS_FLOOR).toBe(0.12);
    expect(DEFAULT_DARK_FOREGROUND).toBe('#101828');
  });
});

describe('hex and rgb conversion', () => {
  test('parses short and long hex and serializes back', () => {
    expect(hexToRgb('#fff')).toEqual({ r: 1, g: 1, b: 1 });
    expect(hexToRgb('#000000')).toEqual({ r: 0, g: 0, b: 0 });
    expect(rgbToHex(1, 0.5, 0)).toBe('#ff8000');
    expect(rgbToHex(2, -1, 0)).toBe('#ff0000');
  });

  test('rejects a non-hex input', () => {
    expect(() => hexToRgb('red')).toThrow('Invalid hex color: "red"');
  });

  test('formats an rgb string with clamped alpha', () => {
    expect(hexToRgbaString('#0066ff', 0.35)).toBe('rgb(0 102 255 / 0.35)');
    expect(hexToRgbaString('#0066ff', 4)).toBe('rgb(0 102 255 / 1)');
  });
});

describe('OKLCH', () => {
  test('round-trips sRGB colors through OKLCH', () => {
    for (const hex of ['#0066ff', '#7c3aed', '#16a34a', '#ffffff', '#101828']) {
      expect(oklchToHex(hexToOklch(hex))).toBe(hex);
    }
  });

  test('reports zero chroma and hue for grays', () => {
    const gray = hexToOklch('#808080');
    expect(gray.c).toBeLessThan(1e-4);
    expect(gray.h).toBe(0);
  });

  test('pulls an out-of-gamut color back into sRGB', () => {
    expect(oklchToHex({ l: 0.7, c: 0.9, h: 150 })).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('createColorScale', () => {
  test('anchors step 500 on the brand and darkens monotonically in light mode', () => {
    const scale = createColorScale('#7c3aed');
    expect(scale[500]).toBe('#7c3aed');
    const luminances = COLOR_SCALE_STEPS.map((step) => relativeLuminance(scale[step]));
    for (let i = 1; i < luminances.length; i += 1) {
      expect(luminances[i]).toBeLessThan(luminances[i - 1]);
    }
  });

  test('inverts the ramp in dark mode', () => {
    const scale = createColorScale('#7c3aed', 'dark');
    expect(relativeLuminance(scale[50])).toBeLessThan(relativeLuminance(scale[900]));
  });

  test('keeps the tuned neutral curve when not anchored', () => {
    const scale = createColorScale('#667085', 'light', { anchor: false, neutral: true });
    expect(hexToOklch(scale[50]).l).toBeCloseTo(0.982, 2);
    expect(hexToOklch(scale[900]).l).toBeCloseTo(0.21, 2);
  });
});

describe('contrast', () => {
  test('computes WCAG ratios', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#777777')).toBe(1);
  });

  test('picks the more readable foreground', () => {
    expect(readableForeground('#0066ff')).toBe('#ffffff');
    expect(readableForeground('#facc15')).toBe('#101828');
    expect(readableForeground('#facc15', '#fff', '#111')).toBe('#111');
  });
});
