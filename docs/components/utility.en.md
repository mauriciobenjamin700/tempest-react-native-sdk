# Utilities

Small, focused components. Some display a formatted piece of information (`Money`,
`RelativeTime`, `CodeBlock`, `QRCode`); others are **logical**, controlling behavior
without an opinion on looks (`For`, `ConditionalWrapper`). They all come from
`tempest-react-native-sdk/ui`:

```tsx
import { CopyButton, For, Money } from 'tempest-react-native-sdk/ui';
```

`/ui` needs no peer beyond the required ones: `CopyButton` uses `expo-clipboard`, `Image`
uses `expo-image`, `ExternalLink` uses `expo-web-browser` and `QRCode` uses
`react-native-svg`, all installed in [Installation](../installation.md).

## Display

### `CopyButton`

A button that copies a string to the clipboard and shows a "copied" state for a few
seconds.

```tsx
import { CopyButton, useToast } from 'tempest-react-native-sdk/ui';

export function TokenRow({ token }: { token: string }) {
  const toast = useToast();

  return (
    <>
      <CopyButton value="npx expo install tempest-react-native-sdk" />
      <CopyButton value={token} timeout={3000} onCopied={() => toast.success('Token copied')}>
        Copy token
      </CopyButton>
    </>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | — | Text written to the clipboard. |
| `timeout` | `number` | `2000` | Duration (ms) of the "copied" state. |
| `children` | `ReactNode` | `'Copy'`/`'Copied'` | Fixed label in both states; without it, the text toggles. |
| `locale` | `'pt-BR' \| 'en'` | `'en'` | Language of the default label (`'pt-BR'` shows "Copiar"/"Copiado"). |
| `onCopied` | `() => void` | — | Called after a successful write. |
| `style` | `StyleProp<ViewStyle>` | — | Button style. |

It also accepts `PressableProps` (except `children` and `style`).

!!! warning "The default is English"
    For parity with the web, `locale` starts at `'en'`, while most other components of
    the native SDK default to Portuguese. In a Portuguese app, pass `locale="pt-BR"` or
    `children`.

!!! info "Silent failure"
    A failed write (on web, outside a secure context or without permission) is swallowed:
    the button just never enters the "copied" state. The timer is cleared on unmount.

### `RelativeTime`

Shows a date as relative time ("5 min ago", "yesterday") in a `Text`. The absolute date
goes to the `accessibilityHint` so screen readers can read it.

```tsx
import { useEffect, useState } from 'react';

import { RelativeTime, Stack } from 'tempest-react-native-sdk/ui';

