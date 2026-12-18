import type * as ExpoDevice from 'expo-device';

import type { DeviceProfile } from './types';

const BYTES_PER_MIB = 1024 * 1024;

const BYTES_PER_GIB = 1024 * BYTES_PER_MIB;

/** `navigator.deviceMemory` is Chromium-only and absent from the DOM lib. */
interface DeviceMemoryNavigator extends Navigator {
  deviceMemory?: number;
}

/** `performance.memory` is a non-standard Chromium extension. */
interface HeapPerformance extends Performance {
  memory?: { usedJSHeapSize: number };
}

/**
 * Used JS heap in MiB, rounded to one decimal.
 *
 * @returns The heap usage, or `null` outside Chromium.
 */
function readHeapUsedMb(): number | null {
  if (typeof performance === 'undefined') return null;
  const memory = (performance as HeapPerformance).memory;
  if (!memory) return null;
  return Math.round((memory.usedJSHeapSize / BYTES_PER_MIB) * 10) / 10;
}

/**
 * Total device RAM from `expo-device` (`Device.totalMemory`, bytes) in GiB,
 * rounded to one decimal. Required lazily so a host without the module reads
 * as `null` instead of crashing.
 *
 * @returns The RAM in GiB, or `null` when unknown (always on web).
 */
function readNativeMemoryGb(): number | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const device = require('expo-device') as typeof ExpoDevice;
    const bytes = device.totalMemory;
    if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) return null;
    return Math.round((bytes / BYTES_PER_GIB) * 10) / 10;
  } catch {
    return null;
  }
}

/**
 * Sample the device capabilities the platform reports.
 *
 * On web the fields come from the browser as in `tempest-react-sdk`
 * (`navigator.deviceMemory`, `hardwareConcurrency`, `performance.memory`).
 * On Android and iOS `deviceMemoryGb` is the total RAM from `expo-device`
 * (`Device.totalMemory`, rounded to one decimal GiB, not bucketed to a power
 * of two as the browser does); `hardwareConcurrency` and `jsHeapUsedMb` stay
 * `null` because neither React Native nor `expo-device` exposes them.
 *
 * @returns The profile, with `null` for anything this platform withholds.
 *
 * @example
 * ```typescript
 * const device = readDeviceProfile();
 * console.log(device.hardwareConcurrency); // 8
 * console.log(device.deviceMemoryGb);      // 8 on Chromium, null on Safari
 * ```
 */
export function readDeviceProfile(): DeviceProfile {
  if (typeof navigator === 'undefined') {
    return { hardwareConcurrency: null, deviceMemoryGb: readNativeMemoryGb(), jsHeapUsedMb: null };
  }
  const nav = navigator as DeviceMemoryNavigator;
  return {
    hardwareConcurrency: nav.hardwareConcurrency ?? null,
    deviceMemoryGb: nav.deviceMemory ?? readNativeMemoryGb(),
    jsHeapUsedMb: readHeapUsedMb(),
  };
}
