/**
 * Coarse OS facts from a browser user agent, used by `createDeviceFacts` when
 * the app runs on web through react-native-web. Ported from
 * `tempest-react-sdk`'s `device-facts.ts` (same allowlists and caps).
 */
/**
 * Android UA tokens that sit where the model would and are not one.
 *
 * `K` is Chrome's reduced user agent (`Linux; Android 10; K`), which also
 * freezes the version at `10`; `Mobile`/`Tablet` come from Firefox, `wv` from
 * WebView.
 */
const ANDROID_NON_MODELS = new Set(['K', 'Mobile', 'Tablet', 'wv']);

/** A locale token (`en-us`, `pt-BR`), which old Android user agents put before the model. */
const LOCALE = /^[a-z]{2}(?:[-_][a-z]{2})?$/i;

/**
 * Longest device model accepted, in characters.
 *
 * Real models stay well under it — `SM-S918B` is 8, `Redmi Note 12 Pro+ 5G` is
 * 21 — so the cap only bounds how much free text a custom user agent could
 * smuggle through a value that passes the charset.
 *
 * Not lowered, by measurement (#657, security audit run-16 §6, which asked
 * whether a shorter cap or a required digit/hyphen would keep a short name
 * such as `Alice Souza CPF 12345678900` out). Over the 44 809 distinct models
 * in Google Play's supported-devices list that pass {@link DEVICE_MODEL}
 * (19/11/2026): a cap of 30 drops 41 real models, 24 drops 251, and 40 drops
 * one; requiring a digit drops 4 334 (`ADMIRE SHINE`, `AI PONT PLUS`), a digit
 * or a hyphen 4 108. Real models are free text too —
 * `HTC Sensation XE with Beats Audio Z715a` is 39 characters — so no shape
 * tells a 27-character name with a number from a model, and every rule that
 * tries drops real devices from every report. The value needs the embedding
 * browser or WebView to write it, and it only reaches the app's own error
 * endpoint. Method in `docs/internal/decisions.md`.
 */
const MAX_DEVICE_MODEL_LENGTH = 40;

/**
 * Shape of a device model: letters, digits, space and `._()+-`, starting with a
 * letter or a digit.
 *
 * Built from models phones actually report — `SM-S918B`, `Pixel 8 Pro`,
 * `moto g(60)`, `M2101K6G`, `CPH2449`, `2201117TG`, `ONEPLUS A6013`,
 * `Redmi Note 9 Pro`, `ASUS_X00TD`, `Nokia 7.2`, `Redmi Note 12 Pro+ 5G`. It is
 * an allowlist because the model is the one free-form value read off the user
 * agent: a WebView or a custom browser can write anything in that segment
 * (`user=alice@example.com token=abc123` was observed in an audit), and what
 * does not look like a model is dropped rather than uploaded. `=`, `@`, `:`,
 * `/`, `;` and every control character are outside the set, which is what keeps
 * key-value pairs, e-mails and URLs out.
 */
const DEVICE_MODEL = /^[A-Za-z0-9][A-Za-z0-9 ._()+-]*$/;

/**
 * Accept a device model only when it has the shape of one.
 *
 * @param model - The candidate, already trimmed.
 * @returns The model, or `undefined` when it is empty, longer than
 *   {@link MAX_DEVICE_MODEL_LENGTH} or outside the model charset.
 */
function deviceModel(model: string): string | undefined {
  if (model.length > MAX_DEVICE_MODEL_LENGTH || !DEVICE_MODEL.test(model)) return undefined;
  return model;
}

/**
 * Shape of a Client Hints `platformVersion`: one to three dotted groups of up
 * to three digits, without a leading zero — `14.0.0` (Android), `15.0.0`
 * (Windows 11), `0.3.0` (Windows 8.1), `14.2.1` and `10.15.7` (macOS).
 *
 * The hint is answered by whatever browser or WebView embeds the app, and it
 * was interpolated into `os_version` as it came: `"14 user=alice"` was
 * uploaded as `"Android 14 user=alice"` (security audit run-16 §6, #657). Like
 * the model (#644), what does not have the shape is dropped, and the user
 * agent's version stays. Up to 0.91.0 the shape took four groups of up to
 * five digits, a 23-character channel of arbitrary digits that no real
 * version needs; the bound is now the widest real one (#684). ChromeOS
 * reports five-digit groups (`15183.69.0`), but its hint is never read.
 *
 * The versions read from the user agent itself pass the same shape (see
 * {@link shapedVersion}).
 */
const PLATFORM_VERSION = /^(?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){0,2}$/;