export function Timestamps({ createdAt }: { createdAt: string }) {
  const [clock, setClock] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <Stack>
      <RelativeTime date={createdAt} locale="en" />
      <RelativeTime date={createdAt} />
      <RelativeTime date={createdAt} locale="en" updateEvery={15_000} />
      <RelativeTime date={createdAt} locale="en" now={clock} />
    </Stack>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `date` | `Date \| string \| number` | — | The instant. |
| `locale` | `'pt' \| 'en'` | `'pt'` | Language. |
| `now` | `Date \| number` | the render | The app clock (one for the whole list). Wins over `updateEvery`. |
| `updateEvery` | `number` | off | Re-renders itself at this interval (ms). |

It accepts `TextProps` (except `children`).

!!! warning "Without `now` or `updateEvery`, the text freezes"
    The label is computed at render and stays put until something re-renders the
    component. For a lone timestamp, pass `updateEvery={15_000}`. In a list, pass **one**
    `now` from the parent: a hundred rows with an interval each would wake the JS thread a
    hundred times per tick.

!!! info "Difference from web"
    There is no `<time dateTime>`: it is a `Text`. The wording comes from the SDK's own
    table, identical on Android, iOS and web, because Hermes does not implement
    `Intl.RelativeTimeFormat`.

### `Money`

Shows an amount in **cents** as a localized currency.

```tsx
import { Money } from 'tempest-react-native-sdk/ui';

export function Prices() {
  return (
    <>
      <Money cents={1990} />
      <Money cents={500} currency="USD" locale="en-US" />
    </>
  );
}
```

The first shows "R$ 19,90" and the second "$5.00".

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `cents` | `number` | — | Amount in the smallest currency unit. |
| `currency` | `string` | `'BRL'` | ISO 4217 code. |
| `locale` | `string` | `'pt-BR'` | BCP 47 locale. |

It accepts `TextProps` (except `children`). The formatted text is also the
`accessibilityLabel`.

!!! tip "Hermes without ICU"
    The formatter is cached per locale and currency. If `Intl` is missing or rejects the
    locale/currency (an old Hermes without ICU data), the component shows `'BRL 19.90'`
    instead of breaking the render.

### `TruncateText`

Clamps text to `lines` lines with an ellipsis. With `expandable`, a "show more / show
less" toggle appears, **only** when the text actually overflows.

```tsx
import { TruncateText } from 'tempest-react-native-sdk/ui';

export function ProductDescription({ text }: { text: string }) {
  return (
    <TruncateText lines={3} expandable expandLabel="Show more" collapseLabel="Show less">
      {text}
    </TruncateText>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `lines` | `number` | `1` | Lines before clamping. |
| `children` | `ReactNode` | — | The text. |
| `expandable` | `boolean` | `false` | Shows the expand toggle. |
| `expanded` / `onExpandedChange` | `boolean` / `(expanded) => void` | — | Controlled mode. |
| `defaultExpanded` | `boolean` | `false` | Uncontrolled initial state. |
| `expandLabel` / `collapseLabel` | `string` | `'Ver mais'` / `'Ver menos'` | Toggle labels. |
| `style` / `textStyle` | — | — | Container and text style. |
| `testID` | `string` | — | Test ID. |

!!! info "Difference from web"
    On native, overflow is measured by an invisible, unclamped copy of the text at the same
    width. Until that measurement arrives the toggle stays hidden, so text that fits never
    flashes a "show more". react-native-web has no `onTextLayout`: there the toggle is
    always visible.

### `Collapsible`

A section that opens and closes: a pressable header with a chevron and the content below.

```tsx
import { Collapsible, ThemedText } from 'tempest-react-native-sdk/ui';

export function Faq() {
  return (
    <Collapsible title="Can I cancel at any time?" defaultOpen>
      <ThemedText>Yes, with no fee. Access lasts until the end of the paid period.</ThemedText>
    </Collapsible>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `ReactNode` | — | Header text. |
| `children` | `ReactNode` | — | Content. |
| `defaultOpen` | `boolean` | `false` | Uncontrolled initial state. |
| `open` / `onOpenChange` | `boolean` / `(open) => void` | — | Controlled mode. |
| `disabled` | `boolean` | `false` | Blocks the toggle and announces it as disabled. |
| `icon` | `ReactNode` | `›` | Replaces the chevron. |
| `contentStyle` | `StyleProp<ViewStyle>` | — | Style of the content box. |
| `accessibilityLabel` | `string` | text of `title` | Accessible name of the header. |
| `testID` | `string` | — | Test ID. |

The header is a `button` with `aria-expanded`. For several sections where only one opens
at a time, use `Accordion`.

### `ExternalLink`

A link out of the app. On Android and iOS it opens the **in-app** browser
(`expo-web-browser`); on web it opens a new tab.

```tsx
import { ExternalLink, ThemedText } from 'tempest-react-native-sdk/ui';

export function TermsLink() {
  return (
    <ExternalLink href="https://example.com/terms">
      <ThemedText type="link">Terms of use</ThemedText>
    </ExternalLink>
  );
}
```

It takes the props of Expo Router's `Link`, with a required string `href`.

!!! warning "Your own `onPress` is ignored"
    The component sets its own `onPress` to open the browser, over whatever you pass. To
    track the press, wrap the link in your own `Pressable` or call `openBrowserAsync` from
    `expo-web-browser` directly.

### `Image`

An image with a one-shot fallback, drawn with `expo-image` (disk and memory cache,
`placeholder`, `contentFit`) on all three platforms.

```tsx
import { Image } from 'tempest-react-native-sdk/ui';

const DEFAULT_PHOTO = 'https://example.com/default-avatar.png';

export function ProfilePhoto({ url }: { url: string }) {
  return (
    <Image
      src={url}
      fallback={DEFAULT_PHOTO}
      alt="Profile photo"
      contentFit="cover"
      style={{ width: 96, height: 96, borderRadius: 48 }}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `string` | — | Primary URL. |
| `alt` | `string` | — | Alternative text (required). `''` marks the image as decorative. |
| `fallback` | `string` | — | Used once if `src` fails or is blank. |
| `lazy` | `boolean` | `true` | Web only: `loading="lazy"`. |

It accepts the `expo-image` props (except `source`, `alt` and `accessibilityLabel`).

!!! warning "Give the image a size"
    On native, an image has no intrinsic size until it loads. Pass `width` and `height` in
    `style` or wrap it in an [`AspectRatio`](layout.md#aspectratio).

!!! info "Difference from web"
    `onError` receives the `expo-image` `{ error }` payload, not a DOM event.

### `CodeBlock`

A read-only code sample: syntax colors, optional line numbers, highlighted lines and a
copy button.

```tsx
import { CodeBlock } from 'tempest-react-native-sdk/ui';

const SNIPPET = `import { Button } from 'tempest-react-native-sdk/ui';

export function Save() {
  return <Button label="Save" />;
}`;

export function InstallSnippet() {
  return (
    <CodeBlock
      code={SNIPPET}
      language="tsx"
      filename="src/Save.tsx"
      showLineNumbers
      highlightLines={[4]}
      locale="en"
      maxHeight={280}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `code` | `string` | — | The code. Leading and trailing blank lines are trimmed. |
| `language` | `string` | — | Grammar or alias (`ts`, `bash`, `json`…). Unknown = plain text. |
| `filename` | `ReactNode` | — | Shown in the header. |
| `showLineNumbers` | `boolean` | `false` | Numbers the lines. |
| `highlightLines` | `readonly number[]` | — | Highlighted lines (1-based). |
| `copyable` | `boolean` | `true` | Copy button. |
| `maxHeight` | `number \| \`${number}%\`` | — | Max height; the body scrolls past it. |
| `wrap` | `boolean` | `false` | Wraps long lines instead of scrolling sideways. |
| `label` | `string` | from language or file | Accessible name of the region. |
| `locale` | `'pt-BR' \| 'en'` | — | Language of the copy button and the region name. |
| `style` | `StyleProp<ViewStyle>` | — | Root style. |

!!! warning "Pin the `locale`"
    Without `locale`, the region name is Portuguese but the copy button is English
    ("Copy"), like the web without a provider. Pass `locale="en"` (or `"pt-BR"`) so both
    speak the same language.

The scanner types `CodeLanguage`, `Token` and `TokenKind` are exported too.

### `QRCode`

A QR symbol encoded **on the device** and drawn with `react-native-svg`. No new dependency
and no network round trip: the ISO/IEC 18004 encoder is the web SDK's, with identical
output.

```tsx
import { QRCode } from 'tempest-react-native-sdk/ui';

export function PixQr({ payload }: { payload: string }) {
  return <QRCode value={payload} level="H" size={232} label="Pix QR code" />;
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | — | The payload. Encoded as UTF-8 unless it is only digits or upper-case text. |
| `size` | `number` | `160` | Rendered side, quiet zone included. |
| `level` | `'L' \| 'M' \| 'Q' \| 'H'` | `'M'` | Error correction. |
| `margin` | `number` | `4` | Quiet zone in modules. Below 4, scanners start to miss. |
| `color` / `background` | `string` | black / white | Colors. |
| `label` | `string` | names the payload | Accessible name. |
| `style` | `StyleProp<ViewStyle>` | — | Root style. |

!!! warning "Black on white, on purpose"
    It is the one part of the SDK that ignores the theme: scanners expect dark on light,
    and a symbol flipped for dark mode scans slowly or not at all. Only change `color` and
    `background` with a scanner in hand.

!!! tip "Sharp edges"
    `react-native-svg` has no `shapeRendering="crispEdges"`. Pick a `size` that is a
    multiple of the symbol side in modules (margin included) for edges without
    anti-aliasing.

#### Encoding without drawing: `encodeQR` and `matrixToPath`

```tsx
import { QRCapacityError, encodeQR, matrixToPath } from 'tempest-react-native-sdk/ui';

export function qrPath(text: string): string | null {
  try {
    const matrix = encodeQR(text, { level: 'Q' });
    return matrixToPath(matrix, 4);
  } catch (error) {
    if (error instanceof QRCapacityError) {
      console.warn(`QR too large: ${error.length} bytes at level ${error.level}`);
      return null;
    }
    throw error;
  }
}
```

- `encodeQR(text, { level?, minVersion? })` returns a `QRMatrix` (`size`, `modules` as
  `boolean[][]`, `version`, `level`, `mode`, `mask`), with no quiet zone.
- `matrixToPath(matrix, margin = 4)` returns the `d` attribute of an SVG `<Path>`, with
  horizontal runs merged.
- `QRCapacityError` is thrown when the payload does not fit a version-40 symbol at the
  requested level. It carries `length` (bytes) and `level`. `<QRCode>` also throws it
  during render: it is a programming error, not a state to display. Shorten the data or
  lower the level.

## Logical

### `For`

A typed, JSX-friendly list renderer: calls `children(item, index)` for each item of
`each`, or renders `fallback` when it is empty.

```tsx
import { EmptyState, For, ListTile } from 'tempest-react-native-sdk/ui';

type User = { id: string; name: string };

export function UserList({ users }: { users: User[] }) {
  return (
    <For each={users} fallback={<EmptyState title="Nobody here" />}>
      {(user) => <ListTile key={user.id} title={user.name} />}
    </For>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `each` | `readonly T[]` | — | The collection. |
| `children` | `(item: T, index: number) => ReactNode` | — | Renders each item. |
| `fallback` | `ReactNode` | `null` | Shown when the collection is empty. |

!!! tip "Long lists are `FlatList`"
    `For` keys by index and renders everything at once, like the web. For long or
    reorderable lists, use `FlatList` (or the SDK's `VirtualList`), which virtualizes and
    keys by id. Inside a `Grid`, each `For` item becomes a cell.

### `ConditionalWrapper`

Wraps its children with `wrapper` only when `condition` is true; otherwise returns them
unchanged. Avoids duplicating a subtree just to add an optional wrapper.

```tsx
import { Pressable } from 'react-native';

import { Avatar, ConditionalWrapper } from 'tempest-react-native-sdk/ui';

export function UserAvatar({ name, onPress }: { name: string; onPress?: () => void }) {
  return (
    <ConditionalWrapper
      condition={onPress !== undefined}
      wrapper={(children) => <Pressable onPress={onPress}>{children}</Pressable>}>
      <Avatar name={name} />
    </ConditionalWrapper>
  );
}
```

| Prop | Type | Description |
| --- | --- | --- |
| `condition` | `boolean` | When `true`, children go through `wrapper`. |
| `wrapper` | `(children: ReactNode) => ReactNode` | The wrapper. |
| `children` | `ReactNode` | The content. |

It renders no `View` of its own: loose text in the children still needs a `Text`.

### `ErrorText`

A field error message announced by the screen reader, in the theme `danger` color. It
renders nothing without a message, so it can always sit under the field.

```tsx
import { useState } from 'react';

import { ErrorText, Input } from 'tempest-react-native-sdk/ui';

export function EmailField() {
  const [email, setEmail] = useState('');
  const error = email && !email.includes('@') ? 'Invalid email' : undefined;

  return (
    <>
      <Input label="Email" value={email} onChangeText={setEmail} />
      <ErrorText>{error}</ErrorText>
    </>
  );
}
```

It accepts `TextProps`. `null`, `undefined`, `false` and `''` render nothing.

!!! info "Difference from web"
    The web `<p role="alert">` becomes `accessibilityRole="alert"` with a polite live
    region: react-native-web turns it back into `role="alert"` and Android and iOS screen
    readers announce the change.

## Entrance animation

`Reveal` (a fade or slide entrance) lives in `tempest-react-native-sdk/animated`, next to
`BottomSheet`. Its reference is in [Overlays](overlay.md#reveal).

## Not available on native

| Web | On native |
| --- | --- |
| `VisuallyHidden` | Not applicable: use `accessibilityLabel` and `accessibilityHint` on the element. |
| `Portal` | Not applicable: overlays use the native `Modal` (see [Overlays](overlay.md)). |
| `ClickOutside` | Not applicable: use `Popover`/`Modal` with close on outside press. |
| `Kbd` | Not applicable: physical keyboard shortcuts. |

To show or hide by window width, use `Show` and `Hide`, in
[Layout](layout.md#show-and-hide). For the software keyboard, `Modal` and `Drawer` already
sit above it on iOS and `ScreenLayout` uses `keyboardShouldPersistTaps="handled"`; on a
screen with a form at the bottom, use React Native's `KeyboardAvoidingView`.

## Recap

- `CopyButton`, `RelativeTime`, `Money` and `TruncateText` format and display; pin the
  `locale` of `CopyButton` and `CodeBlock`.
- `RelativeTime` only updates with `updateEvery` or `now`.
- `Image` needs a size; `QRCode` is black on white and throws `QRCapacityError` when the
  payload does not fit.
- `For`, `ConditionalWrapper` and `ErrorText` are logical and impose no look.
- `Collapsible` opens and closes a section; `ExternalLink` opens URLs in the in-app
  browser.
