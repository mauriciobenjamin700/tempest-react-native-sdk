# Audio and speech

This page covers two subpaths:

- `tempest-react-native-sdk/audio`: playing sounds, asking for the microphone and
  recording, on top of `expo-audio`. 🎙️
- `tempest-react-native-sdk/speech`: reading text aloud (text-to-speech), on top of
  `expo-speech`. 🗣️

```tsx
import { playAudio, useAudioRecorder, useMicrophone } from 'tempest-react-native-sdk/audio';
import { useTextToSpeech } from 'tempest-react-native-sdk/speech';
```

If you want **ready-made components** (a player with a seek bar, a recorder with a level
meter), see [`AudioPlayer` and `AudioRecorder` in `/media`](media.md). This page is the
layer below: functions and hooks.

## Install the peers

```bash
npx expo install expo-audio
npx expo install expo-speech
```

Install only the one for the subpath you use: `/audio` needs `expo-audio`, `/speech` needs
`expo-speech`.

To record, declare the microphone permission text in the `expo-audio` plugin in
`app.json`:

```json title="app.json"
{
  "expo": {
    "plugins": [
      [
        "expo-audio",
        {
          "microphonePermission": "Allow $(PRODUCT_NAME) to use your microphone to record audio."
        }
      ]
    ]
  }
}
```

!!! note "Expo Go or development build"
    `expo-audio` and `expo-speech` are Expo SDK modules and run in an Expo Go that ships
    them. The permission text in `app.json` only lands in a *development build* or a store
    build (`npx expo run:android|ios` or
    `npx eas-cli@latest build --profile development`); in Expo Go you see Expo Go's own
    text.

## Playing sounds

### `playAudio` and `stopAudio`

For a one-off sound (a beep, an alert), use the shared player:

```tsx
import { playAudio, stopAudio } from 'tempest-react-native-sdk/audio';
import { Button } from 'tempest-react-native-sdk/ui';

export function NotifyButtons() {
  return (
    <>
      <Button
        label="Play alert"
        onPress={() =>
          void playAudio('https://cdn.example.com/sounds/alert.mp3', {
            volume: 0.8,
            stopPrevious: true,
            onEnded: () => console.log('done'),
          })
        }
      />
      <Button label="Stop" variant="secondary" onPress={stopAudio} />
    </>
  );
}
```

The source (`expo-audio`'s `AudioSource`) can be a URL, a local `file://` URI (a recording,
for instance) or an asset `require('./beep.mp3')`. `playAudio` resolves with the
`expo-audio` `AudioPlayer`, or `null` on failure.

`PlayAudioOptions`:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `volume` | `number` | `1` | From `0` to `1` (values outside are clamped). |
| `loop` | `boolean` | `false` | Loops the clip. |
| `autoplay` | `boolean` | `true` | Starts playing right away. |
| `stopPrevious` | `boolean` | `false` | Stops and releases this player's previous clip. |
| `onEnded` | `() => void` | — | Natural end (not called while looping). |
| `onError` | `(error: unknown) => void` | — | Error creating or starting. |
| `sinkId` | `string` | — | Accepted for parity and **ignored**. |

!!! info "Difference from the web"
    On the web `play` returns an `HTMLAudioElement` and `sinkId` picks the output. On
    Android and iOS the OS routes audio (speaker, headset, Bluetooth), so `sinkId` has no
    effect, and the return value is `expo-audio`'s `AudioPlayer`.

### `createAudioPlayer`: separate channels

When two sounds must coexist (background music and effects), create one player per
channel. Each player tracks one "current" clip:

```tsx
import { createAudioPlayer } from 'tempest-react-native-sdk/audio';

export const music = createAudioPlayer();
export const effects = createAudioPlayer();

export async function startGame(): Promise<void> {
  await music.play('https://cdn.example.com/music/theme.mp3', { loop: true, volume: 0.4 });
  await effects.play('https://cdn.example.com/sounds/start.mp3');
}

export function leaveGame(): void {
  music.dispose();
  effects.dispose();
}
```

