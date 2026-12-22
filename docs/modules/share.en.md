# Share and copy

The `tempest-react-native-sdk/share` subpath opens the system share sheet and writes to the
clipboard, with the **same uniform result** on Android, iOS and web. 🔗

```tsx
import { share, useClipboard, useShare } from 'tempest-react-native-sdk/share';
```

| Symbol | What for |
| --- | --- |
| `share(payload)` | Opens the sheet with text, a link or **one** file. Never rejects. |
| `useShare(options)` | Hook with the web API: `share`, `copyLink`, `canShare`. |
| `useClipboard(options)` | Copy with a transient `copied` flag for feedback. |
| `isShareSupported()` | Whether a share sheet exists here. |
| `shareText(text, url)` | Joins message and link into one string. |
| `writeToClipboard(text)` | Copies and returns `true`/`false`. |

!!! tip "Want ready-made buttons?"
    `ShareButton` and `ShareActions` (WhatsApp, system sheet, copy link) live in
    [`/media`](media.md).

## Install the peers

```bash
npx expo install expo-sharing expo-clipboard
```

`expo-sharing` is only used to share **files**; text and links go through React Native's
own `Share`. `expo-clipboard` is already a required peer of the SDK (you probably have it).

!!! note "Expo Go or development build"
    Both are Expo SDK modules and work in an Expo Go that ships them. If yours does not,
    make a *development build*
    (`npx expo run:android|ios` or `npx eas-cli@latest build --profile development`).

## `share`

```tsx
import { share } from 'tempest-react-native-sdk/share';
import { Button } from 'tempest-react-native-sdk/ui';

export function ShareRideButton() {
  async function onPress() {
    const result = await share({
      title: 'Ride',
      text: 'Friday, 07:05, Picos → Teresina',
      url: 'https://app.example.com/rides/42',
    });
    if (result.cancelled) return;
    if (result.unsupported) console.log('No share sheet here');
    if (result.error) console.warn('Failed', result.error);
  }

  return <Button label="Share" onPress={() => void onPress()} />;
}
```

`SharePayload`:

| Field | Type | Description |
| --- | --- | --- |
| `title` | `string` | Sheet title (Android) and subject (e-mail). |
| `text` | `string` | Message. |
| `url` | `string` | Link. Kept apart on iOS; appended to the text on Android. |
| `files` | `ShareFile[]` | Local files. **One at a time**; sent without `text`/`url`. |

`ShareResult`:

| Field | Type | Description |
| --- | --- | --- |
| `shared` | `boolean` | The sheet completed (on Android: it opened). |
| `cancelled` | `boolean` | The user dismissed the sheet (only iOS reports it). |
| `unsupported` | `boolean` | The platform cannot share this payload. |
| `error` | `unknown` | The error, when it failed in some other way. |

!!! warning "Android does not tell you the user gave up"
    On Android, `shared: true` means "the sheet opened", not "it was shared".
    `expo-sharing` does not report a cancel either. Do not use `shared` to grant rewards or
    count conversions.

### Files

A file is a local URI (`file://...`) of a photo, a manipulated image or a download, with
optional `mimeType` (Android) and `uti` (iOS):

```tsx
import { share } from 'tempest-react-native-sdk/share';

export async function sharePdf(uri: string): Promise<boolean> {
  const result = await share({
    title: 'Receipt',
    files: [{ uri, mimeType: 'application/pdf', uti: 'com.adobe.pdf' }],
  });
  return result.shared;
}
```

More than one file returns `unsupported: true`.

!!! info "Difference from the web"
    The web takes browser `File` objects and accepts several. Here a file is a local URI
    shared through `expo-sharing`, which takes one at a time.

## `useShare`

The hook has the same API as `tempest-react-sdk`. `share` resolves a `ShareOutcome`
(`'shared' | 'cancelled' | 'unsupported' | 'failed'`), never rejects, and `cancelled` is
not an error. `copyLink` is the natural fallback:

```tsx
import { View } from 'react-native';

import { useShare } from 'tempest-react-native-sdk/share';
import { Button } from 'tempest-react-native-sdk/ui';

export function InviteActions({ url }: { url: string }) {
  const { canShare, share, copyLink } = useShare({
    onError: (error) => console.warn('share failed', error),
  });

  async function invite() {
    const outcome = await share({ title: 'Invite', text: 'Join my group', url });
    if (outcome === 'unsupported' || outcome === 'failed') await copyLink(url);
  }

  return (
    <View>
      {canShare ? <Button label="Invite" onPress={() => void invite()} /> : null}
      <Button label="Copy link" variant="secondary" onPress={() => void copyLink(url)} />
    </View>
  );
}
```

| Returns | Type | Description |
| --- | --- | --- |
| `canShare` | `boolean` | A share sheet exists (always on Android/iOS). |
| `canShareFiles` | `boolean` | Always `false` on native (see below). |
| `share` | `(content: ShareContent) => Promise<ShareOutcome>` | Opens the sheet with `title`, `text`, `url`. |
| `copyLink` | `(url: string) => Promise<boolean>` | Copies with `expo-clipboard`. |
| `prefetchImage` | `(imageUrl: string) => void` | No-op on native, kept for parity. |

Options: `onError(error)` is called on every `'failed'`; `imageTimeoutMs` is accepted for
parity and ignored.

!!! info "Difference from the web"
    `ShareContent.imageUrl` and `imageFileName` are accepted but **ignored**: attaching a
    remote image next to the text would mean downloading the file, and the SDK does not
    depend on a file-system module. To send a file, download it yourself and use
    `share({ files })`.

## `useClipboard`

Copy with a `copied` flag that turns back to `false` on its own, to swap the button label:

```tsx
import { useClipboard } from 'tempest-react-native-sdk/share';
import { Button } from 'tempest-react-native-sdk/ui';

export function CopyPixCode({ code }: { code: string }) {
  const { copied, copy } = useClipboard({ resetAfter: 2000 });
  return (
    <Button
      label={copied ? 'Copied!' : 'Copy Pix code'}
      variant="secondary"
      onPress={() => void copy(code)}
    />
  );
}
```

| Option / return | Type | Default | Description |
| --- | --- | --- | --- |
| `resetAfter` | `number` | `1500` | Time (ms) until `copied` goes back to `false`. |
| `copied` | `boolean` | — | `true` right after a successful copy. |
| `copy` | `(text: string) => Promise<boolean>` | — | Copies; copying again restarts the countdown. |
| `reset` | `() => void` | — | Clears `copied` now. |

!!! note "Android and iOS always accept"
    On Android and iOS `setStringAsync` resolves `true`. Only a browser can refuse the
    write; then `copy` resolves `false` and `copied` stays off.

## Utilities

```tsx
import { isShareSupported, shareText, writeToClipboard } from 'tempest-react-native-sdk/share';

export async function fallbackShare(text: string, url: string): Promise<void> {
  if (!isShareSupported()) {
    await writeToClipboard(shareText(text, url));
  }
}
```

- `isShareSupported()`: `true` on Android/iOS; on the web, only where `navigator.share`
  exists.
- `shareText(text, url)`: joins them with a line break, without repeating the link if the
  text already contains it.
- `writeToClipboard(text)`: copies and resolves `false` instead of rejecting.

## Recap

- `share` never rejects and returns `shared` / `cancelled` / `unsupported` / `error`.
- Files: one at a time, by local URI, through `expo-sharing`.
- On Android, "shared" means "the sheet opened".
- `useShare` for the web API; `useClipboard` for copy feedback.
- Ready-made buttons in [`/media`](media.md).
