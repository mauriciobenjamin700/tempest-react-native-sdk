# iOS (`/ios`)

`tempest-react-native-sdk/ios` holds what **only exists, or only exists faithfully, on
iOS**: real SwiftUI controls (through `@expo/ui`), the native sheet with detents, iOS 26
Liquid Glass, typed SF Symbols and iOS haptics. 🍎

Every component here has a cross-platform sibling in `/ui` (`DatePicker`, `Select`,
`Switch`, `ContextMenu`, `BottomSheet`, `Card`). Use `/ios` when you want the **system look
and behavior** on the iPhone, and `/ui` when the same screen must look the same on Android,
iOS and web.

```tsx
import { DatePicker, GlassSurface, SFSymbol, triggerHaptic } from 'tempest-react-native-sdk/ios';
```

## Installation

The subpath uses four optional peers:

```bash
npx expo install @expo/ui expo-glass-effect expo-haptics expo-symbols
```

| Peer | Used by |
| --- | --- |
| `@expo/ui` | `DatePicker`, `Select`, `Switch`, `ContextMenu`, `NativeSheet` |
| `expo-glass-effect` | `GlassSurface`, `useLiquidGlass`, `canRenderLiquidGlass` |
| `expo-haptics` | `triggerHaptic` |
| `expo-symbols` | `SFSymbol` |

!!! warning "Install all four, even if you use only one"
    The `/ios` entry imports every module at once, and Metro bundles the same code for every
    platform. Without one of the peers the bundle breaks, Android included.

!!! info "Development build"
    `@expo/ui` and `expo-glass-effect` ship native code. In Expo Go they only work if the
    installed Expo Go version bundles them; the safe path is a development build
    (`npx expo run:ios` or `eas build --profile development`). Without a Mac, see
    [iOS without a Mac](../advanced/ios-without-mac.md).

## The platform contract

Every API in this subpath follows the same rule, described in
[Platform contract](../advanced/platform-contract.md):

- on **iOS**, it works;
- on **another platform, in development** (`__DEV__`), it throws an `Error` naming the
  component and hinting where to guard the call;
- on **another platform, in production**, the component renders `null`. The app does not
  crash.

The exception is `triggerHaptic`: off iOS it does nothing **in development too**, so a
shared `onPress` can call it without `Platform.OS`.

Guard the usage with `Platform.OS` or with `.ios.tsx` files:

```tsx title="src/components/DueDateField.tsx"
import { useState } from 'react';
import { Platform } from 'react-native';

import { DatePicker } from 'tempest-react-native-sdk/ios';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function DueDateField() {
  const [date, setDate] = useState('');

  return Platform.OS === 'ios' ? (
    <DatePicker label="Due date" value={date} onChange={setDate} />
  ) : (
    <ThemedText>Use the DatePicker from /ui</ThemedText>
  );
}
```

!!! tip "Importing is not rendering"
    Importing `/ios` in a file that also runs on Android is allowed. The error only happens
    when the API is **used** on the wrong platform. The tutorial shows both ways of guarding
    in [Platform APIs](../tutorial/platform-apis.md).

Every component follows the `AppProviders` theme: light/dark and the color (`ThemeColor`)
and radius (`ThemeRadius`) tokens.

### `assertIOSPlatform`

The same check as `/android`'s `assertAndroidPlatform`, for your own iOS-only hooks and
functions:

```tsx title="src/hooks/useIOSOnlyThing.ts"
import { assertIOSPlatform } from 'tempest-react-native-sdk/ios';

export function useIOSOnlyThing(): boolean {
  return assertIOSPlatform('useIOSOnlyThing');
}
```

`assertIOSPlatform(symbol: string): boolean` returns `true` on iOS, throws an `Error` in
`__DEV__` on other platforms and returns `false` in production.

## `GlassSurface`

A container drawn in iOS 26 **Liquid Glass** (`expo-glass-effect`), following the theme's
light/dark mode.

