# Actions

**Action** components are where the user triggers something: pressing a button, picking
from a menu, confirming before deleting. This page gathers the direct trigger (`Button`,
`FloatingActionButton`, `CopyButton`) and the stateful buttons (`Toggle`, `ToggleGroup`,
`SegmentedControl`). The action menus (`DropdownMenu`, `ContextMenu`) and what surrounds an
action — an anchored panel (`Popover`), a hint (`Tooltip`) and the confirmation before
something destructive (`ConfirmDialog`) — are documented in [Overlays](overlay.md).

```tsx
import { Button, CopyButton, SegmentedControl } from 'tempest-react-native-sdk/ui';
```

`/ui` needs no optional peer; `CopyButton` uses `expo-clipboard`, one of the
[required peers](../installation.md). To collect data, see [Data entry](inputs.md).

!!! info "Difference from the web"
    Actions take `onPress` (not `onClick`) and `className` becomes `style`. Menus and
    popovers always float in a transparent `Modal`, so `portal` is accepted for parity only.
    On Android, the back button closes menus, popovers and dialogs.

## `Button`

The default trigger of any screen: submit a form, open a modal, navigate. The text goes in
`label` (required), not in `children`.

```tsx
import { View } from 'react-native';
import { Button, Icon } from 'tempest-react-native-sdk/ui';

export function ButtonVariants() {
  return (
    <View style={{ gap: 8 }}>
      <Button label="Save" onPress={() => console.log('save')} />
      <Button label="Cancel" variant="secondary" />
      <Button label="See more" variant="ghost" size="sm" />
      <Button label="Delete" variant="danger" leftIcon={<Icon name="trash" size={16} />} />
      <Button label="Next" rightIcon={<Icon name="chevron-right" size={16} />} fullWidth />
      <Button label="Unavailable" disabled />
    </View>
  );
}
```

The eight web variants and five sizes are here. `success`, `soft`, `outline` and `link`
complete `primary`, `secondary`, `ghost` and `danger`; `xs` and `xl` extend `sm`, `md` and
`lg` downwards and upwards:

!!! note "Contrast of the filled variants"
    `primary`, `danger` and `success` paint their fill with the theme's solid pair
    (`primarySolid` / `primaryOnSolid`, `dangerSolid` / `dangerOnSolid`,
    `successSolid` / `successOnSolid`), which clears 4.5:1 (WCAG AA) in light and dark, in
    the `themePresets` and in `createTheme(mode, { primary })`. In the dark theme the label
    of these buttons is the near-black `#1f0606`, as on the web. See
    [Theme and tokens](../modules/theme-tokens.md#solid-fill-with-text-on-top).

```tsx
import { View } from 'react-native';
import { useTheme } from 'tempest-react-native-sdk';
import { Button, Icon } from 'tempest-react-native-sdk/ui';

export function MoreButtons() {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      <Button label="Confirm" variant="success" size="xs" />
      <Button label="Filter" variant="soft" pill />
      <Button label="Edit" variant="outline" size="xl" />
      <Button label="See profile" variant="link" href="/profile" />
      <Button
        label="Close"
        variant="ghost"
        iconOnly
        leftIcon={<Icon name="x" size={16} color={theme.colors.accent} />}
        onPress={() => console.log('close')}
      />
      <Button label="Open site" variant="secondary" href="https://expo.dev" />
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | — | Button text and accessible name (required). |
| `variant` | `'primary' \| 'secondary' \| 'danger' \| 'success' \| 'ghost' \| 'soft' \| 'outline' \| 'link'` | `'primary'` | Visual weight; `danger` for destructive actions, `link` is text only with no horizontal padding. |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'` | `'md'` | Height and padding; `xs` uses the `caption` text, `xl` the default text. |
| `loading` | `boolean` | `false` | Spinner over the content, blocks presses and announces `busy`; the width and accessible name stay. |
| `disabled` | `boolean` | `false` | Blocks and dims; announced as unavailable. |
| `fullWidth` | `boolean` | `false` | Stretches across the parent's cross axis (`alignSelf: 'stretch'`). |
| `iconOnly` | `boolean` | `false` | Square showing only the icons. The `label` is not painted but becomes the accessible name (`aria-label`/`accessibilityLabel` win over it). At `xs` and `sm`, `hitSlop` brings the touch target to 44×44 without growing the drawing. |
| `pill` | `boolean` | `false` | Fully rounded corners. |
| `href` | `string` | — | Turns it into a link (`accessibilityRole="link"`): an app route (`/profile`) goes through Expo Router's `router.push`; `http:`, `https:`, `mailto:`, `tel:` and `sms:` go through `Linking.openURL`. `onPress` runs first and cancels with `event.preventDefault()`. Any other scheme (`javascript:`, a deep link) or a `//host` URL renders a disabled link. |
| `leftIcon` | `ReactNode` | — | Node before the text. React Native icons do not inherit the text color: pass the variant's color. |
| `rightIcon` | `ReactNode` | — | Node after the text. |
| `style` | `StyleProp<ViewStyle>` | — | Button style. |
| ... | `PressableProps` | — | `onPress`, `onLongPress`, `testID`, `aria-*`... |

!!! info "Difference from the web"
    The text goes in `label`, not in `children`. With `href` there is no `<a>`: the press
    calls Expo Router or `Linking`, so `target` and `rel` do not exist. Another app's deep
    link (`whatsapp:`) goes in an `onPress` calling `Linking.openURL`.

### Async submit without double taps

`loading` blocks the button while the request runs — that is what stops two requests from
repeated taps — and shows the spinner without swapping the text:

```tsx
import { useState } from 'react';
import { Button } from 'tempest-react-native-sdk/ui';

export function SaveButton() {
  const [saving, setSaving] = useState(false);
  async function save() {
    setSaving(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    } finally {
      setSaving(false);
    }
  }
  return <Button label="Save" loading={saving} onPress={save} />;
}
```

With [`/forms`](../modules/forms.md), use `form.formState.isSubmitting` instead of local
state.

## `FloatingActionButton`

The screen's main action, floating in a corner. With only `icon` it is round; with `label`
it becomes the extended pill. By default it sits in the bottom-right corner with
`position: 'absolute'` relative to its parent — render it as a direct child of the screen
container.

```tsx
import { View } from 'react-native';
import { FloatingActionButton, Icon, ThemedText } from 'tempest-react-native-sdk/ui';

export function TasksScreen() {
  return (
    <View style={{ flex: 1 }}>
      <ThemedText>Task list</ThemedText>
      <FloatingActionButton
        icon={<Icon name="plus" size={24} />}
        aria-label="New task"
        onPress={() => console.log('new')}
      />
    </View>
  );
}
```

```tsx
import { FloatingActionButton } from 'tempest-react-native-sdk/ui';

export function ExtendedFab() {
  return (
    <FloatingActionButton
      icon="+"
      label="New order"
      position="none"
      variant="surface"
      size="lg"
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | `ReactNode` | — | Icon (required). A string or emoji becomes a `Text`. |
| `label` | `ReactNode` | — | When present → extended FAB with text. |
| `position` | `'bottom-right' \| 'bottom-left' \| 'none'` | `'bottom-right'` | Corner, or `'none'` for inline. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Size. |
| `variant` | `'primary' \| 'surface'` | `'primary'` | Accent or surface color. |
| ... | `PressableProps` | — | `onPress`, `disabled`, `aria-label`... |

!!! warning "An icon-only FAB needs a name"
    Without `label`, the button has no text for the screen reader. Always pass `aria-label`
    (or `accessibilityLabel`) describing the action. The name is `aria-label`, else
    `accessibilityLabel`, else the text of `label`; with none of them the FAB warns with a
    `console.warn` (once per mount, development only).

!!! tip "Material variant on Android"
    `tempest-react-native-sdk/android` has `MaterialFloatingActionButton` (Material 3 via
    Jetpack Compose). The [Platform APIs](../tutorial/platform-apis.md) tutorial shows how to
    use the FAB on Android and a plain button elsewhere.

## `CopyButton`

Copies a text to the clipboard (`expo-clipboard`) and shows "copied" for `timeout`
milliseconds.

```tsx
import { View } from 'react-native';
import { CopyButton } from 'tempest-react-native-sdk/ui';

export function PixKey() {
  return (
    <View style={{ gap: 8 }}>
      <CopyButton value="00020126580014br.gov.bcb.pix" />
      <CopyButton value="ABC-123" timeout={3000} onCopied={() => console.log('copied')}>
        Copy coupon
      </CopyButton>
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | — | Text written to the clipboard. |
| `timeout` | `number` | `2000` | Duration (ms) of the "copied" state. |
| `children` | `ReactNode` | `'Copy'`/`'Copied'` | Fixed label in both states; without it, the text toggles. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the default label (`tempest.copyButton.copy` / `.copied`: "Copiar"/"Copiado", "Copy"/"Copied"). |
| `onCopied` | `() => void` | — | Called after a successful write. |
| `style` | `StyleProp<ViewStyle>` | — | Button style. |

It also accepts `PressableProps` (except `children` and `style`).

!!! warning "Web difference: the default is PT-BR"
    Without `locale` and `children`, the label follows the `I18nProvider` (the catalog can
    change `tempest.copyButton.copy` / `.copied`) and, with no provider, is "Copiar". On
    web, with no provider, it says "Copy". Up to the previous release native also started at
    `'en'`: pass `locale="en"` to keep the English text.

!!! info "Silent failure"
    If the write fails (on the web, outside a secure context or without permission), the
    button simply never enters the "copied" state and `onCopied` is not called. The timer is
    cleared on unmount.

## `Toggle`

A two-state button, like a checkbox that looks like a button. Controlled (`pressed` +
`onPressedChange`) or uncontrolled (`defaultPressed`).

```tsx
import { useState } from 'react';
import { Toggle } from 'tempest-react-native-sdk/ui';

export function BoldToggle() {
  const [bold, setBold] = useState(false);
  return (
    <Toggle pressed={bold} onPressedChange={setBold} aria-label="Bold" variant="outline">
      B
    </Toggle>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `pressed` / `defaultPressed` | `boolean` | — / `false` | Controlled / uncontrolled. |
| `onPressedChange` | `(pressed: boolean) => void` | — | Next state. |
| `variant` | `'default' \| 'outline'` | `'default'` | Style. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Size. |
| `disabled` | `boolean` | `false` | Blocks and dims. |
| `children` | `ReactNode` | — | Content; text becomes a themed `Text`. |

Announced as a toggle button on native and with `aria-pressed` on the web. Calling
`event.preventDefault()` inside `onPress` cancels the toggle.

## `ToggleGroup` / `ToggleGroupItem`

A set of toggles sharing the selection. With `type="single"` the value is a `string` (`''`
when nothing is selected); with `type="multiple"`, a `string[]`.

```tsx
import { useState } from 'react';
import { ToggleGroup, ToggleGroupItem } from 'tempest-react-native-sdk/ui';

export function AlignGroup() {
  const [align, setAlign] = useState<string | string[]>('left');
  return (
    <ToggleGroup type="single" value={align} onValueChange={setAlign} aria-label="Alignment">
      <ToggleGroupItem value="left">Left</ToggleGroupItem>
      <ToggleGroupItem value="center">Center</ToggleGroupItem>
      <ToggleGroupItem value="right">Right</ToggleGroupItem>
    </ToggleGroup>
  );
}
```

```tsx
import { ToggleGroup, ToggleGroupItem } from 'tempest-react-native-sdk/ui';

export function WeekdaysGroup() {
  return (
    <ToggleGroup type="multiple" defaultValue={['mon', 'wed']}>
      <ToggleGroupItem value="mon">Mon</ToggleGroupItem>
      <ToggleGroupItem value="wed">Wed</ToggleGroupItem>
      <ToggleGroupItem value="fri">Fri</ToggleGroupItem>
    </ToggleGroup>
  );
}
```

| Prop (`ToggleGroup`) | Type | Default | Description |
| --- | --- | --- | --- |
| `type` | `'single' \| 'multiple'` | `'single'` | Selection mode. |
| `value` / `defaultValue` | `string \| string[]` | — | Controlled / uncontrolled. |
| `onValueChange` | `(value: string \| string[]) => void` | — | Next value. |
| `disabled` | `boolean` | `false` | Disables every item (native addition). |

| Prop (`ToggleGroupItem`) | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | — | Identifies the item (required). |
| `disabled` | `boolean` | `false` | Disables this item. |
| `children` | `ReactNode` | — | Content. |

!!! tip "Typing `onValueChange`"
    The callback receives `string | string[]` in both modes. In `single` mode, keep the
    state as `string | string[]` (as above) or convert with `String(value)`.

!!! tip "Material chips on Android"
    `MaterialChipGroup` from `tempest-react-native-sdk/android` is the Material 3 take on
    `ToggleGroup`, with the same `type`, `value` and `onValueChange` idea but taking
    `options` instead of children.

## `SegmentedControl`

Switches between views of the same screen (list, board, calendar) — the iOS segmented
control, a horizontal strip of mutually exclusive options. It also works as the bottom bar
of `AppShell`. It is generic on the value type (`T extends string`), so TypeScript narrows
`value` and `onChange` to your options.

```tsx
import { useState } from 'react';
import { SegmentedControl } from 'tempest-react-native-sdk/ui';

type View3 = 'list' | 'board' | 'calendar';

export function ViewSwitcher() {
  const [view, setView] = useState<View3>('list');
  return (
    <SegmentedControl<View3>
      aria-label="View"
      value={view}
      onChange={setView}
      options={[
        { value: 'list', label: 'List' },
        { value: 'board', label: 'Board' },
        { value: 'calendar', label: 'Calendar', disabled: true },
      ]}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `SegmentedControlOption<T>[]` | — | Segments: `{ value: T; label: string; icon?: ReactNode; disabled?: boolean }`. |
| `value` | `T` | — | Active segment (controlled). |
| `onChange` | `(value: T) => void` | — | When a segment is pressed. |
| `aria-label` | `string` | — | Accessible name of the group. |
| `disabled` | `boolean` | `false` | Disables the whole control. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

Exposed as a `tablist` named by `aria-label`, each segment a `tab` with `selected` and
`disabled` states. A segment with `disabled: true` is dimmed and ignores presses; the
others stay active.

!!! info "Difference from the web"
    Same API as the web `SegmentedControl`, with `label` a `string` only (it names the tab),
    an extra whole-control `disabled`, and no `size`/`fullWidth`. On iOS, the `/ios`
    `Select` with `presentation="segmented"` gives the system segmented control.

## Menus, `Popover`, `Tooltip` and `ConfirmDialog`

What floats above the screen around an action lives in [Overlays](overlay.md), with the full
reference for each one:

- [`DropdownMenu`](overlay.md#dropdownmenu) — secondary actions anchored to a trigger (the "⋯").
- [`ContextMenu`](overlay.md#contextmenu) — menu at the long-press point (or right click on the web).
- [`Popover`](overlay.md#popover) — free-content panel anchored to a trigger.
- [`Tooltip`](overlay.md#tooltip) — short hint, never critical.
- [`ConfirmDialog`](overlay.md#confirmdialog) — confirmation before a destructive action.

## Outside `/ui`

| From the web | On native |
| --- | --- |
| `ShareButton`, `ShareActions` | `tempest-react-native-sdk/media` (system share sheet). |
| `InstallButton`, `InstallBanner`, `PostInstallPrompt` | Not applicable: the native app comes from the store. |
| `ButtonSlot` | Does not exist: use `Pressable` with the theme styles. |

## Recap

| Component | Use for | Trigger |
| --- | --- | --- |
| `Button` | Primary or secondary action | press |
| `FloatingActionButton` | Main floating action | press |
| `CopyButton` | Copy a text | press |
| `Toggle` | On/off that looks like a button | press |
| `ToggleGroup` | One or several options as buttons | press |
| `SegmentedControl` | Switch the screen's view | press |
| `DropdownMenu` | Secondary actions of an item | press on the trigger |
| `ContextMenu` | Actions on an item without a visible button | long press |
| `Popover` | Panel with free content | press on the trigger |
| `Tooltip` | Non-critical hint | long press / hover |
| `ConfirmDialog` | Confirm before running | — |

Key points:

- `loading` on `Button` blocks presses while submitting and avoids duplicate requests.
- An icon-only `Button` (`iconOnly`) uses `label` as its accessible name.
- Icon-only FABs and `Toggle`s need `aria-label`.
- Destructive actions go through `ConfirmDialog` with `variant="danger"`.
- Tooltips carry no critical information.

Related: [Data entry](inputs.md) · [Forms (`/forms`)](../modules/forms.md) ·
[Platform APIs](../tutorial/platform-apis.md).
