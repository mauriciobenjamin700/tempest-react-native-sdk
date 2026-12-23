# Media components

The `tempest-react-native-sdk/media` subpath ships ready-made media components: playing
audio and video, recording voice, picking files, cropping an image and sharing a link. 🎬

```tsx
import { AudioPlayer, FileUpload, VideoPlayer } from 'tempest-react-native-sdk/media';
```

| Component | What for | Peer |
| --- | --- | --- |
| `AudioPlayer` | Play one clip with a seek bar. | `expo-audio` |
| `AudioRecorder` | Record a voice note with a level meter and review. | `expo-audio` |
| `VideoPlayer` | Play video with play, seek, mute, speed and full screen. | `expo-video` |
| `FileUpload` + `createUploadFormData` | Pick files and build the upload `FormData`. | `expo-document-picker` |
| `ImageCropper` | Crop an image to a fixed aspect ratio. | `expo-image-manipulator` |
| `ShareButton` / `ShareActions` | Share buttons (system sheet, WhatsApp, copy). | `expo-clipboard` (already required) |

The functions and hooks underneath (a one-off sound, recording without UI, sharing without
a button) live in [`/audio`](audio.md) and [`/share`](share.md).

## Install the peers

Install **only those of the components you use**:

```bash
npx expo install expo-audio expo-video expo-document-picker expo-image-manipulator
```

Each component loads its native module **on first render**, not on import: a screen that
never plays video does not need `expo-video`. Without the peer installed, the component
throws when it renders.

For `AudioRecorder` to record, declare the microphone permission in `app.json`:

```json title="app.json"
{
  "expo": {
    "plugins": [
      [
        "expo-audio",
        {
          "microphonePermission": "Allow $(PRODUCT_NAME) to use your microphone to record audio."
        }
      ],
      "expo-video"
    ]
  }
}
```

!!! note "Expo Go or development build"
    Every peer is an Expo SDK module and runs in an Expo Go that ships it. Permission texts
    and `app.json` config plugins only land in a *development build* or a store build
    (`npx expo run:android|ios` or `npx eas-cli@latest build --profile development`).

!!! info "Label language"
    `AudioPlayer`, `AudioRecorder`, `VideoPlayer`, `ShareButton` and `ShareActions` follow
    the `I18nProvider` (see [i18n](i18n.md)) and take `locale` (any tag; English for
    `en`/`en-*`, pt-BR otherwise) and `labels`, which win over the catalog. `FileUpload`
    and `ImageCropper` have PT-BR default texts and text props (`title`, `label`) to
    change them.

## `AudioPlayer`

```tsx
import { AudioPlayer } from 'tempest-react-native-sdk/media';

export function EpisodePlayer() {
  return (
    <AudioPlayer
      src="https://cdn.example.com/podcast/ep-12.mp3"
      locale="en"
      onEnded={() => console.log('episode over')}
      onError={(error) => console.warn(error)}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `string \| number \| null` | — | URL, `file://` URI (a recording) or `require()`. `null` disables. |
| `durationMs` | `number` | — | Known length; wins over the player's own. |
| `autoPlay` | `boolean` | `false` | Plays as soon as it loads. |
| `loop` | `boolean` | `false` | Loops. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Label language. English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `labels` | `Partial<AudioPlayerLabels>` | — | Labels that win over the catalog (`tempest.audioPlayer.*`): `play`, `pause`, `seek`. |
| `actions` | `ReactNode` | — | After the times (download, delete). Text is wrapped in `Text`. |
| `onEnded` | `() => void` | — | End (not while looping). |
| `onError` | `(error: unknown) => void` | — | `play` or `seek` threw. |
| `disabled` | `boolean` | `false` | Blocks the transport. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

It also takes the remaining `ViewProps`.

!!! info "Difference from the web"
    `src` does not take a `Blob` (on the web a `blob:` string still works). There is no
    `sinkId`: `expo-audio` cannot pick the output. `onError` only fires when
    `play`/`seek` throws, because `expo-audio` has no decode-error event.

