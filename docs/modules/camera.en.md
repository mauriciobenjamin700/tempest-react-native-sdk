# Camera and barcode reading

This page covers two subpaths:

- `tempest-react-native-sdk/camera`: live preview (`CameraPreview`), a ready-made barcode
  reader (`BarcodeScanner`), permission reading (`useMediaPermission`) and the photo
  capture *adapters* (the real one and a mock for tests). 📷
- `tempest-react-native-sdk/capture`: pure barcode helpers (format names, normalising
  reads).

```tsx
import { BarcodeScanner, CameraPreview, useMediaPermission } from 'tempest-react-native-sdk/camera';
import { normalizeBarcode, type BarcodeScanResult } from 'tempest-react-native-sdk/capture';
```

To take a photo or pick one from the gallery, the hook is `useCamera` from
`tempest-react-native-sdk/hooks`, which uses the adapter described here.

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
| `fallback` | `ReactNode` | — | Replaces the "camera unavailable" state (e.g. a manual-entry field). |
| `unavailableTitle` | `string` | `"Câmera indisponível"` | Title of the unavailable state. |
| `unavailableDescription` | `string` | PT-BR text | Description of the unavailable state. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

`CameraBarcodeResult` is `expo-camera`'s raw shape: `{ type, data, bounds?,
cornerPoints? }`. For the web shape, pass it through `normalizeBarcode` or use
`BarcodeScanner`.

!!! warning "Texts fixed in PT-BR"
    The permission states ("Permitir câmera", "Abrir Configurações", "Câmera pausada")
    have no prop nor `locale`; only the unavailable state can be changed. For another
    language, handle the permission first with `useMediaPermission` and show
    `CameraPreview` only once it is granted.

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
| `locale` | `'pt-BR' \| 'en'` | `'pt-BR'` | Language of the status and torch. |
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

!!! warning "Errors are plain `Error`s with a message"
    A denied or blocked permission and a missing module throw a plain `Error` (English
    messages, e.g. `"Camera permission is blocked. Open settings to enable access."`), with
    no class of their own. `useCamera` catches them and puts the message in
    `camera.error`; decide what to show from `camera.status` (`'blocked'` → offer
    `openSettings`), not from the text.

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

## Recap

- `expo-camera` for `CameraPreview`, `BarcodeScanner` and `useMediaPermission`;
  `expo-image-picker` (already required) for photos.
- `CameraPreview` handles the permission and pauses in the background; `active={false}`
  releases the camera.
- `BarcodeScanner` returns the web-shaped result and suppresses repeats.
- `useMediaPermission` reads without asking; `'denied'` needs the Settings path.
- Photos through `useCamera` + an adapter; `createMockCameraAdapter` in tests and the
  simulator.
- `/capture` normalises reads with no native module.
