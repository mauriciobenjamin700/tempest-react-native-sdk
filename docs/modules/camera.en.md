# Camera and barcode reading

This page covers two subpaths:

- `tempest-react-native-sdk/camera`: live preview (`CameraPreview`, with photo capture
  and a light meter), a ready-made barcode
  reader (`BarcodeScanner`), permission reading (`useMediaPermission`) and the photo
  capture *adapters* (the real one and a mock for tests). 📷
- `tempest-react-native-sdk/capture`: pure barcode helpers (format names, normalising
  reads).

```tsx
import { BarcodeScanner, CameraPreview, useMediaPermission } from 'tempest-react-native-sdk/camera';
import { normalizeBarcode, type BarcodeScanResult } from 'tempest-react-native-sdk/capture';
```

To take a photo or pick one from the gallery, the hook is `useCamera` from
`tempest-react-native-sdk/hooks`, which uses the adapter described here and opens the
system camera. To shoot from your own preview (frame, overlay), use the `CameraPreview`
`ref` ([Take a picture from the preview](#take-a-picture-from-the-preview)).

## Install the peers

```bash
npx expo install expo-camera
```

| Part | Peer | Note |
| --- | --- | --- |
| `CameraPreview`, `BarcodeScanner`, `useMediaPermission` | `expo-camera` | Optional; install it if you use them. |
| `createExpoImagePickerAdapter` / `useCamera` | `expo-image-picker` | Already a required peer of the SDK. Loaded on first use. |
| `createMockCameraAdapter` | — | Plain JavaScript. |
| `/capture` | — | Only uses `expo-camera` **types**; loads nothing native. |

Declare the permission texts in the `app.json` plugins:

```json title="app.json"
{
  "expo": {
    "plugins": [
      [
        "expo-camera",
        {
          "cameraPermission": "Allow $(PRODUCT_NAME) to use your camera to take photos and scan codes.",
          "microphonePermission": false,
          "recordAudioAndroid": false
        }
      ],
      [
        "expo-image-picker",
        {
          "photosPermission": "Allow $(PRODUCT_NAME) to access your photos to pick images.",
          "cameraPermission": "Allow $(PRODUCT_NAME) to use your camera to capture images."
        }
      ]
    ]
  }
}
```

!!! note "Expo Go or development build"
    `expo-camera` and `expo-image-picker` are Expo SDK modules and run in an Expo Go that
    ships them. The `app.json` permission texts only land in a *development build* or a
    store build (`npx expo run:android|ios` or
    `npx eas-cli@latest build --profile development`).

!!! warning "The iOS simulator has no camera"
    On the iOS simulator (and in a browser without a camera) `CameraPreview` shows the
    "camera unavailable" state or your `fallback`. Test barcode reading on a real device or
    on an Android emulator with a virtual camera.

## `CameraPreview`

A live preview with the permission flow built in. The component decides on its own what
to show:

| Situation | What shows |
| --- | --- |
| No `expo-camera` (or no camera) | `fallback`, or an `EmptyState` with `unavailableTitle` / `unavailableDescription`. |
| Reading the permission | "Verificando câmera..." |
| Permission not asked yet, or denied | `EmptyState` with a **Permitir câmera** button. |
| Blocked (the OS will not ask again) | `EmptyState` with **Abrir Configurações**. |
| `active={false}` or app in background | "Câmera pausada" (the camera is released). |
| Granted and active | The camera, with `overlay` on top. |

The permission is read again whenever the app returns to the foreground, where a change
made in Settings lands.

```tsx
import { useState } from 'react';
import { View } from 'react-native';

import { CameraPreview } from 'tempest-react-native-sdk/camera';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function TicketScanner() {
  const [active, setActive] = useState(true);
  const [last, setLast] = useState<string | null>(null);

  return (
    <View style={{ flex: 1 }}>
      <CameraPreview
        active={active}
        enableBarcodeScanner
        barcodeTypes={['qr']}
        onBarcodeScanned={({ data }) => {
          setLast(data);
          setActive(false);
        }}
        overlay={<ThemedText>Point at the ticket QR code</ThemedText>}
        unavailableTitle="Camera unavailable"
        style={{ flex: 1 }}
      />
      {last ? <ThemedText>Read: {last}</ThemedText> : null}
      <Button label="Scan another" onPress={() => setActive(true)} />
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `active` | `boolean` | `true` | Turns the camera on. `false` releases the device without unmounting. |
| `facing` | `'back' \| 'front'` | `'back'` | Which camera. |
| `enableBarcodeScanner` | `boolean` | `false` | Turns barcode reading on. |
| `barcodeTypes` | `string[]` | QR | `expo-camera` types (`'qr'`, `'ean13'`, `'code128'`...). See `toExpoBarcodeTypes`. |
| `onBarcodeScanned` | `(result: CameraBarcodeResult) => void` | — | Each read, at most one every 800 ms. |
| `overlay` | `ReactNode` | — | Drawn over the camera (frame, hint). |
| `enableTorch` | `boolean` | `false` | Turns the torch on while the camera is active. |
| `flash` | `'off' \| 'on' \| 'auto'` | `'off'` | Flash fired by `takePicture`, at capture time only. |
| `fallback` | `ReactNode` | — | Replaces the "camera unavailable" state (e.g. a manual-entry field). |
| `unavailableTitle` | `string` | `"Câmera indisponível"` | Title of the unavailable state. |
| `unavailableDescription` | `string` | PT-BR text | Description of the unavailable state. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |
| `ref` | `Ref<CameraPreviewHandle>` | — | `takePicture`, `measureLight` and `isReady` ([below](#take-a-picture-from-the-preview)). |
| `onLightLevel` | `(reading: CameraLightReading) => void` | — | Turns the periodic light meter on ([below](#measure-ambient-light)). |
| `lightMeter` | `CameraLightMeterOptions` | — | Light meter tuning. |
| `labels` | `Partial<CameraPreviewLabels>` | — | State texts: `blockedTitle`, `blockedDescription`, `openSettings`, `permissionTitle`, `permissionDescription`, `allow`, `checking`, `paused`. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Language of the states (`tempest.cameraPreview.*`). English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `labels` | `Partial<BarcodeScannerLabels>` | — | `paused`, `hint`, `found` (`{value}`), `torchOn`, `torchOff` (`tempest.barcodeScanner.*`). The `locale` also goes to `CameraPreview`. |

`CameraBarcodeResult` is `expo-camera`'s raw shape: `{ type, data, bounds?,
cornerPoints? }`. For the web shape, pass it through `normalizeBarcode` or use
`BarcodeScanner`.

!!! info "Language of the states"
    The states ("Allow camera", "Open Settings", "Camera paused"...) follow the
    `I18nProvider` (`tempest.cameraPreview.*` keys). `locale` pins the language;
    `labels`, `unavailableTitle` and `unavailableDescription` win over both.

### Take a picture from the preview

Pass a `ref` to reach the `CameraPreviewHandle` and call `takePicture`. The photo uses the
`flash` prop, applied at capture time only; `enableTorch` remains the lamp that stays lit
during the preview.

```tsx
import { useRef, useState } from 'react';
import { Image, View } from 'react-native';

import {
  CameraCaptureError,
  CameraPreview,
  type CameraFlashMode,
  type CameraPicture,
  type CameraPreviewHandle,
} from 'tempest-react-native-sdk/camera';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function DocumentPhoto() {
  const camera = useRef<CameraPreviewHandle>(null);
  const [flash, setFlash] = useState<CameraFlashMode>('auto');
  const [photo, setPhoto] = useState<CameraPicture | null>(null);
  const [error, setError] = useState<string | null>(null);

  const shoot = async () => {
    try {
      setPhoto(await camera.current!.takePicture({ quality: 0.8 }));
    } catch (caught) {
      if (caught instanceof CameraCaptureError && caught.code === 'not-ready') {
        setError('Wait for the camera to open.');
        return;
      }
      setError('Could not take the photo.');
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <CameraPreview ref={camera} flash={flash} style={{ flex: 1 }} />
      <Button label={`Flash: ${flash}`} onPress={() => setFlash(flash === 'auto' ? 'off' : 'auto')} />
      <Button label="Take photo" onPress={() => void shoot()} />
      {error ? <ThemedText>{error}</ThemedText> : null}
      {photo ? <Image source={{ uri: photo.uri }} style={{ width: 96, height: 128 }} /> : null}
    </View>
  );
}
```

| `CameraPreviewHandle` | Description |
| --- | --- |
| `takePicture(options?)` | Resolves with `CameraPicture` (`uri`, `width`, `height`, `base64?`, `exif?`). |
| `measureLight()` | One light reading (see below). |
| `isReady()` | `true` once the preview is live and `onCameraReady` fired. |

`CameraTakePictureOptions`: `quality` (`0`–`1`, default `1`), `base64` (default `false`),
`exif` (default `false`) and `shutterSound` (default `true`).

Every failure rejects with `CameraCaptureError`; branch on `code`:

| `code` | When |
| --- | --- |
| `not-ready` | Preview not live yet (`onCameraReady` has not fired, permission being checked), `active={false}` or app in background. |
| `unavailable` | No `expo-camera`, no camera, or the preview failed to start (`onMountError`, message included). |
| `permission` | Camera permission not granted: the preview is showing the permission state. |
| `permission-blocked` | Photo adapters only (below): the permission was refused for good; only the settings can grant it. `CameraPreview` reports every refusal as `permission`. |
| `capture-failed` | The native capture failed; the original error is on `cause`. |
| `flash-active` | Only `measureLight`: flash not `'off'` or torch on. |
| `no-exposure-data` | Only `measureLight`: the capture has no exposure EXIF (web). |

Captures are serialized: a second `takePicture` (or a light reading) waits for the first,
because iOS rejects two captures at once.

!!! info "What the platform does with the photo"
    - **Orientation:** the SDK never sets `skipProcessing`, so the platform rotates the
      photo to the device orientation. Exception on Android: with `exif: true`, `expo-camera`
      keeps the sensor pixels unrotated and writes the rotation to the EXIF `Orientation`
      tag (`width`/`height` come in sensor orientation). React Native's `Image` respects
      the tag; if you send the bytes to a server, either leave `exif` off or rotate there.
    - **Resolution:** iOS captures at the largest size the camera supports and crops it to
      the preview's aspect ratio. Android uses CameraX's default picture size for the
      preview's ratio.
    - **File:** `uri` lives in the app cache (`Camera/` folder) and can be purged by the OS.
      Copy it (with `expo-file-system`) to keep it. On web `uri` is a data URI.
    - **Flash:** `'on'` fires on every capture, `'auto'` when the camera decides it is dark.
      `expo-camera`'s `'screen'` mode is not exposed.

### Measure ambient light

`expo-camera` 58 gives JavaScript no access to preview frames (no frame processor, no
luminance or exposure API), so the average luminance of a frame cannot be computed without a
new native module. What it does deliver is the EXIF of a capture. With `onLightLevel`,
`CameraPreview` takes a **silent metering capture** from time to time (quality `0`, EXIF on,
no shutter sound or animation) and estimates the light from what the auto-exposure chose:

- `EV100 = log2(N² / t) − log2(ISO / 100)` from `ExposureTime` (t), `FNumber` (N) and
  `ISOSpeedRatings`, on both platforms;
- fallback: `EV100 = BrightnessValue + 5` (APEX Bv, written by iOS) when the exposure triple
  is incomplete;
- `lux ≈ 2.5 · 2^EV100` (incident-meter constant `C = 250`).

```tsx
import { useState } from 'react';
import { View } from 'react-native';

import { CameraPreview, type CameraLightReading } from 'tempest-react-native-sdk/camera';
import { Alert } from 'tempest-react-native-sdk/ui';

export function LitCapture() {
  const [light, setLight] = useState<CameraLightReading | null>(null);

  return (
    <View style={{ flex: 1 }}>
      <CameraPreview
        style={{ flex: 1 }}
        onLightLevel={setLight}
        lightMeter={{ intervalMs: 3000, lowLightLux: 50 }}
      />
      {light?.isLow ? <Alert variant="warning" title="Too dark: find more light." /> : null}
    </View>
  );
}
```

`CameraLightReading`: `ev` (EV100), `lux` (approximate), `isLow` (`lux < lowLightLux`) and
`source` (`'exposure'` or `'brightness-value'`). `ref.measureLight()` takes one reading on
demand with the same options.

| `lightMeter` | Type | Default | Description |
| --- | --- | --- | --- |
| `intervalMs` | `number` | `3000` | Pause between the end of one reading and the next capture. Minimum `1000`. |
| `lowLightLux` | `number` | `50` (`DEFAULT_LOW_LIGHT_LUX`) | Threshold for `isLow`. |
| `discardCapture` | `(uri: string) => void \| Promise<void>` | — | Deletes each metering file. Errors are ignored. |
| `onError` | `(error: CameraCaptureError) => void` | — | Failed periodic readings. `no-exposure-data` stops the meter. |

The meter never freezes the preview: the first reading comes 750 ms after `onCameraReady`
(time for the auto-exposure to settle), the next capture is only scheduled after the
previous one settles (no overlap), and it stops on `active={false}`, in background, on
unmount and while `flash` is not `'off'` or `enableTorch` is on.

!!! warning "Recalibrate the threshold"
    `50` lux (a dim living room) is a starting point. This scale is not the scale of an
    average pixel luminance: if the product already has a rule (for example the web app's
    brightness threshold), measure the same scenes on both and pick the equivalent
    `lowLightLux` on physical Android and iOS devices.

!!! danger "Cost and trade-offs"
    - **Each reading is a real photo.** On iOS `expo-camera` always processes the full-size
      image (it ignores `skipProcessing`); on older phones that can take a second or more
      and costs battery. Keep `intervalMs` at a few seconds and turn the meter off when the
      screen does not need it (remove `onLightLevel`).
    - **Cache files.** Each reading writes a JPEG to the cache. Delete it with
      `discardCapture`, e.g. `(uri) => new File(uri).delete()` from `expo-file-system`
      (already installed with `expo`); otherwise the OS purges the cache when it wants.
    - **Shutter.** `shutterSound: false` is used, but some countries force the sound (e.g.
      Japan) and it may still play there. The shutter animation is off while
      `onLightLevel` is set, which also applies to `takePicture`.
    - **Flash and torch.** The `flash` prop applies to every capture, so a metering capture
      would fire it; and with the torch lit the camera exposes for the lamp. The meter
      pauses in both cases and `measureLight` rejects with `flash-active`. Measure with the
      flash off and only switch it on when the user takes the photo.
    - **Reflected light.** Auto-exposure assumes an average scene: a white sheet reads
      brighter, a dark table darker. In very dark scenes the camera hits its longest shutter
      / highest ISO and the estimate floors: `isLow` stays right, the exact lux does not.
    - **Web:** the capture has no exposure EXIF; the meter reports `no-exposure-data` once
      and stops.

To check a photo **after** it was taken, call `takePicture({ exif: true })` and pass
`photo.exif` to `estimateSceneLight(exif, { lowLightLux })`, the pure function the meter
uses (also exported).

### Validating photo light

To validate a captured photo on the **same scale as the web SDK** (BT.709 mean luminance,
`0` to `255`), combine `measurePhotoLuminance` (from `/imaging`) with
`isLuminanceAcceptable` and `LowLuminanceError` (from `/capture` or `/vision`):

```tsx
import { isLuminanceAcceptable, LowLuminanceError } from 'tempest-react-native-sdk/capture';
import { measurePhotoLuminance } from 'tempest-react-native-sdk/imaging';
import type { CameraPreviewHandle } from 'tempest-react-native-sdk/camera';

export async function captureValidatedPhoto(camera: CameraPreviewHandle) {
  const photo = await camera.takePicture({ quality: 0.8 });
  const luminance = await measurePhotoLuminance(photo.uri);
  const threshold = 70; // example only; pick the threshold for your product

  if (!isLuminanceAcceptable(luminance, threshold)) {
    throw new LowLuminanceError(luminance, threshold);
  }
  return photo;
}
```

- `70` is **only an example** — the SDK has no default threshold; always pass your own.
- This scale (`0`–`255`, mean pixel luminance) matches the web SDK
  (`computeImageLuminance`), whereas `onLightLevel` estimates **lux** from EXIF and serves
  as a live preview warning before capture.
- `measurePhotoLuminance` downscales the photo to a PNG with a `256` px max edge using
  `expo-image-manipulator` (the downscaled file stays in the app cache until the OS clears
  it), decodes the PNG in pure JS, and calls `computeImageLuminance`.

## `BarcodeScanner`

A ready-made reader on top of `CameraPreview`: a fixed-ratio frame, a torch button, a
status announced to the screen reader and suppression of repeated reads. It returns the
result in the web shape (`BarcodeScanResult`).

```tsx
import { useState } from 'react';

import { BarcodeScanner } from 'tempest-react-native-sdk/camera';
import { type BarcodeScanResult } from 'tempest-react-native-sdk/capture';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function ProductLookup() {
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<BarcodeScanResult | null>(null);

  if (!scanning) {
    return (
      <>
        {result ? <ThemedText>{result.format}: {result.rawValue}</ThemedText> : null}
        <Button label="Scan code" onPress={() => setScanning(true)} />
      </>
    );
  }

  return (
    <BarcodeScanner
      locale="en"
      formats={['ean_13', 'qr_code']}
      onScan={(scan) => {
        setResult(scan);
        setScanning(false);
      }}
      footer="Center the code in the frame."
      unsupported={<ThemedText>No camera: type the code.</ThemedText>}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onScan` | `(result: BarcodeScanResult) => void` | — | Every accepted read. Required. |
| `formats` | `readonly BarcodeFormat[]` | `['qr_code', 'ean_13', 'code_128']` | Symbologies, with the web names. |
| `paused` | `boolean` | `false` | Stops reading without releasing the camera. |
| `repeatDelayMs` | `number` | `2500` | Ignores the same value again for this long. |
| `torch` | `boolean` | `true` | Shows the torch button. |
| `aspectRatio` | `number` | `4 / 3` | Frame shape. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Language of the status and torch. English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `footer` | `ReactNode` | — | Under the frame. |
| `unsupported` | `ReactNode` | — | Replaces the camera when there is none. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

It also takes the remaining `ViewProps`.

!!! tip "Mount it only when the user asks"
    Mounting `BarcodeScanner` asks for the camera. Show it after a tap on "Scan code", as in
    the example, never on a screen that merely contains it.

!!! info "Difference from the web"
    Decoding is done by `expo-camera` (ML Kit on Android, Vision on iOS), so `detector` and
    `intervalMs` do not exist: the native reader pushes reads instead of being polled.
    `onError` does not exist either (no per-frame errors). The torch button shows whenever
    `torch` is `true`, because `expo-camera` cannot tell whether the lens has a lamp.
    `boundingBox` is `{ x, y, width, height }`, not a `DOMRectReadOnly`.

## `useMediaPermission`

Reads the camera or microphone permission **without opening the system prompt**, so the
screen can explain before asking:

```tsx
import { Linking, View } from 'react-native';

import { useMediaPermission } from 'tempest-react-native-sdk/camera';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function CameraGate({ onContinue }: { onContinue: () => void }) {
  const { state } = useMediaPermission('camera');

  if (state === 'granted') {
    return <Button label="Open camera" onPress={onContinue} />;
  }
  if (state === 'denied') {
    return (
      <View>
        <ThemedText>Camera access was blocked.</ThemedText>
        <Button label="Open Settings" onPress={() => void Linking.openSettings()} />
      </View>
    );
  }
  return (
    <View>
      <ThemedText>We only use the camera to read the order QR code.</ThemedText>
      <Button label="Continue" onPress={onContinue} />
    </View>
  );
}
```

| Returns | Type | Description |
| --- | --- | --- |
| `state` | `'unknown' \| 'prompt' \| 'granted' \| 'denied'` | Current state. |
| `supported` | `boolean` | Whether the state could be read. |
| `refresh` | `() => void` | Reads it again. |

`'prompt'` includes Android's first refusal, when the OS still asks again. `'denied'` is
the permanent refusal: only Settings fix it. The state is read again when the app returns
to the foreground (there is no change event on native).

!!! tip "Ready-made permission screen"
    `PermissionPage` from `/screens` already does this whole flow; see
    [Ready-made pages](../tutorial/pages.md).

## Photos: adapters and `useCamera`

Taking a photo and picking from the gallery go through a `CameraAdapter`. `TempestProvider`
uses `createExpoImagePickerAdapter()` by default, and the `useCamera` hook (from
`tempest-react-native-sdk/hooks`) reads the provider's adapter:

```tsx
import { Image, View } from 'react-native';

import { useCamera } from 'tempest-react-native-sdk/hooks';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function ProfilePhoto() {
  const camera = useCamera();

  return (
    <View>
      {camera.lastCapture ? (
        <Image source={{ uri: camera.lastCapture.uri }} style={{ width: 96, height: 96 }} />
      ) : null}
      {camera.error ? <ThemedText>{camera.error}</ThemedText> : null}
      <Button
        label="Take photo"
        disabled={camera.isCapturing}
        onPress={() => void camera.capturePhoto({ facing: 'front', allowsEditing: true, aspect: [1, 1], quality: 0.8 })}
      />
      <Button label="Pick from gallery" variant="secondary" onPress={() => void camera.pickFromLibrary()} />
    </View>
  );
}
```

`CameraCaptureOptions`: `facing` (`'back' | 'front'`), `quality` (`0`–`1`),
`allowsEditing`, `aspect` (`[width, height]`) and `base64`. The result (`CapturedMedia`)
has `uri` and, when the platform reports them, `width`, `height`, `mimeType`, `fileSize`
and `base64`. Cancelling resolves `null`.

The adapter comes from the argument (`useCamera(adapter)`), then from `CameraContext`, and
finally from the default adapter over `expo-image-picker`. The hook returns:

| Field | Description |
| --- | --- |
| `status` | `'undetermined' \| 'granted' \| 'denied' \| 'blocked'` |
| `isAvailable` / `isCapturing` | Camera exists / capture in progress. |
| `error` | Message of the last failure, or `null`. |
| `lastCapture` | The last `CapturedMedia`, or `null`. |
| `capturePhoto(options?)` / `pickFromLibrary(options?)` | Resolve with the media, or `null` if cancelled/failed. |
| `requestPermission()` / `refreshStatus()` / `openSettings()` | Permission flow. |
| `clearCapture()` | Clears `lastCapture` and `error`. |

The methods never reject: the failure goes to `error`. When `status === 'blocked'`, offer
a button that calls `camera.openSettings()`.

!!! tip "`CameraContext`: one adapter for the whole tree"
    `CameraContext` (from `tempest-react-native-sdk/hooks`) injects an adapter without going
    through `TempestProvider` — handy in tests:
    `<CameraContext.Provider value={createMockCameraAdapter()}>`.

### `createExpoImagePickerAdapter`

The real adapter, on top of `expo-image-picker` (loaded on first use). The `CameraAdapter`
methods:

| Method | Description |
| --- | --- |
| `isAvailable()` | Whether the module loads and answers. |
| `getPermissionStatus()` / `requestPermission()` | `'undetermined' \| 'granted' \| 'denied' \| 'blocked'`. |
| `openSettings()` | Opens the app's Settings. |
| `capturePhoto(options?)` | Asks for permission if needed and opens the camera. |
| `pickFromLibrary(options?)` | Asks for the gallery permission if needed and opens the gallery. |

`mapExpoPermissionStatus(response)` maps an Expo permission response to those four states
(`canAskAgain: false` becomes `'blocked'`).

`capturePhoto` and `pickFromLibrary` reject with the same `CameraCaptureError` as the
preview; branch on `code`, not on the message (English, for logs):

| `code` | When |
| --- | --- |
| `unavailable` | `expo-image-picker` does not load (or, in the mock, `available: false`). |
| `permission` | Camera (or, for `pickFromLibrary`, library) permission denied but can still be asked for. |
| `permission-blocked` | Permission refused for good: offer `openSettings()`. |

```tsx
import { CameraCaptureError, createExpoImagePickerAdapter } from 'tempest-react-native-sdk/camera';

const adapter = createExpoImagePickerAdapter();

export async function takeAvatar(): Promise<string | null> {
  try {
    const media = await adapter.capturePhoto({ allowsEditing: true, aspect: [1, 1] });
    return media?.uri ?? null;
  } catch (error) {
    if (error instanceof CameraCaptureError && error.code === 'permission-blocked') {
      await adapter.openSettings();
      return null;
    }
    throw error;
  }
}
```

`useCamera` catches the error and puts the message in `camera.error`; there, decide what to
show from `camera.status` (`'blocked'` → offer `openSettings`).

### `createMockCameraAdapter`: tests and simulator

A deterministic adapter with no native module. Swap the adapter in `TempestProvider`:

```tsx
import type { ReactNode } from 'react';

import { TempestProvider } from 'tempest-react-native-sdk';
import { createExpoImagePickerAdapter, createMockCameraAdapter } from 'tempest-react-native-sdk/camera';

const camera = process.env.EXPO_PUBLIC_FAKE_CAMERA === '1'
  ? createMockCameraAdapter({ initialStatus: 'granted' })
  : createExpoImagePickerAdapter();

export function AppProvidersWithCamera({ children }: { children: ReactNode }) {
  return <TempestProvider camera={camera}>{children}</TempestProvider>;
}
```

In tests, `renderWithTempestProviders` from `/testing` already uses a mock; pass your own
in `providers.camera` to simulate another scenario:

```tsx
import { fireEvent, screen } from '@testing-library/react-native';

import { createMockCameraAdapter } from 'tempest-react-native-sdk/camera';
import { renderWithTempestProviders } from 'tempest-react-native-sdk/testing';

import { ProfilePhoto } from '../ProfilePhoto';

test('shows an error when the permission is blocked', async () => {
  const camera = createMockCameraAdapter({ initialStatus: 'blocked' });
  await renderWithTempestProviders(<ProfilePhoto />, { providers: { camera } });

  fireEvent.press(screen.getByText('Take photo'));

  expect(await screen.findByText(/blocked/)).toBeTruthy();
});
```

`MockCameraAdapterConfig`:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `available` | `boolean` | `true` | `false` makes `capturePhoto` throw and `requestPermission` return `'denied'`. |
| `initialStatus` | `CameraPermissionStatus` | `'undetermined'` | Initial permission state. |
| `mockMedia` | `CapturedMedia` | 1080 × 1440 JPEG at `mock://...` | What a capture returns. |
| `cancelNext` | `boolean` | `false` | The next capture (or gallery pick) resolves `null`, like a cancel. |

!!! note "The mock simplifies permissions"
    `capturePhoto` with `'undetermined'` grants on its own, and `pickFromLibrary` ignores
    availability and permission. To test a refused gallery, write your own adapter
    implementing `CameraAdapter`.

More on tests: [Testing with Jest](../advanced/testing.md).

## `/capture`: barcode helpers

Pure functions, no native module, for when you read codes yourself (with `expo-camera`'s
`CameraView`, for instance):

```tsx
import { normalizeBarcode, toExpoBarcodeTypes } from 'tempest-react-native-sdk/capture';

export const types = toExpoBarcodeTypes(['qr_code', 'ean_13']);

export const result = normalizeBarcode({
  type: 'org.iso.QRCode',
  data: '00020126580014br.gov.bcb.pix...',
  bounds: { origin: { x: 0, y: 0 }, size: { width: 0, height: 0 } },
});
```

| Symbol | Description |
| --- | --- |
| `BarcodeFormat` | Web names: `'qr_code'`, `'ean_13'`, `'code_128'`, `'pdf417'`... and `'unknown'`. |
| `ALL_BARCODE_FORMATS` | Every format. |
| `DEFAULT_BARCODE_FORMATS` | `['qr_code', 'ean_13', 'code_128']`: Pix, retail and shipping labels. |
| `toExpoBarcodeTypes(formats?)` | Converts to `expo-camera` `barcodeTypes` (`'qr'`, `'ean13'`...), without duplicates; `'unknown'` is dropped. |
| `normalizeBarcode(raw, known?)` | Turns a raw read (from `expo-camera` or in the web shape) into a `BarcodeScanResult`. |

`normalizeBarcode` understands the Android (`"qr"`) and iOS (`"org.iso.QRCode"`) `type`,
turns an empty `bounds` into `boundingBox: null` and an unknown format (or one outside
`known`) into `'unknown'`. In the example above the result is
`{ rawValue: '0002...', format: 'qr_code', boundingBox: null, cornerPoints: [] }`.

`BarcodeScanResult`: `rawValue`, `format`, `boundingBox` (`BarcodeBox | null`) and
`cornerPoints` (`BarcodePoint[]`). `DetectedBarcodeLike` is the accepted input type.

!!! tip "A Pix code from the camera"
    A Pix QR arrives in `rawValue`; pass it to `parsePixPayload` from `/br` to extract the
    key, amount and payee.

## Camera and photos soft ask

- `<CameraPreview permissionPrompt />` (with a `ModalsProvider`): the gate's button opens
  the SDK's styled modal instead of the system dialog directly; "Not now" keeps the gate.
- `createExpoImagePickerAdapter(undefined, { prompt: ask })`, with the `ask` of
  `usePermissionPrompt`: `requestPermission` and the request a capture or library pick
  makes go through the modal (`camera` and `mediaLibrary`).

Without the option, nothing changes. Details in [Asking permission with context](../tutorial/permission-prompt.md).

## Recap

- `expo-camera` for `CameraPreview`, `BarcodeScanner` and `useMediaPermission`;
  `expo-image-picker` (already required) for photos.
- `CameraPreview` handles the permission and pauses in the background; `active={false}`
  releases the camera.
- `ref.takePicture()` takes the photo from the preview with `flash`; failures are
  `CameraCaptureError` with a `code`.
- `onLightLevel` estimates the light from the EXIF of silent metering captures;
  recalibrate `lowLightLux` against the product's rule.
- `BarcodeScanner` returns the web-shaped result and suppresses repeats.
- `useMediaPermission` reads without asking; `'denied'` needs the Settings path.
- Photos through `useCamera` + an adapter; the adapters reject with `CameraCaptureError`
  (`unavailable`, `permission`, `permission-blocked`); `createMockCameraAdapter` in tests
  and the simulator.
- `/capture` normalises reads with no native module.