## `AudioRecorder`

One button to record, a level meter, a clock and a review before the recording is handed
over. The microphone permission is asked on the first press of **Record**.

```tsx
import { useState } from 'react';
import { View } from 'react-native';

import { type AudioRecording } from 'tempest-react-native-sdk/audio';
import { AudioRecorder } from 'tempest-react-native-sdk/media';
import { Button } from 'tempest-react-native-sdk/ui';

export function VoiceMessageComposer({ onSend }: { onSend: (recording: AudioRecording) => void }) {
  const [recording, setRecording] = useState<AudioRecording | null>(null);

  return (
    <View>
      <AudioRecorder
        locale="en"
        maxDurationMs={120_000}
        onRecorded={setRecording}
        onError={(error) => console.warn(error)}
        footer="Two minutes at most."
      />
      <Button
        label="Send audio"
        disabled={recording === null}
        onPress={() => recording && onSend(recording)}
      />
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onRecorded` | `(recording: AudioRecording) => void` | — | Recording ready (`{ uri, mimeType, durationMs }`), on stop or at `maxDurationMs`. |
| `maxDurationMs` | `number` | — | Stops on its own after this long. |
| `audioBitsPerSecond` | `number` | — | Target bitrate. |
| `review` | `boolean` | `true` | Shows an `AudioPlayer` to listen before sending. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Label language. English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `labels` | `Partial<AudioRecorderLabels>` | — | Labels that win over the catalog (`tempest.audioRecorder.*`): `record`, `stop`, `pause`, `resume`, `retake`, `level`, `asking`, `denied`, `idleHint`, `recording`, `paused`. |
| `footer` | `ReactNode` | — | Under the controls. |
| `onError` | `(error: unknown) => void` | — | Prepare, record or stop failed. |
| `disabled` | `boolean` | `false` | Blocks the record button. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

!!! info "Difference from the web"
    The recording is a file (`uri`), not a `Blob`. `deviceId`, `format` and `wavOptions` do
    not exist: there is no WAV encoder, the output is always AAC/M4A (WebM on the web). The
    `mimeType` is inferred from the recorded file's extension.

!!! tip "Recording without this layout"
    For your own UI, use `useMicrophone` + `useAudioRecorder` from [`/audio`](audio.md).

## `VideoPlayer`

```tsx
import { useState } from 'react';

import { VideoPlayer } from 'tempest-react-native-sdk/media';

export function LessonVideo() {
  const [rate, setRate] = useState(1);
  return (
    <VideoPlayer
      src="https://cdn.example.com/lessons/intro.mp4"
      poster="https://cdn.example.com/lessons/intro.jpg"
      rate={rate}
      onRateChange={setRate}
      rates={[1, 1.5, 2]}
      onEnded={() => console.log('lesson done')}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `string \| number \| null` | — | URL, local URI or `require()`. `null` disables. |
| `durationMs` | `number` | — | Known length. |
| `poster` | `string` | — | Image shown until playback starts. |
| `aspectRatio` | `number` | `16 / 9` | Frame shape. |
| `rate` | `number` | — | Playback rate; controlled with `onRateChange`. |
| `rates` | `readonly number[]` | `DEFAULT_PLAYBACK_RATES` | Speeds the button cycles through (`[0.5, 0.75, 1, 1.25, 1.5, 2]`). `[]` hides it. |
| `onRateChange` | `(rate: number) => void` | — | The rate the viewer picked. |
| `shiftPitch` | `boolean` | `false` | Lets the pitch rise with the rate. |
| `fullscreen` | `boolean` | `true` | Offers the full-screen button (the native player of `VideoView`). |
| `autoPlay` / `loop` | `boolean` | `false` | Play on load / loop. |
| `muted` | `boolean` | `false` | Starts muted. **Initial value only**. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Label language. English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `labels` | `Partial<VideoPlayerLabels>` | — | Labels that win over the catalog (`tempest.videoPlayer.*`): `play`, `pause`, `seek`, `mute`, `unmute`, `rate`, `enterFullscreen`. |
| `actions` | `ReactNode` | — | At the end of the control row. |
| `onEnded` / `onError` | — | — | End and errors reported by the player. |
| `disabled` | `boolean` | `false` | Blocks the transport. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

!!! info "Difference from the web"
    `tracks` (external WebVTT subtitles) does not exist: `expo-video` only exposes
    subtitles embedded in the stream (HLS). There is no volume slider, only mute, because
    phones use hardware keys. The speed button cycles through `rates` on each press
    instead of opening a `<select>`.

## `FileUpload` and `createUploadFormData`

The component opens the system document picker and lists the chosen files, each
removable. It is controlled (`value` + `onChange`). `createUploadFormData` builds the
`FormData` in the shape the platform understands:

```tsx
import { useState } from 'react';
import { View } from 'react-native';

