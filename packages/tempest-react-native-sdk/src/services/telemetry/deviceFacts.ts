import type * as ExpoCrypto from 'expo-crypto';
import type * as ExpoDevice from 'expo-device';
import { Platform } from 'react-native';

import { defaultPersistentStorage } from '../../storage/persistentDefault';
import type { StorageAdapter } from '../../storage/types';

import type { AppErrorDeviceSchema, AppErrorPlatform } from './appErrorSchema';
import { parseUserAgent } from './userAgent';

/** Default storage key holding the anonymous device identifier. */
export const DEVICE_ID_STORAGE_KEY = 'tempest:device-id';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const MAX_DEVICE_MODEL_LENGTH = 40;

const DEVICE_MODEL = /^[A-Za-z0-9][A-Za-z0-9 ._()+-]*$/;

const PLATFORM_VERSION = /^(?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){0,2}$/;

/** Options of {@link createDeviceFacts}. */
export interface CreateDeviceFactsOptions {
  /** Application version or build, sent as `app_version`. */
  appVersion?: string;
  /** Storage key for the device identifier. Defaults to {@link DEVICE_ID_STORAGE_KEY}. */
  storageKey?: string;
  /** Reporting platform. Defaults to `Platform.OS` (`"ios"`, `"android"` or `"web"`). */
  platform?: AppErrorPlatform;
  /**
   * Accepted for API parity with `tempest-react-sdk` and ignored: on Android
   * and iOS the OS version and model come from `Platform` and `expo-device`,
   * and on web the user agent is parsed without Client Hints.
   */
  clientHints?: boolean;
  /**
   * Native-only extension. Async store that keeps the device id across app
   * launches. Omitted, the id lives in `localStorage` on web and in
   * AsyncStorage on native; when AsyncStorage's native module is missing it
   * lives in memory (one id per launch), with a one-time `console.warn` in
   * development. `null` on native keeps it in memory, without the warning.
   */
  storage?: StorageAdapter | null;
}

/**
 * Accept a device model only when it has the shape of one.
 *
 * @param model The candidate.
 * @returns The trimmed model, or `undefined`.
 */
export function shapeDeviceModel(model: unknown): string | undefined {
  if (typeof model !== 'string') return undefined;
  const trimmed = model.trim();
  if (!trimmed || trimmed.length > MAX_DEVICE_MODEL_LENGTH || !DEVICE_MODEL.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

function shapeVersion(version: unknown): string {
  const text = typeof version === 'number' ? String(version) : version;
  return typeof text === 'string' && PLATFORM_VERSION.test(text.trim()) ? text.trim() : '';
}

function currentPlatform(): AppErrorPlatform {
  return Platform.OS === 'ios' || Platform.OS === 'android' || Platform.OS === 'web'
    ? Platform.OS
    : 'unknown';
}

/**
 * The human-readable model from `expo-device` (`Device.modelName`, e.g.
 * `"iPhone 15 Pro"`), passed through {@link shapeDeviceModel}. Required lazily
 * so a host without the module reads as `undefined`.
 */
function expoModelName(): string | undefined {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const device = require('expo-device') as typeof ExpoDevice;
    return shapeDeviceModel(device.modelName);
  } catch {
    return undefined;
  }
}

/**
 * Read the coarse OS and model of the running device.
 *
 * Android reads `Platform.constants.Release` / `Model`, falling back to
 * `expo-device`'s `modelName` for the model; iOS reads `Platform.Version` and
 * takes the model from `expo-device`'s `modelName` (`"iPhone 15 Pro"`),
 * falling back to `iPhone` / `iPad` when it is unknown or fails the
 * allowlist; web parses the user agent.
 *
 * @returns The OS facts.
 */
export function readNativeOsFacts(): Pick<AppErrorDeviceSchema, 'os_version' | 'device_model'> {
  if (Platform.OS === 'android') {
    const constants = Platform.constants as { Release?: unknown; Model?: unknown };
    const version = shapeVersion(constants.Release);
    const model = shapeDeviceModel(constants.Model) ?? expoModelName();
    return {
      os_version: version ? `Android ${version}` : 'Android',
      ...(model ? { device_model: model } : null),
    };
  }
  if (Platform.OS === 'ios') {
    const isPad = (Platform as { isPad?: boolean }).isPad === true;
    const family = isPad ? 'iPadOS' : 'iOS';
    const version = shapeVersion(Platform.Version);
    return {
      os_version: version ? `${family} ${version}` : family,
      device_model: expoModelName() ?? (isPad ? 'iPad' : 'iPhone'),
    };
  }
  if (typeof navigator !== 'undefined' && typeof navigator.userAgent === 'string') {
    const nav = navigator as Navigator & { maxTouchPoints?: number };
    return parseUserAgent(nav.userAgent, nav.maxTouchPoints ?? 0);
  }
  return {};
}

function expoRandomUUID(): string | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const crypto = require('expo-crypto') as typeof ExpoCrypto;
    const id = crypto.randomUUID();
    return UUID_V4.test(id) ? id.toLowerCase() : null;
  } catch {
    return null;
  }
}