| Method | Description |
| --- | --- |
| `play(src, options?)` | Plays and resolves with the `AudioPlayer` (or `null`). |
| `stop()` | Pauses and rewinds the current clip. |
| `current()` | The current player, or `null`. |
| `dispose()` | Stops and releases **every** clip of this handle. The handle stays usable. Native addition. |

!!! warning "Release what you create"
    Players created this way are not garbage-collected by `expo-audio`. The SDK releases a
    clip when it ends (not looping) or when `stopPrevious` replaces it; a **looping** clip
    lives until `stopPrevious` or `dispose()`. Call `dispose()` when leaving the screen. Do
    not replay a player returned by `play` after it finished: it has been released.

### `useAudio`

In a component, prefer the hook: each component gets its own player and everything is
released on unmount.

```tsx
import { useAudio } from 'tempest-react-native-sdk/audio';
import { Button } from 'tempest-react-native-sdk/ui';

export function ScanFeedback() {
  const { play } = useAudio();
  return (
    <Button
      label="Simulate scan"
      onPress={() => void play('https://cdn.example.com/sounds/beep.mp3', { stopPrevious: true })}
    />
  );
}
```

It returns `play(src, options?)`, `stop()` and `unlocked` (`true` after the first
successful `play`; native has no autoplay policy, the field only mirrors the web).

!!! note "iOS silent mode"
    With the side switch on silent, iOS does not play app audio by default. `useMicrophone`
    turns on `playsInSilentMode` when it opens the recording session; to play in silent
    mode without recording, call `expo-audio`'s
    `setAudioModeAsync({ playsInSilentMode: true })` at app start.

## Recording

Recording is split into two hooks, as on the web: `useMicrophone` handles the permission
and `useAudioRecorder` records.

```tsx
import { View } from 'react-native';

import { formatDuration, useAudioRecorder, useMicrophone } from 'tempest-react-native-sdk/audio';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function VoiceNote() {
  const mic = useMicrophone({
    messages: { 'permission-denied': 'Allow the microphone in the settings.' },
  });
  const recorder = useAudioRecorder(mic.stream, {
    maxDurationMs: 60_000,
    onRecorded: (recording) => {
      console.log('file', recording.uri, recording.mimeType, recording.durationMs);
      mic.stop();
    },
  });

  if (mic.status !== 'ready') {
    return (
      <View>
        {mic.error ? <ThemedText>{mic.error.message}</ThemedText> : null}
        <Button
          label={mic.status === 'requesting' ? 'Asking…' : 'Use microphone'}
          disabled={mic.status === 'requesting'}
          onPress={mic.start}
        />
      </View>
    );
  }

  const recording = recorder.status === 'recording' || recorder.status === 'paused';

  return (
    <View>
      <ThemedText>
        {formatDuration(recorder.durationMs)} · level {Math.round(recorder.level * 100)}%
      </ThemedText>
      {recording ? (
        <>
          <Button label="Stop" onPress={() => void recorder.stop()} />
          <Button
            label={recorder.status === 'paused' ? 'Resume' : 'Pause'}
            variant="secondary"
            onPress={recorder.status === 'paused' ? recorder.resume : recorder.pause}
          />
          <Button label="Discard" variant="ghost" onPress={recorder.cancel} />
        </>
      ) : (
        <Button label="Record" onPress={recorder.start} />
      )}
    </View>
  );
}
```

### `useMicrophone`

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `autoStart` | `boolean` | `false` | Asks for permission on mount. |
| `messages` | `Partial<Record<MediaAccessErrorKind, string>>` | — | Overrides the message per error kind. |

| Returns | Type | Description |
| --- | --- | --- |
| `status` | `'idle' \| 'requesting' \| 'ready' \| 'error'` | Permission lifecycle. |
| `stream` | `MicrophoneStream \| null` | Access token once `ready`. Pass it to `useAudioRecorder`. |
| `error` | `MediaAccessError \| null` | `{ kind, message }`. |
| `start()` | `() => void` | Asks for permission and turns recording mode on. |
| `stop()` | `() => void` | Drops the token and turns recording mode off. |