```tsx title="src/components/NowPlayingBar.tsx"
import { GlassSurface } from 'tempest-react-native-sdk/ios';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function NowPlayingBar() {
  return (
    <GlassSurface variant="regular" tint="primary" interactive radius="xl" style={{ padding: 16 }}>
      <ThemedText type="smallBold">Now playing</ThemedText>
      <ThemedText type="caption">Liquid Glass on iOS 26, an opaque surface before that</ThemedText>
    </GlassSurface>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | Content on top of the glass. |
| `variant` | `'regular' \| 'clear'` | `'regular'` | `regular` blurs more; `clear` is see-through. |
| `tint` | `ThemeColor` | — | Theme token that tints the glass. |
| `interactive` | `boolean` | `false` | The glass reacts to touches (scale and shimmer), as iOS buttons do. |
| `radius` | `keyof ThemeRadius` | `'lg'` | Corner radius token. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |
| `testID` | `string` | — | Test ID. |

The component falls back to an **opaque themed surface** (`surface` background, `border`
hairline) when the glass cannot or should not be drawn:

- iOS older than 26;
- builds without the glass API (some iOS 26 betas, an old Xcode,
  `UIDesignRequiresCompatibility` in `Info.plist`);
- the user turned on **Reduce Transparency** in the accessibility settings.

!!! warning "Never use `opacity` below `1`"
    Apple's glass stops rendering at low opacity. That holds for `GlassSurface` **and any of
    its parents**. To fade, animate something else (scale, position) or swap the content.

!!! info "Web difference"
    There is no `GlassSurface` in `tempest-react-sdk`: Liquid Glass is an iOS 26 material. On
    Android and the web, use a `Card` from `/ui`.

### `useLiquidGlass` and `canRenderLiquidGlass`

To decide on your own between glass and something else:

```tsx title="src/components/GlassBadge.tsx"
import { View } from 'react-native';

import { canRenderLiquidGlass, useLiquidGlass } from 'tempest-react-native-sdk/ios';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function GlassBadge() {
  const glass = useLiquidGlass();

  return (
    <View style={{ gap: 8 }}>
      <ThemedText>{glass ? 'Drawing Liquid Glass' : 'Using the opaque surface'}</ThemedText>
      <ThemedText type="caption">Device supports it: {String(canRenderLiquidGlass())}</ThemedText>
    </View>
  );
}
```

| Function | Returns | Description |
| --- | --- | --- |
| `canRenderLiquidGlass()` | `boolean` | `true` on iOS 26+ with the glass API present. Combines both `expo-glass-effect` checks (`isLiquidGlassAvailable()` and `isGlassEffectAPIAvailable()`); using only one of them crashes `GlassView` on some betas. A plain function, callable outside components. |
| `useLiquidGlass()` | `boolean` | `canRenderLiquidGlass()` **and** Reduce Transparency off. Follows changes of that setting while the screen is open. It is what `GlassSurface` uses. |

!!! tip "Prefer the hook"
    `canRenderLiquidGlass()` ignores accessibility. To decide what to **draw**, use
    `useLiquidGlass()`; keep the function for logs, telemetry and logic outside React.

These two do not throw outside iOS: they just return `false`.

## `SFSymbol`

An SF Symbol (`expo-symbols`) tinted with theme tokens, so it follows light/dark like every
other SDK icon. The name is **typed**: a typo does not compile.

```tsx title="src/components/FavoriteIcon.tsx"
import { View } from 'react-native';

import { SFSymbol } from 'tempest-react-native-sdk/ios';

