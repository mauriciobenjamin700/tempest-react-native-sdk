# Asking permission with context

The system permission dialog is iOS and Android UI: no app can change its colors, its
button text or put an illustration in it. And it arrives without context: the user sees
"Allow the app to access the camera?" before understanding why.

The pattern big apps follow is the **soft ask**: an in-app modal explains the reason, with
the brand and an icon, and only after "Allow" does the system dialog show up. The SDK
ships it ready in `PermissionPrompt` and `usePermissionPrompt`, from
`tempest-react-native-sdk/screens`. 🙋

## When to use the soft ask

- **On iOS the system asks only once.** After a "Don't Allow",
  `request*PermissionsAsync` resolves `denied` without showing anything, and the only way
  back is the Settings app. The soft ask protects that single chance: if the user answers
  "Not now" in the app's modal, the SDK does **not** call the system, and you can ask
  again later, at a better moment.
- **On Android** the second refusal becomes permanent (`canAskAgain: false`). The same
  care applies.
- **Ask when the feature is used**, not at app launch: when tapping "Scan", turning on
  alerts, starting a recording. The soft-ask copy becomes obvious and acceptance goes up.

!!! tip "When not to use it"
    If the whole screen exists only because of the permission (a full-screen QR reader),
    [`PermissionPage`](pages.md) is more direct: it replaces the screen with the request
    until the permission is granted.

## The flow

Every time the prompt opens, it reads the status before showing anything:

| Status read | What happens |
| --- | --- |
| `granted` | Resolves `granted` right away, **without showing** the modal. |
| `undetermined`, or `denied` with `canAskAgain: true` | Shows the soft ask. "Allow" calls the system dialog and resolves its answer; "Not now" (or the backdrop, the back button, `Escape`) closes it **without calling the system**. |
| `denied` with `canAskAgain: false` | Shows the blocked variant, with "Open settings" (`Linking.openSettings()`). When the app returns to the foreground (`AppState` → `active`), the status is read again and, if the user turned the permission on, it resolves `granted`. |

The default texts are the same as `PermissionPage`'s (`tempest.permission.*`), in pt-BR
and en, and follow the `I18nProvider` language.

## Supported permissions

| `permission` | Peer loaded on demand |
| --- | --- |
| `camera` | `expo-camera` |
| `microphone` | `expo-audio` |
| `location` | `expo-location` (foreground) |
| `notifications` | `expo-notifications` |
| `mediaLibrary` | `expo-image-picker` (photo library) |

Contacts, calendar and App Tracking Transparency (iOS) have no driver yet: the
`expo-contacts`, `expo-calendar` and `expo-tracking-transparency` peers are not part of
the SDK. For them, pass your own `driver` (see the "Custom driver" section below).

## Imperative: `usePermissionPrompt`

For a flow that starts with a button press, use the hook. It needs a `ModalsProvider`
(from `/ui`) above it, which is how the modal is shown.

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';
import { ModalsProvider } from 'tempest-react-native-sdk/ui';

export default function RootLayout() {
  return (
    <ModalsProvider>
      <Stack />
    </ModalsProvider>
  );
}
```

```tsx title="src/app/index.tsx"
import { router } from 'expo-router';
import { usePermissionPrompt } from 'tempest-react-native-sdk/screens';
import { Button } from 'tempest-react-native-sdk/ui';

export default function Home() {
  const { ask } = usePermissionPrompt();

  const openScanner = async () => {
    const status = await ask('camera', {
      title: 'Scan the order QR code',
      rationale: 'We only use the camera to read the code. No photo is saved.',
    });
    if (status === 'granted') router.push('/scanner');
  };

  return <Button label="Scan" onPress={() => void openScanner()} />;
}
```

`ask(kind, options?)` resolves `'granted' | 'denied' | 'undetermined'`:

- already granted → `granted` with no modal;
- "Not now" → the current status (`undetermined` or `denied`), without calling the system;
- "Allow" → the system's answer.

Two concurrent calls for the same `kind` share one modal and one promise. `ask` rejects
when the status cannot be read (for example `PermissionModuleUnavailableError`, when the
peer is not installed).

### Options

| Option | Default | What it does |
| --- | --- | --- |
| `presentation` | `'sheet'` | `'sheet'` slides up from the bottom edge (`Drawer`); `'dialog'` is a centered `Modal`. |
| `icon` | the permission's icon | Illustration above the title, in a circle with the theme's accent tint. |
| `title` / `rationale` | catalog `tempest.permission.<kind>.*` | Title and rationale. |
| `labels` | catalog | `{ allow, notNow, settings }`: "Permitir", "Agora não", "Abrir ajustes" in pt-BR. |
| `locale` | the `I18nProvider` language | Language of the default texts. |
| `cooldownDays` | off | After "Not now", `ask` resolves without showing the modal for N days. |
| `storage` | AsyncStorage | Where the `cooldownDays` dismissal is kept. |
| `driver` | the permission's Expo module | Custom read and request (see below). |

### Don't nag: `cooldownDays`

```tsx
const status = await ask('notifications', { cooldownDays: 7 });
```

After a "Not now", the next calls for 7 days resolve the current status without opening
the modal. The date lives in AsyncStorage (key `PERMISSION_PROMPT_DISMISSED_KEY` +
`/notifications`); without AsyncStorage it stays in memory and a development warning
shows. Pass `storage` to keep it elsewhere.

## Declarative: `PermissionPrompt`

When the state already lives in a component, use the controlled component:

```tsx
import { useState } from 'react';
import { PermissionPrompt } from 'tempest-react-native-sdk/screens';
import { Button } from 'tempest-react-native-sdk/ui';

