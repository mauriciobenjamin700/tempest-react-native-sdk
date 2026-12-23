/**
 * System permissions the SDK can read, request and pre-ask for
 * (`PermissionPage`, `usePermissionStatus`, `PermissionPrompt`).
 *
 * `mediaLibrary` is the photo library read access of `expo-image-picker`.
 */
export type PermissionKind = 'camera' | 'microphone' | 'location' | 'notifications' | 'mediaLibrary';

/** Normalized permission status across Expo modules. */
export type PermissionStatus = 'undetermined' | 'granted' | 'denied';

/** The response shape every Expo `get*PermissionsAsync`/`request*PermissionsAsync` shares. */
export type RawPermissionResponse = {
  status?: string;
  granted?: boolean;
  canAskAgain?: boolean;
  /** iOS detail of the module; for `expo-notifications` its `status` is the `IosAuthorizationStatus`. */
  ios?: object;
};

/**
 * How to read and request one permission. The SDK builds one per
 * {@link PermissionKind} from the Expo module; pass your own to
 * `PermissionPrompt` (`driver`) to run extra setup before the system dialog,
 * or to drive the prompt without a native module (tests, web demos).
 */
export type PermissionDriver = {
  /** Reads the permission without showing anything. */
  get: () => Promise<RawPermissionResponse>;
  /** Shows the system dialog (or resolves at once when the OS no longer asks). */
  request: () => Promise<RawPermissionResponse>;
};

/** A permission response reduced to the SDK's status and whether the OS still asks. */
export type NormalizedPermissionResult = {
  status: PermissionStatus;
  canAskAgain: boolean;
};