export function FavoriteIcon() {
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <SFSymbol name="heart.fill" color="danger" size={28} accessibilityLabel="Favorite" />
      <SFSymbol name="cloud.sun.rain.fill" type="multicolor" size={28} />
      <SFSymbol
        name="person.crop.circle.badge.plus"
        type="palette"
        paletteColors={['primary', 'textSecondary']}
        weight="semibold"
      />
      <SFSymbol name="bell" animationSpec={{ effect: { type: 'bounce' } }} />
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `SFSymbol` (from `expo-symbols`) | — | Symbol name, e.g. `heart.fill`. Required. |
| `size` | `number` | `24` | Width and height in points. |
| `color` | `ThemeColor` | `'text'` | Token used as the tint. Ignored with `type="multicolor"` or with `palette` and 2+ `paletteColors`. |
| `type` | `SymbolType` | `'monochrome'` | Rendering mode: `monochrome`, `hierarchical`, `palette`, `multicolor`. |
| `paletteColors` | `ThemeColor[]` | — | Colors of the `palette` mode, outermost layer first. Needs at least two; with fewer, `color` applies. |
| `weight` | `SymbolWeight` | — | Stroke weight (`ultraLight` … `black`). |
| `scale` | `SymbolScale` | — | Scale (`small`, `medium`, `large`). |
| `animationSpec` | `AnimationSpec` | — | Symbol effect (`bounce`, `pulse`, `scale`). |
| `fallback` | `ReactNode` | — | Rendered when `expo-symbols` receives no name. |
| `accessibilityLabel` | `string` | — | Read by VoiceOver. Without it the icon is decorative and hidden from assistive technologies. |
| `style` | `StyleProp<ViewStyle>` | — | View style. |

!!! warning "A new symbol on an old iOS renders blank"
    A symbol that only exists in an iOS version newer than the device's shows up empty, with
    no error. Check the minimum version in Apple's SF Symbols app.

!!! info "Web difference"
    It follows the web `Icon` where it can (`name`, `size`, `fallback`). `strokeWidth`
    becomes `weight`, and `normalize`/`icon` do not apply because SF Symbol names are a
    closed set. SF Symbols are licensed for Apple platforms only: on Android and the web use
    the `Icon` from [`/icons`](icons.md).

## `triggerHaptic` and `HAPTIC_PRESETS`

Plays an iOS haptic through `expo-haptics`, with names that say **what happened** rather
than **how hard to buzz** (as Apple's Human Interface Guidelines do).

```tsx title="src/components/SaveButton.tsx"
import { triggerHaptic } from 'tempest-react-native-sdk/ios';
import { Button } from 'tempest-react-native-sdk/ui';

export function SaveButton() {
  async function save() {
    try {
      await Promise.resolve();
      await triggerHaptic('success');
    } catch {
      await triggerHaptic('error');
    }
  }

  return <Button label="Save" onPress={() => void save()} />;
}
```

`triggerHaptic(preset?: HapticPreset): Promise<void>`. The default is `'selection'`.

| Preset | When to use |
| --- | --- |
| `selection` | A value changed: picker wheel tick, segmented control, slider step. |
| `success` | A task finished: form submitted, payment confirmed. |
| `warning` | A task needs attention: validation hint, approaching a limit. |
| `error` | A task failed: wrong PIN, rejected request. |
| `light` | A small element snapped or collided: toggle, small drag end. |
| `medium` | A standard element snapped: card drop, sheet detent. |
| `heavy` | A large element landed: full-screen transition end. |
| `soft` | A flexible, cushioned impact: pull-to-refresh release. |
| `rigid` | A firm, precise impact: hard stop at a boundary. |

`HAPTIC_PRESETS` is that same map (`Record<HapticPreset, string>`). Use it to build a preset
picker, docs or tests:

```tsx title="src/screens/HapticCatalog.tsx"
import { View } from 'react-native';

import { HAPTIC_PRESETS, triggerHaptic, type HapticPreset } from 'tempest-react-native-sdk/ios';
import { Button } from 'tempest-react-native-sdk/ui';

export function HapticCatalog() {
  const presets = Object.keys(HAPTIC_PRESETS) as HapticPreset[];

  return (
    <View style={{ gap: 8 }}>
      {presets.map((preset) => (
        <Button
          key={preset}
          size="sm"
          variant="secondary"
          label={`${preset}: ${HAPTIC_PRESETS[preset]}`}
          onPress={() => void triggerHaptic(preset)}
        />
      ))}
    </View>
  );
}
```

!!! tip "It never rejects"
    iOS silently skips haptics in Low Power Mode, with the Taptic Engine off, or while the
    camera or dictation is active. `triggerHaptic` swallows any failure: a haptic never
    breaks the action that triggered it, and you need no `try/catch` around it.

!!! info "Off iOS"
    Off iOS, `triggerHaptic` resolves without doing anything, in development and production
    alike, so it can live in a shared handler. Android haptics use other constants
    (`expo-haptics`' `performAndroidHapticsAsync`), which have no counterpart here.

## `Switch`

SwiftUI's `Toggle` (`@expo/ui`): the real UISwitch look, haptics and VoiceOver behavior,
with the web `Switch` API.

```tsx title="src/screens/NotificationsToggle.tsx"
import { useState } from 'react';
import { View } from 'react-native';

import { Switch } from 'tempest-react-native-sdk/ios';

export function NotificationsToggle() {
  const [enabled, setEnabled] = useState(true);

  return (
    <View style={{ gap: 12 }}>
      <Switch label="Notifications" checked={enabled} onChange={setEnabled} />
      <Switch label="Airplane mode" defaultChecked={false} disabled />
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `ReactNode` | — | Label drawn by SwiftUI. A node is flattened to its text. |
| `checked` | `boolean` | — | Controlled value. |
| `defaultChecked` | `boolean` | `false` | Initial value in uncontrolled mode. |
| `onChange` | `(checked: boolean) => void` | — | Receives the next value. |
| `disabled` | `boolean` | `false` | Disables the toggle. |
| `accessibilityLabel` | `string` | — | VoiceOver name when the visible label is not enough. |
| `style` | `StyleProp<ViewStyle>` | — | Row style. |

!!! info "Web difference"
    `onChange` receives the boolean, not a `ChangeEvent`. `className`/`wrapperClassName`
    become `style`; `name`, `value` and `ref` do not exist.

## `Select`

SwiftUI's `Picker` (`@expo/ui`) with the web `Select` API, controlled or uncontrolled.

```tsx title="src/screens/SizeField.tsx"
import { useState } from 'react';
import { View } from 'react-native';

import { Select, type SelectOption } from 'tempest-react-native-sdk/ios';

const SIZES: SelectOption[] = [
  { value: 's', label: 'Small' },
  { value: 'm', label: 'Medium' },
  { value: 'l', label: 'Large', disabled: true },
];

export function SizeField() {
  const [size, setSize] = useState<string | number>('');

  return (
    <View style={{ gap: 16 }}>
      <Select
        label="Size"
        placeholder="Pick a size"
        options={SIZES}
        value={size}
        onChange={setSize}
        helperText="Large is sold out"
      />
      <Select label="Size" options={SIZES} defaultValue="m" presentation="segmented" />
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `SelectOption[]` | — | `{ value: string \| number; label: string; disabled?: boolean }`. |
| `value` | `string \| number` | — | Controlled value. `''` means nothing chosen. |
| `defaultValue` | `string \| number` | `''` | Initial value in uncontrolled mode. |
| `onChange` | `(value: string \| number) => void` | — | Receives the picked option value. |
| `label` | `string` | — | Label above the field (also its accessibility name). |
| `helperText` | `string` | — | Helper text below. |
| `error` | `string` | — | Error message below. |
| `placeholder` | `string` | — | Entry shown while the value is `''`. |
| `clearable` | `boolean` | `false` | Keeps the placeholder selectable so the field can go back to `''`. |
| `disabled` | `boolean` | `false` | Disables the field. |
| `presentation` | `'menu' \| 'segmented' \| 'wheel' \| 'inline'` | `'menu'` | SwiftUI style (`pickerStyle`). iOS-only extra. |
| `style` | `StyleProp<ViewStyle>` | — | Field style. |

The placeholder follows the web rules: it is an entry valued `''` that shows while nothing
is chosen and, without `clearable`, disappears once a real option is picked. A `disabled`
option cannot be chosen: the picker snaps back to the previous value.

!!! info "Web difference"
    `onChange` receives the value, not a `ChangeEvent`. Options come only from `options` (no
    `<option>` children). `variant`, `caretIcon`, `className` and `wrapperClassName` have no
    SwiftUI counterpart.

## `DatePicker`

SwiftUI's date/time picker (`@expo/ui`) with the web `DatePicker` API: `value` is a
**controlled string in the `<input type={mode}>` format**, so the same form state works with
the web SDK and with this component.

```tsx title="src/screens/AppointmentField.tsx"
import { useState } from 'react';
import { View } from 'react-native';

import { DatePicker } from 'tempest-react-native-sdk/ios';

export function AppointmentField() {
  const [day, setDay] = useState('');
  const [time, setTime] = useState('09:00');

  return (
    <View style={{ gap: 16 }}>
      <DatePicker
        label="Appointment date"
        value={day}
        onChange={setDay}
        min="2026-01-01"
        max="2026-12-31"
        helperText="We only book in 2026"
      />
      <DatePicker label="Time" mode="time" value={time} onChange={setTime} presentation="wheel" />
      <DatePicker
        label="Start"
        mode="datetime-local"
        value=""
        onChange={() => undefined}
        error="Pick a date"
      />
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | — | `YYYY-MM-DD`, `YYYY-MM-DDTHH:mm` or `HH:mm` (by `mode`), or `''`. |
| `onChange` | `(value: string) => void` | — | Receives the picked value in the same format. |
| `mode` | `'date' \| 'datetime-local' \| 'time'` | `'date'` | What the picker picks. |
| `label` | `string` | — | Label (also the accessibility name). |
| `helperText` | `string` | — | Helper text. |
| `error` | `string` | — | Error message. |
| `min` | `string` | — | Lower bound, in the `value` format. |
| `max` | `string` | — | Upper bound, in the `value` format. |
| `disabled` | `boolean` | `false` | Disables the field. |
| `presentation` | `'automatic' \| 'compact' \| 'graphical' \| 'wheel'` | `'automatic'` | SwiftUI style (`datePickerStyle`). `automatic` is a compact field that opens a calendar. iOS-only extra. |
| `style` | `StyleProp<ViewStyle>` | — | Field style. |

!!! warning "Empty value"
    With `value=""` the picker shows a stable date (today, clamped to `min`/`max`) **without**
    calling `onChange` on mount. Tapping that same date does not fire `onChange`, because
    SwiftUI sees no change. If "today" is a valid answer, seed the state with today's date or
    offer a "Today" button.

Reversed bounds (`min > max`) are both ignored. Malformed or impossible values
(`2026-02-31`, `24:00`) count as empty.

!!! info "Web difference"
    There is no `mode="month"`: SwiftUI has no month-only picker. `className`/
    `wrapperClassName` become `style`, and `<input>` attributes (`name`, `ref`, `required`)
    do not exist.

## `ContextMenu`

The native iOS menu (`@expo/ui`) over any React Native element, with the web `ContextMenu`
API. A long press shows the system context menu with its lifted preview; `trigger="click"`
opens a pull-down menu with a tap (the `⋯` button case).

```tsx title="src/components/MessageRow.tsx"
import { View } from 'react-native';

import { ContextMenu, type ContextMenuItem } from 'tempest-react-native-sdk/ios';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function MessageRow() {
  const items: ContextMenuItem[] = [
    { label: 'Reply', systemImage: 'arrowshape.turn.up.left', onSelect: () => undefined },
    { label: 'Copy', systemImage: 'doc.on.doc', onSelect: () => undefined },
    { separator: true },
    { label: 'Delete', systemImage: 'trash', danger: true, onSelect: () => undefined },
  ];

  return (
    <ContextMenu items={items}>
      <View style={{ padding: 16 }}>
        <ThemedText>Long press for actions</ThemedText>
      </View>
    </ContextMenu>
  );
}
```

With a tap:

```tsx title="src/components/MoreButton.tsx"
import { Text } from 'react-native';

import { ContextMenu } from 'tempest-react-native-sdk/ios';

export function MoreButton() {
  return (
    <ContextMenu
      trigger="click"
      items={[
        { label: 'Edit', onSelect: () => undefined },
        { label: 'Archive', disabled: true },
      ]}>
      <Text>⋯</Text>
    </ContextMenu>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ContextMenuItem[]` | — | Menu entries (below). |
| `children` | `ReactElement` | — | The element that opens the menu. **A single element.** |
| `trigger` | `'contextmenu' \| 'click' \| 'both'` | `'contextmenu'` | `contextmenu` is the long press; `click`, a tap. `both` behaves like `click`, since the tap already reveals the same menu. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

`ContextMenuItem` is `{ separator: true }` or:

| Field | Type | Description |
| --- | --- | --- |
| `label` | `string` | Row text. |
| `onSelect` | `() => void` | Called when picked. |
| `disabled` | `boolean` | Disabled row. |
| `danger` | `boolean` | Becomes SwiftUI's `destructive` role (red text, as iOS shows deletions). |
| `systemImage` | `SFSymbol` | SF Symbol before the text, e.g. `trash`. iOS-only extra. |

!!! info "Web difference"
    Item `label` is a `string` (SwiftUI menu rows hold text only). `children` must be a
    single element, because SwiftUI hosts one React Native view. `longPressDelay` and
    `viewportMargin` do not exist: iOS owns the gesture timing and the menu placement.

## `NativeSheet`

The native iOS sheet (SwiftUI `.sheet` through `@expo/ui`'s `BottomSheet`), with detents,
the system grabber, swipe-to-dismiss and the native spring physics. Children are regular
React Native views. The API follows the `/ui` `BottomSheet`.

```tsx title="src/screens/FiltersSheet.tsx"
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { NativeSheet, type NativeSheetDetent } from 'tempest-react-native-sdk/ios';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

const DETENTS: NativeSheetDetent[] = [{ fraction: 0.3 }, 'medium', 'large'];

export function FiltersSheet() {
  const [open, setOpen] = useState(false);
  const [detent, setDetent] = useState<NativeSheetDetent>('medium');

  return (
    <View>
      <Button label="Filters" onPress={() => setOpen(true)} />
      <NativeSheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Filters"
        subtitle="Refine the list"
        headerRight={<Button size="sm" variant="ghost" label="Clear" onPress={() => undefined} />}
        footer={<Button label="Apply" onPress={() => setOpen(false)} />}
        detents={DETENTS}
        selectedDetent={detent}
        onDetentChange={setDetent}>
        <ScrollView>
          <ThemedText>Filter content</ThemedText>
        </ScrollView>
      </NativeSheet>
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `visible` | `boolean` | — | Whether the sheet is open. |
| `onClose` | `() => void` | — | Called when the user dismisses it (swipe down, tap outside). Update `visible` here. |
| `title` | `string` | — | Header title. |
| `subtitle` | `string` | — | Header subtitle. |
| `headerRight` | `ReactNode` | — | Action on the right of the header. |
| `footer` | `ReactNode` | — | Footer below the content. |
| `children` | `ReactNode` | — | Content. |
| `detents` | `NativeSheetDetent[]` | `['medium', 'large']` | Heights the sheet snaps to. Invalid entries are dropped. |
| `selectedDetent` | `NativeSheetDetent` | — | Current detent (controlled mode). Ignored when not in `detents`. |
| `onDetentChange` | `(detent: NativeSheetDetent) => void` | — | Called when the user drags to another detent. |
| `dragIndicator` | `'automatic' \| 'visible' \| 'hidden'` | `'visible'` | Grabber visibility. |
| `fitToContents` | `boolean` | `false` | Sizes the sheet to its content instead of `detents`. |
| `dismissible` | `boolean` | `true` | With `false`, swipe-to-dismiss is off. |
| `onDismissed` | `() => void` | — | Called after the dismiss animation finished and the content unmounted. |

A `NativeSheetDetent` is:

- `'medium'`: the system half-height detent;
- `'large'`: the system full-height detent;
- `{ fraction: number }`: a fraction of the screen height, in `(0, 1]`;
- `{ height: number }`: a fixed height in points, greater than `0`.

For a short confirmation, `fitToContents` sizes the sheet by its content:

```tsx title="src/components/ConfirmSheet.tsx"
import { View } from 'react-native';

import { NativeSheet } from 'tempest-react-native-sdk/ios';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function ConfirmSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <NativeSheet visible={visible} onClose={onClose} fitToContents dismissible={false} dragIndicator="hidden">
      <View style={{ padding: 24, gap: 12 }}>
        <ThemedText type="heading">Confirm payment?</ThemedText>
        <Button label="Confirm" onPress={onClose} />
      </View>
    </NativeSheet>
  );
}
```

!!! warning "No close button"
    Unlike the `/ui` `BottomSheet`, there is no `closeIcon`: the native sheet closes by
    gesture or when the app sets `visible` to `false`. With `dismissible={false}`, provide a
    button that closes it.

!!! info "Difference from `BottomSheet`"
    `maxHeight` is replaced by `detents`, and `scrollable` does not exist: put a `ScrollView`
    or `FlatList` in `children` and size the sheet with detents.

### With `BottomSheet` outside iOS

`NativeSheet` exists only on iOS. For the same screen on Android and the web, pick with
`Platform.OS` and fall back to the `BottomSheet` from `/animated`, which has the same shape:

```tsx
import { useState } from 'react';
import { Platform } from 'react-native';

import { BottomSheet } from 'tempest-react-native-sdk/animated';
import { NativeSheet, type NativeSheetDetent } from 'tempest-react-native-sdk/ios';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function DetailsSheet() {
  const [visible, setVisible] = useState(false);
  const [detent, setDetent] = useState<NativeSheetDetent>('medium');
  const close = () => setVisible(false);
  const body = <ThemedText>Order details</ThemedText>;

  return (
    <>
      <Button label="Details" onPress={() => setVisible(true)} />
      {Platform.OS === 'ios' ? (
        <NativeSheet
          visible={visible}
          onClose={close}
          title="Order #42"
          detents={['medium', 'large', { fraction: 0.25 }]}
          selectedDetent={detent}
          onDetentChange={setDetent}>
          {body}
        </NativeSheet>
      ) : (
        <BottomSheet visible={visible} onClose={close} title="Order #42">
          {body}
        </BottomSheet>
      )}
    </>
  );
}
```

### `normalizeDetents` and `DEFAULT_NATIVE_SHEET_DETENTS`

`normalizeDetents(detents?)` is the function `NativeSheet` uses to clean the `detents` prop:
it drops invalid entries (a fraction outside `(0, 1]`, a non-positive height), removes
duplicates keeping the order and, when nothing is left, returns
`DEFAULT_NATIVE_SHEET_DETENTS` (`['medium', 'large']`).

```tsx
import { normalizeDetents } from 'tempest-react-native-sdk/ios';

const detents = normalizeDetents([{ fraction: 1.5 }, 'medium', 'medium', { height: 0 }]);
```

Here `detents` is `['medium']`. Handy to validate a configuration that comes from outside
before saving the picked detent.

## Recap

- `/ios` brings SwiftUI controls (`DatePicker`, `Select`, `Switch`, `ContextMenu`),
  `NativeSheet`, Liquid Glass (`GlassSurface`, `useLiquidGlass`), `SFSymbol` and
  `triggerHaptic`.
- Install the four peers: `@expo/ui`, `expo-glass-effect`, `expo-haptics`, `expo-symbols`.
- Outside iOS: error in dev, `null` (or nothing) in production. Guard with `Platform.OS` or
  `.ios.tsx` files; see the [Platform contract](../advanced/platform-contract.md).
- The controls keep the web API (string values, `onChange` with the value), with iOS extras
  such as `presentation` and `systemImage`.
- The Android counterpart is in [Android (`/android`)](android.md).