export function LocationOptIn({ onReady }: { onReady: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="Use my location" onPress={() => setOpen(true)} />
      <PermissionPrompt
        permission="location"
        presentation="dialog"
        open={open}
        onClose={() => setOpen(false)}
        onResult={(status, outcome) => {
          if (status === 'granted') onReady();
          console.log('prompt ended:', outcome);
        }}
      />
    </>
  );
}
```

`onResult(status, outcome)` runs once per opening; `outcome` says how it ended:
`'already'` (already granted), `'system'` (the system dialog answered), `'dismissed'`
("Not now") or `'settings'` (turned on in settings and came back). Then `onClose` runs,
where you set `open` back to `false`. A read failure arrives in `onError`.

## Built-in integrations

The SDK entry points that ask for a permission accept the soft ask as an option. **Without
the option, behavior is unchanged**: the system dialog directly.

| Where | Option | "Not now" becomes |
| --- | --- | --- |
| `usePushSubscription().subscribe` (`/push`) | `subscribe({ prompt: true })` | `error` = `PushPermissionDeniedError`, `permission` = `'default'` |
| `ExpoPushClient.requestPermission` / `subscribe` | `{ prompt: ask }` | `'default'` / `PushPermissionDeniedError` |
| `useGeolocation` (`/geo`) | `{ prompt: true }` | `error.code === POSITION_PERMISSION_DENIED` |
| `usePositionTracker` / `createPositionTracker` | `{ prompt: true }` / `{ prompt: ask }` | `lastError.code === POSITION_PERMISSION_DENIED` |
| `AudioRecorder` (`/media`) | `permissionPrompt` | back to the initial state (Record enabled) |
| `CameraPreview` (`/camera`) | `permissionPrompt` | the gate keeps asking for the permission |
| `createExpoImagePickerAdapter` | `createExpoImagePickerAdapter(undefined, { prompt: ask })` | `requestPermission` resolves the current status; a capture throws `permission` |

In hooks and components, `true` uses the default texts and an object takes the same
options as `ask` (`{ title, rationale, presentation, ... }`); they take `ask` from the
nearest `ModalsProvider`. In the imperative APIs (class and factories), pass the `ask` of
`usePermissionPrompt`, alone or with options (`{ ask, title: 'Alerts' }`).

```tsx
const push = usePushSubscription({ onSubscribe: saveToken });
<Button label="Turn on alerts" onPress={() => void push.subscribe({ prompt: { title: 'Order alerts' } })} />

const position = useGeolocation({ prompt: true });

<AudioRecorder permissionPrompt onRecorded={upload} />
<CameraPreview permissionPrompt={{ presentation: 'dialog' }} enableBarcodeScanner onBarcodeScanned={read} />
```

!!! note "Push on Android"
    `ExpoPushClient` creates the notification channel **before** the system dialog, also
    with the soft ask on: on Android 13+ the dialog does not show without a channel.

!!! note "Provisional push on iOS"
    iOS provisional notification authorization (quiet delivery to Notification Center, no
    dialog) counts as granted, as in `ExpoPushClient`: the soft ask does not show.

## Custom driver

`driver` replaces the system read and request. Use it to run a step before the dialog, for
a kind the SDK does not cover, or to test and demo the modal without a native module (in
the browser, for example):

```tsx
import type { PermissionDriver } from 'tempest-react-native-sdk/screens';

const demoDriver: PermissionDriver = {
  get: async () => ({ status: 'undetermined', canAskAgain: true }),
  request: async () => ({ status: 'granted', granted: true }),
};

await ask('camera', { driver: demoDriver });
```

## The system texts in `app.json`

The soft ask does not replace the sentence the **system itself** shows in its dialog. On
iOS it is mandatory (`NSCameraUsageDescription` and friends in `Info.plist`) and comes
from each module's config plugin in `app.json`:

```json title="app.json"
{
  "expo": {
    "plugins": [
      ["expo-camera", {
        "cameraPermission": "We use the camera to read the order QR code.",
        "microphonePermission": "We use the microphone to record videos with sound."
      }],
      ["expo-location", {
        "locationWhenInUsePermission": "We use your location to show nearby stores."
      }],
      ["expo-audio", {
        "microphonePermission": "We use the microphone to record voice notes."
      }],
      ["expo-image-picker", {
        "photosPermission": "We use your photos so you can pick a profile picture."
      }]
    ]
  }
}
```

| Plugin | Option | `Info.plist` key |
| --- | --- | --- |
| `expo-camera` | `cameraPermission` | `NSCameraUsageDescription` |
| `expo-camera` / `expo-audio` | `microphonePermission` | `NSMicrophoneUsageDescription` |
| `expo-location` | `locationWhenInUsePermission` | `NSLocationWhenInUseUsageDescription` |
| `expo-image-picker` | `photosPermission` | `NSPhotoLibraryUsageDescription` |

Notifications need no usage text on iOS. Changed `app.json`? Make a new development build:
config plugins only apply to the binary.

## Recap

- The system dialog cannot change; the **soft ask** explains first and protects iOS's
  single question.
- `usePermissionPrompt().ask(kind)` (with a `ModalsProvider`) or a controlled
  `<PermissionPrompt>`.
- "Not now" never calls the system; already granted resolves with no modal; blocked leads
  to settings and re-reads on return.
- `cooldownDays` avoids nagging; `driver` covers extra steps and demos.
- Push, geolocation, `AudioRecorder`, `CameraPreview` and the camera adapter gained the
  `prompt`/`permissionPrompt` option; without it, nothing changes.
- The native dialog text still comes from the config plugin in `app.json`.