!!! warning "Call `mic.stop()` when you are done recording"
    On iOS, an audio session in recording mode sends **all later audio to the quiet
    earpiece**. `stop()` turns that mode off (`allowsRecording: false`). Unmounting the
    component turns it off too.

!!! info "Difference from the web"
    `stream` is not a `MediaStream`: React Native has no such object, and the recorder
    opens the device itself. The token keeps the `useAudioRecorder(mic.stream, ...)` call
    the same as on the web. The web capture constraints (`deviceId`, `echoCancellation`,
    `noiseSuppression`, `autoGainControl`) do not exist: the OS applies its own voice
    processing.

### `useAudioRecorder`

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `maxDurationMs` | `number` | — | Stops on its own after this long (paused time excluded). |
| `audioBitsPerSecond` | `number` | `128000` | Target bitrate (`HIGH_QUALITY` preset). |
| `onRecorded` | `(recording: AudioRecording) => void` | — | Recording ready, by `stop()` or `maxDurationMs`. |
| `onError` | `(error: unknown) => void` | — | Recorder failure. |
| `tickMs` | `number` | `100` | How often the clock and level update. |
| `disableLevelMeter` | `boolean` | `false` | Turns level metering off. |

| Returns | Type | Description |
| --- | --- | --- |
| `status` | `'idle' \| 'recording' \| 'paused' \| 'stopped'` | The web state machine. |
| `durationMs` | `number` | Recorded time (pauses excluded). |
| `level` | `number` | Loudness `0` to `1`; `0` without metering or when not recording. |
| `recording` | `AudioRecording \| null` | `{ uri, mimeType, durationMs }`. |
| `error` | `unknown` | Last error. |
| `ready` | `boolean` | `false` until a microphone token arrives. |
| `start` / `pause` / `resume` / `cancel` | `() => void` | Controls. |
| `stop` | `() => Promise<AudioRecording \| null>` | Ends and returns the recording. |

If `stream` goes back to `null` (you called `mic.stop()`) during a recording, it is
**cancelled**.

!!! info "Difference from the web"
    The recording is a **file** (`uri`), not a `Blob`: `.m4a` (`audio/mp4`) on Android and
    iOS, `audio/webm` on the web. The `mimeType` option, `timesliceMs` and `onChunk` do not
    exist, because `expo-audio` writes a single file and cannot stream chunks. To upload, pass
    the recording straight to `createUploadFormData([recording])` from
    [`/media`](media.md): the name comes from the `uri`.

### `requestMicrophoneAccess` and `isMediaCaptureSupported`

Outside components, use the functions:

```tsx
import { isMediaCaptureSupported, requestMicrophoneAccess } from 'tempest-react-native-sdk/audio';

export async function ensureMicrophone(): Promise<string | null> {
  if (!isMediaCaptureSupported()) return 'No microphone in this environment.';
  const failure = await requestMicrophoneAccess();
  if (failure === null) return null;
  return failure.kind === 'permission-denied' ? 'Permission denied.' : failure.message;
}
```

`requestMicrophoneAccess({ enableRecording = true })` resolves `null` when granted (and
turns recording mode on, which iOS requires before recording) or a `MediaAccessError`. The
possible `kind`s are `'unsupported'`, `'insecure'`, `'permission-denied'`, `'not-found'`,
`'in-use'` and `'unknown'`; on native, in practice, you get `'unsupported'`,
`'permission-denied'` and `'unknown'`.

`isMediaCaptureSupported()` is always `true` on Android and iOS; on the web it needs
`navigator.mediaDevices` in a secure context (HTTPS).

### `formatDuration` and `meteringToLevel`

```tsx
import { formatDuration, meteringToLevel } from 'tempest-react-native-sdk/audio';

export const labels = [formatDuration(7_000), formatDuration(161_000), formatDuration(3_792_000), formatDuration(Number.NaN)];
export const level = meteringToLevel(-20);
```

- `formatDuration(ms)` → `"0:07"`, `"2:41"`, `"1:03:12"`; `"--:--"` for an unknown
  duration (not finite or negative).
- `meteringToLevel(db)` converts `expo-audio` metering (dBFS, `-160` to `0`) into a
  linear amplitude from `0` to `1` (`-20` dB ≈ `0.1`).