import { createUploadFormData, FileUpload, type FileUploadFile } from 'tempest-react-native-sdk/media';
import { Button, useToast } from 'tempest-react-native-sdk/ui';

export function AttachmentsForm() {
  const toast = useToast();
  const [files, setFiles] = useState<FileUploadFile[]>([]);

  async function send() {
    const body = createUploadFormData(files, 'files', { ticketId: '42' });
    const response = await fetch('https://api.example.com/uploads', { method: 'POST', body });
    if (response.ok) setFiles([]);
  }

  return (
    <View>
      <FileUpload
        label="Attachments"
        title="Tap to pick files"
        value={files}
        onChange={setFiles}
        accept="image/*,application/pdf"
        multiple
        maxSize={5 * 1024 * 1024}
        subtitle="PDF or image, up to 5 MB"
        onReject={(rejected) =>
          toast.error(
            rejected
              .map(({ file, reason }) => `${file.name}: ${reason === 'size' ? 'too large' : 'type not accepted'}`)
              .join('\n'),
          )
        }
        onError={(error) => console.warn(error)}
      />
      <Button label="Send" disabled={files.length === 0} onPress={() => void send()} />
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `FileUploadFile[]` | — | Selected files (controlled). |
| `onChange` | `(files: FileUploadFile[]) => void` | — | New list when a file is added or removed. |
| `label` | `string` | — | Label above the zone. |
| `accept` | `string` | — | HTML-style list: `"image/*,application/pdf,.csv"`. |
| `multiple` | `boolean` | `false` | Several files (added to the list). Without it, a pick replaces. |
| `maxSize` | `number` | — | Max size in bytes. |
| `onReject` | `(rejected: FileUploadRejection[]) => void` | — | Refused by `accept` (`'type'`) or `maxSize` (`'size'`). |
| `onError` | `(error: unknown) => void` | — | The picker rejected. Native addition. |
| `disabled` | `boolean` | `false` | Blocks. |
| `title` | `string` | `tempest.upload.title` (`"Toque para selecionar arquivos"`) | Zone title. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the title and the remove buttons (`tempest.upload.remove`). Native addition. See [i18n](i18n.md#how-sdk-components-pick-their-language). |
| `subtitle` | `string` | — | Helper line. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

`FileUploadFile` is `{ uri, name, size?, mimeType?, file? }` (`file` is the browser
`File`, web only).

`createUploadFormData(files, fieldName = 'file', fields = {})` appends the text fields and
then each file: on Android/iOS as `{ uri, name, type }`, on the web as the real `File`.

Each item is an `UploadFileInput` (`{ uri, name?, mimeType?, file? }`), so besides
`FileUpload` files it takes a recording (`AudioRecording`), a photo (`CameraPicture`) or
an `expo-image-picker` asset as is:

```tsx
import type { AudioRecording } from 'tempest-react-native-sdk/audio';
import type { CameraPicture } from 'tempest-react-native-sdk/camera';
import { createUploadFormData } from 'tempest-react-native-sdk/media';

export async function sendEvidence(recording: AudioRecording, photo: CameraPicture) {
  const body = createUploadFormData([recording, photo], 'files', { ticketId: '42' });
  await fetch('https://api.example.com/uploads', { method: 'POST', body });
}
```

Without `name`, the name is the last segment of the `uri` (`rec-123.m4a`, `ABC.jpg`),
with the type's extension when the `uri` has none (`content://…/42` + `image/png` →
`42.png`); `blob:` and `data:` become `upload-<n>.<ext>`. Without `mimeType`, the type
comes from the extension (`.jpg` → `image/jpeg`, `.m4a` → `audio/mp4`, …) and, with no
known extension, `application/octet-stream`.

!!! warning "`accept` is checked after picking"
    The native picker only understands MIME types, and the "browse" option of Android/iOS
    lets any file through. That is why every file is checked against `accept` again. An
    extension token (`.pdf`) opens the picker to **every** type. And when the platform does
    not report `size`, `maxSize` is not applied to that file: validate the size on the
    server too.

!!! info "Difference from the web"
    There is no drag and drop: the zone opens the picker on press. `capture` does not
    exist; for the camera use `useCamera` (see [Camera](camera.md)).

## `ImageCropper`

The frame stays put and the image pans and zooms behind it, always covering the frame.
`crop()` (through the `ref`) writes a file from the original pixels:

```tsx
import { useRef } from 'react';
import { View } from 'react-native';

import { ImageCropper, type ImageCropperHandle } from 'tempest-react-native-sdk/media';
import { Button } from 'tempest-react-native-sdk/ui';

export function AvatarCropper({ photoUri, onDone }: { photoUri: string; onDone: (uri: string) => void }) {
  const cropper = useRef<ImageCropperHandle>(null);

  async function save() {
    const result = await cropper.current?.crop();
    if (result) onDone(result.uri);
  }

  return (
    <View>
      <ImageCropper
        ref={cropper}
        src={photoUri}
        shape="circle"
        maxSize={512}
        outputType="image/jpeg"
        outputQuality={0.85}
        label="Crop area"
      />
      <Button label="Save photo" onPress={() => void save()} />
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `string` | — | Local or remote image URI. |
| `aspect` | `number` | `1` | Crop aspect ratio `width / height`. |
| `maxZoom` | `number` | `4` | Maximum zoom over the scale that covers the frame. |
| `maxSize` | `number` | — | Cap on the longest exported edge, in px. |
| `outputType` | `string` | `"image/png"` | `image/png`, `image/jpeg` or `image/webp`. |
| `outputQuality` | `number` | `0.92` | Quality of lossy types, `0`–`1`. |
| `shape` | `'rect' \| 'circle'` | `'rect'` | Mask shape (the file is always rectangular). |
| `onCropChange` | `(state: { zoom, offset }) => void` | — | On every change. |
| `label` | `string` | `tempest.imageCropper.label` (`"Área de recorte"`) | Accessible name of the area. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the labels (`tempest.imageCropper.*`: zoom −/+, center). Native addition. See [i18n](i18n.md#how-sdk-components-pick-their-language). |
| `ref` | `Ref<ImageCropperHandle>` | — | `crop()` and `reset()`. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

`crop()` resolves `{ uri, width, height }`, or `null` when the image has not loaded yet or
the export failed. `reset()` recentres at 100%.

!!! note "Gestures and accessibility"
    The drag is a `react-native-gesture-handler` gesture, so the app must be inside a
    `GestureHandlerRootView`; `TempestProvider` already does that. Zoom is by the − / +
    buttons and the screen reader's increment/decrement actions (there is no pinch).

## `ShareButton` and `ShareActions`

`ShareButton` is a single button that picks its path by platform capability: the system
sheet (Android, iOS, browsers with `navigator.share`) or a `wa.me` link. `ShareActions`
shows several buttons: WhatsApp, the system sheet and copy link.

```tsx
import { ShareActions, ShareButton } from 'tempest-react-native-sdk/media';

export function RideShare() {
  return (
    <>
      <ShareButton
        iconOnly
        title="Ride Picos → Teresina"
        text="Friday, 07:05"
        url="https://app.example.com/rides/42"
        labels={{ native: 'Share', whatsapp: 'Share on WhatsApp' }}
        onShare={(outcome) => console.log(outcome)}
      />
      <ShareActions
        title="Ride"
        text="Friday, 07:05"
        url="https://app.example.com/rides/42"
        actions={['whatsapp', 'copy']}
        labels={{ whatsapp: 'WhatsApp', copy: 'Copy invite', copied: 'Copied' }}
        onCopy={(copied) => console.log('copied?', copied)}
      />
    </>
  );
}
```

`ShareButton`:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `url` | `string` | — | The shared link. |
| `title` | `string` | — | Sheet title (Android) / subject (iOS). |
| `text` | `string` | — | Message; `url` is appended unless the text contains it. |
| `labels` | `Partial<{ native, whatsapp }>` | "Compartilhar" / "Compartilhar no WhatsApp" (`tempest.share.*`) | Texts. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Language of the default texts. English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `variant` | `ButtonVariant` | `'secondary'` | `Button` variant (all eight, `primary` to `link`). |
| `size` | `ButtonSize` | `'md'` | `Button` size (`xs` to `xl`). |
| `iconOnly` | `boolean` | `false` | Icon only, in the `Button` `iconOnly` square (touch target of at least 44×44); the label becomes the accessible name. |
| `fullWidth` | `boolean` | `false` | Takes the full width. |
| `onShare` | `(outcome: ShareOutcome) => void` | — | Sheet outcome (never on the `wa.me` path). |
| `style` | `StyleProp<ViewStyle>` | — | Style. |

`ShareActions`:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `url` | `string` | — | What "copy" copies and the end of the WhatsApp text. |
| `title` / `text` | `string` | — | As in `ShareButton`. |
| `actions` | `readonly ('whatsapp' \| 'native' \| 'copy')[]` | `['whatsapp', 'native', 'copy']` | Which buttons, in order. `native` disappears where there is no sheet. |
| `labels` | `Partial<ShareActionsLabels>` | `tempest.share.*` | `whatsapp`, `native`, `copy`, `copied`, `manual`, `field`. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Language of the default texts. English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `variant` / `size` | — | `'secondary'` / `'md'` | As in `ShareButton`. |
| `aria-label` | `string` | the `native` label | Accessible name of the group. |
| `onShare` | `(outcome: ShareOutcome) => void` | — | System sheet outcome. |
| `onCopy` | `(copied: boolean) => void` | — | After "copy". |
| `style` | `StyleProp<ViewStyle>` | — | Group style. |

A successful copy is announced through a live region. If the clipboard refuses (only some
browsers), a field with the link appears for a long-press copy.

!!! info "Difference from the web"
    `imageUrl` and `imageFileName` do not exist: React Native's `Share` only carries text,
    and attaching a remote image would need a file-system module. WhatsApp builds the
    preview card from the link's Open Graph tags. The default `variant` is `'secondary'`,
    where the web uses `'outline'`.

!!! warning "On Android, `'shared'` means: the sheet opened"
    Android does not report whether the user gave up, so `onShare` gets `'shared'` anyway.
    Details in [`/share`](share.md).

## `AudioRecorder` with a soft ask

`<AudioRecorder permissionPrompt />` (with a `ModalsProvider`) shows the SDK's styled
modal on the first press of Record, before the system dialog. "Not now" does not call the
system and the recorder goes back to its initial state; an object takes the prompt
options. Without the prop, nothing changes. Details in
[Asking permission with context](../tutorial/permission-prompt.md).

## Recap

- Install only the peer of each component you use; the module is loaded on render.
- `AudioPlayer` / `AudioRecorder` / `VideoPlayer` work with file URIs, not `Blob`s, and
  have `locale`.
- `FileUpload` is controlled and re-checks `accept`; send with `createUploadFormData`.
- `ImageCropper` exports through the `ref` with `crop()`.
- `ShareButton` picks between the system sheet and WhatsApp on its own; `ShareActions`
  gives all three buttons.
