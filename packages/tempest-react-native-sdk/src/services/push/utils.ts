import { Platform } from 'react-native';

/**
 * Decode a base64url-encoded VAPID public key into bytes.
 *
 * Kept only for API parity with the web SDK, where it feeds
 * `PushManager.subscribe({ applicationServerKey })`. The native client does
 * not use it: `expo-notifications` hands out Expo/FCM/APNs tokens and needs
 * no VAPID key. Useful only for code shared with a web build.
 *
 * @param base64String - VAPID public key (URL-safe base64).
 * @returns The decoded key as bytes.
 */
export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const output = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i++) {
    output[i] = rawData.charCodeAt(i);
  }
  return output;
}

/**
 * Whether this runtime can receive remote push through `expo-notifications`:
 * Android and iOS. Native divergence: the web SDK checks the browser Push API;
 * `expo-notifications` documents no web push support, so web returns `false`
 * (use the web SDK's `WebPushClient` there). Simulators and Expo Go on
 * Android also cannot obtain a token — `subscribe` reports that as an error.
 *
 * @returns `true` on Android and iOS.
 */
export function isPushSupported(): boolean {
  return Platform.OS === 'android' || Platform.OS === 'ios';
}