/**
 * The version as read, when it has the shape of a real one, or `""`.
 *
 * Applied to the versions the user agent carries — Android `Android <v>;`,
 * iOS `OS <v>`, the iPadOS desktop-mode `Version/<v>`. Their patterns took
 * digits only but no bound (`[\d.]+` even took `"..."`), so a WebView's user
 * agent was a channel of any length into `os_version` (security audit run-18,
 * #782). Every real one — `4.4.2`, `14`, `17.2.1` — fits
 * {@link PLATFORM_VERSION}; what does not is dropped and the bare family is
 * reported, as for the reduced user agent.
 *
 * @param version - The dotted version read from the user agent.
 * @returns The version, or `""` when it does not have the shape.
 */
function shapedVersion(version: string | undefined): string {
  return version !== undefined && PLATFORM_VERSION.test(version) ? version : '';
}

/** The OS facts read from a user agent: the coarse version and, on Android, the model. */
export interface UserAgentFacts {
  /** Coarse operating system, e.g. `"Android 14"`, `"iOS 17.2"`, `"macOS"`. */
  os_version?: string;
  /** Device model, when the user agent still carries one. */
  device_model?: string;
}

/**
 * Turn an Apple `17_2_1` version token into `17.2.1`.
 *
 * @param token - The underscore-separated version.
 * @returns The dotted version.
 */
function dotted(token: string): string {
  return token.replace(/_/g, '.');
}

/**
 * Read the Android version and model out of the user agent.
 *
 * Chrome's reduced user agent (`Linux; Android 10; K`) freezes **both**: every
 * Android device reports version 10 and model `K`. Reporting that as
 * `"Android 10"` would be a confident lie, so the reduced form yields bare
 * `"Android"` and no model — Client Hints fill them in where available.
 *
 * The model segment runs to the next `;` or to the `)` that closes the
 * platform group, keeping a balanced pair inside it: Motorola reports
 * `moto g(60)`, which a plain `[^;)]*` would cut to `moto g(60`. What is left
 * after the `Build/` suffix must then pass the model allowlist, or no model is
 * reported.
 *
 * @param ua - The user agent.
 * @returns The facts, or `null` when this is not an Android user agent.
 */
function parseAndroid(ua: string): UserAgentFacts | null {
  const match = /Android(?:\s+([\d.]+))?;\s*((?:[^;()]|\([^;()]*\))*)/.exec(ua);
  if (!match) return null;
  const version = shapedVersion(match[1]);
  const model = (match[2] ?? '').replace(/\s+Build\/.*$/, '').trim();
  if (model === 'K') return { os_version: 'Android' };
  const facts: UserAgentFacts = { os_version: version ? `Android ${version}` : 'Android' };
  if (!ANDROID_NON_MODELS.has(model) && !LOCALE.test(model)) {
    const checked = deviceModel(model);
    if (checked) facts.device_model = checked;
  }
  return facts;
}

/**
 * Read the coarse operating system and model from a user agent string.
 *
 * Coarse on purpose: the raw user agent is a fingerprint (LGPD), so only the
 * family, its version and the Android model leave this function. Desktop
 * versions are dropped because browsers froze them — every Mac reports
 * `10_15_7` and both Windows 10 and 11 report `NT 10.0`.
 *
 * An iPad in desktop mode sends a Mac user agent; `maxTouchPoints > 1` is what
 * tells it apart, and the `Version/` token (Safari's, which tracks iPadOS) is
 * the best version left.
 *
 * @param ua - `navigator.userAgent`.
 * @param maxTouchPoints - `navigator.maxTouchPoints`.
 * @returns The OS facts; empty when the family is not recognised.
 */
export function parseUserAgent(ua: string, maxTouchPoints: number = 0): UserAgentFacts {
  const android = parseAndroid(ua);
  if (android) return android;
  const ios = /\b(iPhone|iPod|iPad)\b.*?\bOS (\d+(?:_\d+)*)/.exec(ua);
  if (ios) {
    const device = ios[1] === 'iPad' ? 'iPad' : 'iPhone';
    const family = device === 'iPad' ? 'iPadOS' : 'iOS';
    const version = shapedVersion(dotted(ios[2] ?? ''));
    return { os_version: version ? `${family} ${version}` : family, device_model: device };
  }
  if (/\bMacintosh\b/.test(ua)) {
    if (maxTouchPoints > 1) {
      const version = shapedVersion(/\bVersion\/(\d+(?:\.\d+)*)/.exec(ua)?.[1]);
      return {
        os_version: version ? `iPadOS ${version}` : 'iPadOS',
        device_model: 'iPad',
      };
    }
    return { os_version: 'macOS' };
  }
  if (/\bWindows\b/.test(ua)) return { os_version: 'Windows' };
  if (/\bCrOS\b/.test(ua)) return { os_version: 'ChromeOS' };
  if (/\bLinux\b/.test(ua)) return { os_version: 'Linux' };
  return {};
}
