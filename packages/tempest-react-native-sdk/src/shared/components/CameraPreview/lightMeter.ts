/**
 * Scene-light estimation from the EXIF metadata of a still capture.
 *
 * `expo-camera` gives JavaScript no access to preview frames, so the light
 * meter reads what the camera's own auto-exposure chose for a capture: the
 * exposure time, aperture and ISO (or, as a fallback, the APEX
 * `BrightnessValue` iOS writes). These are reflected-light values: they
 * assume an average (18 % grey) scene, so a white wall reads brighter and a
 * dark object darker than the light actually falling on them.
 *
 * Pure functions, no native module: safe to unit test and to reuse on EXIF
 * coming from any other source.
 */

/**
 * Default threshold, in approximate lux, below which a reading is `isLow`.
 *
 * 50 lux is a dim living room; a lit office is 300–500 lux. It is a
 * starting point, not a calibrated value: recalibrate it against the rule the
 * product already uses (for example the web app's brightness threshold) on
 * physical devices, because the scale differs from a pixel-luminance
 * average.
 */
export const DEFAULT_LOW_LIGHT_LUX = 50;

/**
 * Incident-light calibration constant `C` divided by 100 (ISO 100):
 * `E = 2^EV100 · C / 100` with the common `C = 250`.
 */
const LUX_PER_EV0 = 2.5;

/** APEX speed value of ISO 100: `Sv = log2(100 / 3.125) = 5`. */
const APEX_SV_ISO_100 = 5;

/** Which EXIF fields produced a {@link CameraLightReading}. */
export type CameraLightSource = 'exposure' | 'brightness-value';

/** One light-level estimate. */
export type CameraLightReading = {
  /** Exposure value normalized to ISO 100 (EV100). Higher is brighter. */
  ev: number;
  /** Approximate scene illuminance, `2.5 · 2^ev`. Not a lux-meter value. */
  lux: number;
  /** `lux` is below the configured `lowLightLux`. */
  isLow: boolean;
  /**
   * `exposure` when computed from `ExposureTime`, `FNumber` and ISO (both
   * platforms); `brightness-value` when only the APEX `BrightnessValue` was
   * present.
   */
  source: CameraLightSource;
};

/** Options for {@link estimateSceneLight}. */
export type EstimateSceneLightOptions = {
  /** Threshold for `isLow`. Defaults to {@link DEFAULT_LOW_LIGHT_LUX}. */
  lowLightLux?: number;
};

/**
 * EV100 from an exposure triple: `log2(N² / t) − log2(ISO / 100)`.
 *
 * @param exposureTime - Shutter time in seconds.
 * @param fNumber - Aperture f-number.
 * @param iso - ISO sensitivity.
 * @returns The exposure value at ISO 100.
 */
export function exposureToEv100(exposureTime: number, fNumber: number, iso: number): number {
  return Math.log2((fNumber * fNumber) / exposureTime) - Math.log2(iso / 100);
}

/**
 * EV100 from an APEX brightness value: `Ev = Bv + Sv` with `Sv = 5` at
 * ISO 100.
 *
 * @param brightnessValue - EXIF `BrightnessValue` (APEX Bv).
 * @returns The exposure value at ISO 100.
 */
export function brightnessValueToEv100(brightnessValue: number): number {
  return brightnessValue + APEX_SV_ISO_100;
}

/**
 * Approximate illuminance for an EV100 (`lux ≈ 2.5 · 2^EV100`).
 *
 * @param ev - Exposure value at ISO 100.
 * @returns Approximate lux.
 */
export function ev100ToLux(ev: number): number {
  return LUX_PER_EV0 * 2 ** ev;
}

/**
 * Reads an EXIF number that may arrive as a number, a numeric or rational
 * string (`"1/60"`), or an array whose first item is the value (iOS
 * `ISOSpeedRatings`).
 *
 * @param value - The raw EXIF value.
 * @returns The finite number, or `null`.
 */
function readExifNumber(value: unknown): number | null {
  if (Array.isArray(value)) {
    return value.length > 0 ? readExifNumber(value[0]) : null;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value !== 'string') {
    return null;
  }
  const [numerator, denominator] = value.split('/');
  const parsed =
    denominator === undefined
      ? Number(numerator)
      : Number(numerator) / Number(denominator);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Reads a strictly positive EXIF number.
 *
 * @param value - The raw EXIF value.
 * @returns The number when finite and `> 0`, otherwise `null`.
 */
function readPositive(value: unknown): number | null {
  const parsed = readExifNumber(value);
  return parsed !== null && parsed > 0 ? parsed : null;
}

/**
 * EV100 from the exposure triple, when all three fields are usable.
 *
 * @param exif - EXIF dictionary.
 * @returns EV100, or `null` when a field is missing or not positive.
 */
function evFromExposure(exif: Record<string, unknown>): number | null {
  const exposureTime = readPositive(exif.ExposureTime);
  const fNumber = readPositive(exif.FNumber);
  const iso = readPositive(exif.ISOSpeedRatings ?? exif.PhotographicSensitivity);
  if (exposureTime === null || fNumber === null || iso === null) {
    return null;
  }
  return exposureToEv100(exposureTime, fNumber, iso);
}

/**
 * Estimates the scene light from a capture's EXIF.
 *
 * The exposure triple wins over `BrightnessValue` so Android (where
 * `BrightnessValue` is often absent or device-specific) and iOS read on the
 * same scale and one threshold serves both. In very dark scenes the camera
 * hits its longest shutter / highest ISO, so the estimate floors there and
 * reads brighter than reality: `isLow` stays correct, the exact lux does not.
 *
 * @param exif - The `exif` object of a capture (`exif: true`).
 * @param options - See {@link EstimateSceneLightOptions}.
 * @returns The reading, or `null` when the metadata has no usable fields.
 */
export function estimateSceneLight(
  exif: Record<string, unknown> | null | undefined,
  options: EstimateSceneLightOptions = {}
): CameraLightReading | null {
  if (!exif) {
    return null;
  }
  const lowLightLux = options.lowLightLux ?? DEFAULT_LOW_LIGHT_LUX;
  const exposureEv = evFromExposure(exif);
  const brightness = readExifNumber(exif.BrightnessValue);
  let ev: number;
  let source: CameraLightSource;
  if (exposureEv !== null) {
    ev = exposureEv;
    source = 'exposure';
  } else if (brightness !== null) {
    ev = brightnessValueToEv100(brightness);
    source = 'brightness-value';
  } else {
    return null;
  }
  const lux = ev100ToLux(ev);
  return { ev, lux, isLow: lux < lowLightLux, source };
}