/**
 * Mint a random version-4 UUID with `expo-crypto` (native CSPRNG), falling
 * back to Web Crypto. Never `Math.random`: colliding ids would merge reports
 * of different devices.
 *
 * @returns The UUID, or `null` when no CSPRNG is reachable.
 */
export function randomDeviceId(): string | null {
  const minted = expoRandomUUID();
  if (minted) return minted;
  const host = globalThis.crypto as Partial<Crypto> | undefined;
  return typeof host?.randomUUID === 'function' ? host.randomUUID() : null;
}

/**
 * Write to a synchronous store, ignoring quota and private-mode failures: the
 * id then lives in memory for the session.
 */
function persistSync(store: Storage, key: string, value: string): boolean {
  try {
    store.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function webStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/**
 * Build the `device` getter for `createAppErrorReporter`: platform, coarse OS,
 * model, app version and an anonymous device id.
 *
 * Same contract as `tempest-react-sdk`: the getter is synchronous, the raw
 * user agent never leaves, the model passes an allowlist, and `device_id` is
 * a random v4 UUID (a stored value that is not one is replaced). With an async
 * `storage`, the stored id is adopted as soon as it is read; reports raised in
 * the first instants of a launch may carry the freshly minted id instead.
 *
 * @param options App version, storage, platform.
 * @returns A getter returning the device facts.
 *
 * @example
 * const reporter = createAppErrorReporter({
 *   endpoint: `${API_URL}/api/app-errors`,
 *   device: createDeviceFacts({ appVersion: '1.4.0' }),
 * });
 */
export function createDeviceFacts(
  options: CreateDeviceFactsOptions = {}
): () => AppErrorDeviceSchema {
  const { appVersion, storageKey = DEVICE_ID_STORAGE_KEY, platform = currentPlatform() } = options;
  const syncStore = options.storage ? null : webStorage();
  let deviceId: string | null = null;
  try {
    const stored = syncStore?.getItem(storageKey) ?? null;
    if (stored !== null && UUID_V4.test(stored)) deviceId = stored;
  } catch {
    deviceId = null;
  }
  if (deviceId === null) {
    deviceId = randomDeviceId();
    if (deviceId && syncStore) persistSync(syncStore, storageKey, deviceId);
  }
  const asyncStore =
    options.storage === undefined && syncStore === null
      ? defaultPersistentStorage('createDeviceFacts', 'the device_id')
      : options.storage;
  if (asyncStore) {
    const minted = deviceId;
    void asyncStore
      .getItem(storageKey)
      .then(async (stored) => {
        if (stored !== null && UUID_V4.test(stored)) {
          deviceId = stored;
        } else if (minted) {
          await asyncStore.setItem(storageKey, minted);
        }
      })
      .catch(() => undefined);
  }
  return () => {
    const device: AppErrorDeviceSchema = { platform, ...readNativeOsFacts() };
    if (appVersion) device.app_version = appVersion;
    if (deviceId) device.device_id = deviceId;
    return device;
  };
}
