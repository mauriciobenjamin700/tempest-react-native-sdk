import type * as ExpoImagePicker from 'expo-image-picker';
import { Linking } from 'react-native';

import { askThroughGate } from '../permissions/gate';
import type { PermissionPromptGate } from '../permissions/promptTypes';
import type { PermissionKind } from '../permissions/types';

import { CameraCaptureError } from './errors';

import type {
  CameraAdapter,
  CameraCaptureOptions,
  CameraPermissionStatus,
  CapturedMedia,
} from './types';

type ImagePickerModule = typeof ExpoImagePicker;

type PermissionLike = {
  granted?: boolean;
  status?: string;
  canAskAgain?: boolean;
};

function loadImagePicker(): ImagePickerModule | null {
  try {
    // Lazy require avoids crashing Jest or Web environments when native modules are absent.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-image-picker') as ImagePickerModule;
    if (
      mod &&
      typeof mod.launchCameraAsync === 'function' &&
      typeof mod.getCameraPermissionsAsync === 'function'
    ) {
      return mod;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Map an `expo-image-picker` permission response to a {@link CameraPermissionStatus}:
 * granted wins, then `canAskAgain: false` is `blocked`, then `undetermined`,
 * and anything else (including no response) is `denied`.
 *
 * @param response - What a `get*PermissionsAsync`/`request*PermissionsAsync` call returned.
 * @returns The SDK status.
 */
export function mapExpoPermissionStatus(
  response: PermissionLike | null | undefined
): CameraPermissionStatus {
  if (!response) {
    return 'denied';
  }
  if (response.granted || response.status === 'granted') {
    return 'granted';
  }
  if (response.canAskAgain === false) {
    return 'blocked';
  }
  if (response.status === 'undetermined') {
    return 'undetermined';
  }
  return 'denied';
}

function mapAssetToMedia(
  asset: ExpoImagePicker.ImagePickerAsset
): CapturedMedia {
  return {
    uri: asset.uri,
    ...(typeof asset.width === 'number' ? { width: asset.width } : {}),
    ...(typeof asset.height === 'number' ? { height: asset.height } : {}),
    ...(typeof asset.mimeType === 'string' ? { mimeType: asset.mimeType } : {}),
    ...(typeof asset.fileSize === 'number' ? { fileSize: asset.fileSize } : {}),
    ...(typeof asset.base64 === 'string' ? { base64: asset.base64 } : {}),
  };
}

function buildPickerOptions(
  picker: ImagePickerModule,
  options?: CameraCaptureOptions,
  includeCameraType = true
): ExpoImagePicker.ImagePickerOptions {
  const pickerOptions: ExpoImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
  };

  if (options?.quality !== undefined) {
    pickerOptions.quality = options.quality;
  }
  if (options?.allowsEditing !== undefined) {
    pickerOptions.allowsEditing = options.allowsEditing;
  }
  if (options?.aspect !== undefined) {
    pickerOptions.aspect = options.aspect;
  }
  if (options?.base64 !== undefined) {
    pickerOptions.base64 = options.base64;
  }
  if (includeCameraType && options?.facing) {
    pickerOptions.cameraType =
      options.facing === 'front'
        ? (picker.CameraType?.front ?? ('front' as ExpoImagePicker.CameraType))
        : (picker.CameraType?.back ?? ('back' as ExpoImagePicker.CameraType));
  }

  return pickerOptions;
}

/**
 * The default {@link CameraAdapter}, on top of the optional peer
 * `expo-image-picker` (loaded lazily, so the app runs without it).
 *
 * Without the module, `isAvailable` is `false`, the status getters answer
 * `denied` and `capturePhoto`/`pickFromLibrary` throw a `CameraCaptureError`
 * with code `unavailable`. A capture or pick checks its permission first,
 * prompts when it can, and throws `permission` (denied) or
 * `permission-blocked`; a cancelled picker resolves `null`. Only images are
 * picked. `openSettings` uses `Linking.openSettings`.
 *
 * With `options.prompt` (the `ask` of `usePermissionPrompt`, alone or with
 * prompt options), every system request (`requestPermission`, and the one a
 * capture or pick makes) shows the styled pre-permission prompt first; the
 * system dialog runs only after "Permitir", and "Agora não" leaves the
 * status as it was (a capture then throws `permission`).
 *
 * @param loadModule - Returns the `expo-image-picker` module, or `null`. Default: a guarded `require`.
 * @param options - `prompt`: the pre-permission prompt gate.
 * @returns The adapter.
 *
 * @example
 * const camera = useCamera(createExpoImagePickerAdapter());
 * const { ask } = usePermissionPrompt();
 * const prompted = useMemo(() => createExpoImagePickerAdapter(undefined, { prompt: ask }), [ask]);
 */
export function createExpoImagePickerAdapter(
  loadModule: () => ImagePickerModule | null = loadImagePicker,
  options: { prompt?: PermissionPromptGate } = {}
): CameraAdapter {
  const { prompt } = options;

  async function requestSystem(
    kind: PermissionKind,
    get: () => Promise<PermissionLike>,
    request: () => Promise<PermissionLike>
  ): Promise<PermissionLike> {
    if (!prompt) {
      return request();
    }
    await askThroughGate(prompt, kind, { get, request });
    return get();
  }

  function safeLoad(): ImagePickerModule | null {
    try {
      return loadModule();
    } catch {
      return null;
    }
  }

  return {
    async isAvailable(): Promise<boolean> {
      try {
        const picker = safeLoad();
        if (!picker) {
          return false;
        }
        await picker.getCameraPermissionsAsync();
        return true;
      } catch {
        return false;
      }
    },

    async getPermissionStatus(): Promise<CameraPermissionStatus> {
      try {
        const picker = safeLoad();
        if (!picker) {
          return 'denied';
        }
        const response = await picker.getCameraPermissionsAsync();
        return mapExpoPermissionStatus(response);
      } catch {
        return 'denied';
      }
    },

    async requestPermission(): Promise<CameraPermissionStatus> {
      try {
        const picker = safeLoad();
        if (!picker) {
          return 'denied';
        }
        const response = await requestSystem(
          'camera',
          () => picker.getCameraPermissionsAsync(),
          () => picker.requestCameraPermissionsAsync()
        );
        return mapExpoPermissionStatus(response);
      } catch {
        return 'denied';
      }
    },

    async openSettings(): Promise<void> {
      await Linking.openSettings();
    },

    async capturePhoto(
      options?: CameraCaptureOptions
    ): Promise<CapturedMedia | null> {
      const picker = safeLoad();
      if (!picker) {
        throw new CameraCaptureError('unavailable', 'Camera module is unavailable.');
      }

      const current = await picker.getCameraPermissionsAsync();
      let mappedStatus = mapExpoPermissionStatus(current);

      if (mappedStatus !== 'granted') {
        if (mappedStatus === 'blocked') {
          throw new CameraCaptureError(
            'permission-blocked',
            'Camera permission is blocked. Open settings to enable access.'
          );
        }
        const requested = await requestSystem(
          'camera',
          () => picker.getCameraPermissionsAsync(),
          () => picker.requestCameraPermissionsAsync()
        );
        mappedStatus = mapExpoPermissionStatus(requested);
        if (mappedStatus !== 'granted') {
          throw mappedStatus === 'blocked'
            ? new CameraCaptureError(
                'permission-blocked',
                'Camera permission is blocked. Open settings to enable access.'
              )
            : new CameraCaptureError('permission', 'Camera permission was denied.');
        }
      }

      const result = await picker.launchCameraAsync(
        buildPickerOptions(picker, options, true)
      );

      if (result.canceled || !result.assets?.length) {
        return null;
      }

      return mapAssetToMedia(result.assets[0]);
    },

    async pickFromLibrary(
      options?: CameraCaptureOptions
    ): Promise<CapturedMedia | null> {
      const picker = safeLoad();
      if (!picker || typeof picker.launchImageLibraryAsync !== 'function') {
        throw new CameraCaptureError('unavailable', 'Photo library module is unavailable.');
      }

      if (typeof picker.getMediaLibraryPermissionsAsync === 'function') {
        const current = await picker.getMediaLibraryPermissionsAsync();
        let mappedStatus = mapExpoPermissionStatus(current);

        if (mappedStatus !== 'granted') {
          if (mappedStatus === 'blocked') {
            throw new CameraCaptureError(
              'permission-blocked',
              'Photo library permission is blocked. Open settings to enable access.'
            );
          }
          if (typeof picker.requestMediaLibraryPermissionsAsync === 'function') {
            const requested = await requestSystem(
              'mediaLibrary',
              () => picker.getMediaLibraryPermissionsAsync(),
              () => picker.requestMediaLibraryPermissionsAsync()
            );
            mappedStatus = mapExpoPermissionStatus(requested);
            if (mappedStatus !== 'granted') {
              throw mappedStatus === 'blocked'
                ? new CameraCaptureError(
                    'permission-blocked',
                    'Photo library permission is blocked. Open settings to enable access.'
                  )
                : new CameraCaptureError('permission', 'Photo library permission was denied.');
            }
          }
        }
      }

      const result = await picker.launchImageLibraryAsync(
        buildPickerOptions(picker, options, false)
      );

      if (result.canceled || !result.assets?.length) {
        return null;
      }

      return mapAssetToMedia(result.assets[0]);
    },
  };
}