## Reading text aloud (`/speech`)

### `useTextToSpeech`

```tsx
import { View } from 'react-native';

import { useTextToSpeech } from 'tempest-react-native-sdk/speech';
import { Button } from 'tempest-react-native-sdk/ui';

export function ReadAloud({ text }: { text: string }) {
  const tts = useTextToSpeech({ language: 'en-US', rate: 1 });

  return (
    <View>
      <Button
        label={tts.speaking ? 'Stop reading' : 'Listen'}
        onPress={() => (tts.speaking ? void tts.stop() : tts.speak(text))}
      />
      {tts.canPause && tts.speaking ? (
        <Button
          label={tts.status === 'paused' ? 'Resume' : 'Pause'}
          variant="secondary"
          onPress={() => void (tts.status === 'paused' ? tts.resume() : tts.pause())}
        />
      ) : null}
    </View>
  );
}
```

The argument is the default `SpeakOptions` of every call (each `speak` can override them).
`speak` interrupts whatever is playing before speaking. Speech stops on unmount.

| Returns | Type | Description |
| --- | --- | --- |
| `status` | `'idle' \| 'speaking' \| 'paused'` | Speech state. |
| `speaking` | `boolean` | `true` while speaking or paused. |
| `canPause` | `boolean` | Whether `pause`/`resume` work (not on Android). |
| `error` | `Error \| null` | Last engine error. |
| `speak` | `(text, options?) => void` | Speaks `text`. |
| `stop` / `pause` / `resume` | `() => Promise<void>` | Controls. |

### Functions

```tsx
import { getSpeechVoices, isSpeaking, speak, stopSpeaking } from 'tempest-react-native-sdk/speech';

export async function announce(message: string): Promise<void> {
  if (await isSpeaking()) await stopSpeaking();
  const [voice] = await getSpeechVoices('en-US');
  speak(message, {
    language: 'en-US',
    voice: voice?.identifier,
    onDone: () => console.log('spoken'),
    onError: (error) => console.warn(error.message),
  });
}
```

| Function | Description |
| --- | --- |
| `speak(text, options?)` | Speaks `text`, **queued** after whatever is already playing. |
| `stopSpeaking()` | Interrupts and clears the queue. |
| `pauseSpeaking()` / `resumeSpeaking()` | Pause and resume (iOS and web; on Android they resolve with no effect). |
| `canPauseSpeech()` | `false` on Android. |
| `isSpeaking()` | `true` while speaking (also when paused). |
| `getSpeechVoices(language?)` | Installed voices, filtered by language prefix (`"en"`, `"en-US"`). |

`SpeakOptions`:

| Option | Type | Description |
| --- | --- | --- |
| `language` | `string` | BCP 47, e.g. `"pt-BR"`. |
| `voice` | `string` | `identifier` of a voice from `getSpeechVoices`. |
| `pitch` | `number` | Pitch; `1` is normal. |
| `rate` | `number` | Rate; `1` is normal. |
| `volume` | `number` | `0` to `1` (web and iOS). |
| `onStart` / `onDone` / `onStopped` | `() => void` | Lifecycle. |
| `onError` | `(error: Error) => void` | Engine error. |

!!! warning "Platform limits"
    On iOS nothing plays with the silent switch on. Text longer than
    `Speech.maxSpeechInputLength` is cut at that limit.

!!! info "Difference from the web"
    The `speech` module of `tempest-react-sdk` is **speech-to-text** (Whisper on ONNX
    Runtime). Here the subpath is **text-to-speech**, which is what `expo-speech` offers on
    every platform. There is no speech recognition in the native SDK.

## Recap

- `playAudio` for a one-off sound, `createAudioPlayer` for channels, `useAudio` in a
  component; `dispose()` releases everything.
- `useMicrophone` + `useAudioRecorder` record an `.m4a` file; call `mic.stop()` at the end.
- `formatDuration` and `meteringToLevel` for the UI.
- `/speech` reads text aloud; `pause`/`resume` do not work on Android.
- Ready-made components in [`/media`](media.md).
