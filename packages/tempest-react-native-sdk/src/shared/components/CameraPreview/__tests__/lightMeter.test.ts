import {
  brightnessValueToEv100,
  DEFAULT_LOW_LIGHT_LUX,
  estimateSceneLight,
  ev100ToLux,
  exposureToEv100,
} from '../lightMeter';

describe('exposureToEv100', () => {
  it('matches the sunny-16 rule (f/16, 1/100 s, ISO 100)', () => {
    expect(exposureToEv100(1 / 100, 16, 100)).toBeCloseTo(14.644, 3);
  });

  it('normalizes the ISO to 100 (one stop per doubling)', () => {
    expect(exposureToEv100(1 / 30, 1.8, 800)).toBeCloseTo(3.603, 3);
  });

  it('gives EV 0 for f/1, 1 s, ISO 100', () => {
    expect(exposureToEv100(1, 1, 100)).toBe(0);
  });
});

describe('brightnessValueToEv100', () => {
  it('adds the APEX speed value of ISO 100 (Sv = 5)', () => {
    expect(brightnessValueToEv100(0)).toBe(5);
    expect(brightnessValueToEv100(-2.5)).toBe(2.5);
  });
});

describe('ev100ToLux', () => {
  it('uses the incident-meter constant C = 250 (lux = 2.5 * 2^EV)', () => {
    expect(ev100ToLux(0)).toBe(2.5);
    expect(ev100ToLux(10)).toBe(2560);
  });
});

describe('estimateSceneLight', () => {
  it('prefers the exposure triple, so Android and iOS read the same scale', () => {
    const reading = estimateSceneLight({
      ExposureTime: 1 / 100,
      FNumber: 16,
      ISOSpeedRatings: 100,
      BrightnessValue: -3,
    });

    expect(reading?.source).toBe('exposure');
    expect(reading?.ev).toBeCloseTo(14.644, 3);
    expect(reading?.lux).toBeCloseTo(64000, -2);
    expect(reading?.isLow).toBe(false);
  });

  it('reads the iOS ISO array and rational strings', () => {
    const reading = estimateSceneLight({
      ExposureTime: '1/30',
      FNumber: '9/5',
      ISOSpeedRatings: [800],
    });

    expect(reading?.source).toBe('exposure');
    expect(reading?.ev).toBeCloseTo(3.603, 3);
    expect(reading?.lux).toBeCloseTo(30.38, 1);
    expect(reading?.isLow).toBe(true);
  });

  it('reads PhotographicSensitivity when ISOSpeedRatings is missing', () => {
    const reading = estimateSceneLight({
      ExposureTime: 1,
      FNumber: 1,
      PhotographicSensitivity: 100,
    });

    expect(reading?.ev).toBe(0);
  });

  it('falls back to BrightnessValue when the triple is incomplete', () => {
    const reading = estimateSceneLight({ BrightnessValue: 1, FNumber: 2 });

    expect(reading).toEqual({
      ev: 6,
      lux: 160,
      isLow: false,
      source: 'brightness-value',
    });
  });

  it('applies a custom low-light threshold', () => {
    const exif = { BrightnessValue: 1 };

    expect(estimateSceneLight(exif, { lowLightLux: 200 })?.isLow).toBe(true);
    expect(estimateSceneLight(exif, { lowLightLux: 100 })?.isLow).toBe(false);
  });

  it('treats a reading exactly at the threshold as enough light', () => {
    expect(
      estimateSceneLight({ BrightnessValue: 1 }, { lowLightLux: 160 })?.isLow
    ).toBe(false);
  });

  it('defaults the threshold to DEFAULT_LOW_LIGHT_LUX', () => {
    expect(DEFAULT_LOW_LIGHT_LUX).toBe(50);
    expect(estimateSceneLight({ BrightnessValue: -1 })?.isLow).toBe(true);
    expect(estimateSceneLight({ BrightnessValue: 0 })?.isLow).toBe(false);
  });

  it('returns null without usable metadata', () => {
    expect(estimateSceneLight(undefined)).toBeNull();
    expect(estimateSceneLight(null)).toBeNull();
    expect(estimateSceneLight({})).toBeNull();
    expect(
      estimateSceneLight({ ExposureTime: 0, FNumber: 2, ISOSpeedRatings: 100 })
    ).toBeNull();
    expect(estimateSceneLight({ BrightnessValue: 'n/a' })).toBeNull();
  });
});
