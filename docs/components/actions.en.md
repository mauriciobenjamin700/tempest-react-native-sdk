# Actions

**Action** components are where the user triggers something: pressing a button, picking
from a menu, confirming before deleting. This page gathers the direct trigger (`Button`,
`FloatingActionButton`, `CopyButton`), the stateful buttons (`Toggle`, `ToggleGroup`,
`SegmentedControl`), the action menus (`DropdownMenu`, `ContextMenu`) and what surrounds an
action: an anchored panel (`Popover`), a hint (`Tooltip`) and the confirmation before
something destructive (`ConfirmDialog`).

```tsx
import { Button, ConfirmDialog, DropdownMenu } from 'tempest-react-native-sdk/ui';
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
      <Button label="New task" leftIcon={<Icon name="plus" size={16} />} size="lg" />
      <Button label="Unavailable" disabled />
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | — | Button text and accessible name (required). |
| `variant` | `'primary' \| 'secondary' \| 'ghost'` | `'primary'` | Visual weight. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Height and padding. |
| `leftIcon` | `ReactNode` | — | Icon before the text. |
| `disabled` | `boolean` | `false` | Blocks and dims; announced as unavailable. |
| `style` | `StyleProp<ViewStyle>` | — | Button style. |
| ... | `PressableProps` | — | `onPress`, `onLongPress`, `testID`, `aria-*`... |

!!! info "Difference from the web"
    The native `Button` is smaller than the web one: three variants and three sizes only,
    and no `loading`, `rightIcon`, `fullWidth`, `iconOnly`, `pill`, `href` nor the
    `danger`/`success`/`outline`/`link` variants. To navigate, call `router.push` in
    `onPress`; for full width, `style={{ alignSelf: 'stretch' }}`.

### Async submit without double taps

Without `loading`, disable the button yourself while the request runs — that is what stops
two requests from repeated taps:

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
  return (
    <Button
      label={saving ? 'Saving...' : 'Save'}
      disabled={saving}
      aria-busy={saving || undefined}
      onPress={save}
    />
  );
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
    (or `accessibilityLabel`) describing the action.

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
| `value` | `string` | — | Copied text (required). |
| `timeout` | `number` | `2000` | How long the "copied" state lasts, in ms. |
| `children` | `ReactNode` | `locale` label | Custom label, in both states. |
| `locale` | `'pt-BR' \| 'en'` | `'en'` | Language of the default label (`Copy`/`Copied` or `Copiar`/`Copiado`). |
| `onCopied` | `() => void` | — | After a successful copy. |

!!! warning "The default is English"
    Without `children`, the default label is `Copy`, even under a Portuguese
    `I18nProvider`. Pass `locale="pt-BR"` in a Portuguese app.

!!! info "Silent failure"
    If the write fails (on the web, outside a secure context or without permission), the
    button simply never enters the "copied" state and `onCopied` is not called.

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

Switches between views of the same screen (list, board, calendar). It is generic on the
value type, so TypeScript checks the options.

```tsx
import { useState } from 'react';
import { SegmentedControl } from 'tempest-react-native-sdk/ui';

type View3 = 'list' | 'board' | 'calendar';

export function ViewSwitcher() {
  const [view, setView] = useState<View3>('list');
  return (
    <SegmentedControl<View3>
      value={view}
      onChange={setView}
      options={[
        { value: 'list', label: 'List' },
        { value: 'board', label: 'Board' },
        { value: 'calendar', label: 'Calendar' },
      ]}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `{ value: T; label: string; icon?: ReactNode }[]` | — | Segments. |
| `value` | `T` | — | Active segment (controlled). |
| `onChange` | `(value: T) => void` | — | When a segment is pressed. |
| `disabled` | `boolean` | `false` | Disables the whole control. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

Exposed as a `tablist`, each segment a `tab` with `selected` on the active one. There is no
per-segment `disabled`.

!!! info "Difference from the web"
    `SegmentedControl` is a native-only component (the web uses `ToggleGroup` or `Tabs`).
    On iOS, the `/ios` `Select` with `presentation="segmented"` gives the system segmented
    control.

## `DropdownMenu`

A list of secondary actions anchored to a trigger — the "⋯" of a row. Choosing an item runs
`onSelect` and closes; a `checkbox` entry runs `onSelect` and **stays open**, so two options
can be toggled in a row.

```tsx
import { useState } from 'react';
import { Button, DropdownMenu, Icon } from 'tempest-react-native-sdk/ui';

export function RowActions() {
  const [archived, setArchived] = useState(false);
  return (
    <DropdownMenu
      trigger={<Button label="Actions" variant="secondary" />}
      placement="bottom-end"
      items={[
        { type: 'label', id: 'title', label: 'Order #123' },
        { type: 'item', id: 'edit', label: 'Edit', icon: <Icon name="pencil" size={16} />, onSelect: () => console.log('edit') },
        { type: 'checkbox', id: 'archived', label: 'Archived', checked: archived, onSelect: () => setArchived((v) => !v) },
        { type: 'separator', id: 'sep' },
        { type: 'item', id: 'delete', label: 'Delete', danger: true, onSelect: () => console.log('delete') },
      ]}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `trigger` | `ReactElement` | — | Element that opens the menu; receives `onPress`. |
| `items` | `DropdownMenuEntry[]` | — | Entries (see below). |
| `placement` | `'bottom-start' \| 'bottom-end' \| 'top-start' \| 'top-end'` | `'bottom-start'` | Position; flips vertically when there is no room. |
| `portal` | `boolean` | — | Parity only; the menu always floats in a `Modal`. |

| Entry | Fields |
| --- | --- |
| `{ type: 'item' }` | `id`, `label`, `onSelect`, `icon?`, `danger?`, `disabled?` |
| `{ type: 'checkbox' }` | `id`, `label`, `checked`, `onSelect`, `icon?`, `disabled?` |
| `{ type: 'separator' }` | `id` |
| `{ type: 'label' }` | `id`, `label` |

Closes on an outside press, the back button (Android), Escape and Tab (web). On the web,
arrows, Home/End, Enter and Space navigate and activate.

## `ContextMenu`

Menu opened at the touch point: **long press** on phones, right click on the web. Use it for
actions on an item (a message, a photo) without a visible button.

```tsx
import { ContextMenu, ThemedText } from 'tempest-react-native-sdk/ui';

export function MessageWithMenu() {
  return (
    <ContextMenu
      items={[
        { label: 'Reply', onSelect: () => console.log('reply') },
        { label: 'Copy text', onSelect: () => console.log('copy') },
        { separator: true },
        { label: 'Delete', danger: true, onSelect: () => console.log('delete') },
      ]}>
      <ThemedText>Long-press this message</ThemedText>
    </ContextMenu>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ContextMenuItem[]` | — | `{ label, onSelect?, disabled?, danger? }` or `{ separator: true }`. |
| `children` | `ReactNode` | — | Area that opens the menu. |
| `trigger` | `'contextmenu' \| 'click' \| 'both'` | `'contextmenu'` | Pointer gesture; touch always uses the long press. |
| `longPressDelay` | `number` | `500` | Long-press time, in ms; `0` turns it off. |
| `viewportMargin` | `number` | `8` | Minimum distance from the window edge, in px. |

!!! info "Accessibility"
    Screen readers have no "touch point": `ContextMenu` exposes the `longpress`
    accessibility action, which opens the menu right below the trigger.

!!! tip "System menu on iOS"
    The `/ui` `ContextMenu` is drawn in JS. For the iOS context menu with its lifted
    preview, use the `ContextMenu` from `tempest-react-native-sdk/ios` (same `items` API).

!!! note "Two item shapes"
    `DropdownMenu` uses entries with `type` and `id`; `ContextMenu` uses `{ label }` and
    `{ separator: true }`, as on the web. The same list cannot be reused for both.

## `Popover`

Floating panel with free content anchored to a trigger — quick filters, longer help. It
flips to the other side when there is no room and always stays inside the window.

```tsx
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Popover, Switch } from 'tempest-react-native-sdk/ui';

export function FiltersPopover() {
  const [open, setOpen] = useState(false);
  return (
    <Popover trigger={<Button label="Filters" variant="secondary" />} open={open} onOpenChange={setOpen} placement="bottom">
      <View style={{ gap: 8 }}>
        <Switch label="Pending only" />
        <Button label="Apply" size="sm" onPress={() => setOpen(false)} />
      </View>
    </Popover>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `trigger` | `ReactElement` | — | Receives `onPress`, `aria-expanded` and `aria-controls`. |
| `children` | `ReactNode` | — | Panel content. |
| `placement` | `'top' \| 'bottom' \| 'left' \| 'right'` | `'bottom'` | Preferred side. |
| `open` / `defaultOpen` | `boolean` | — | Controlled / uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` | — | On open or close. |
| `closeOnEsc` | `boolean` | `true` | Closes on Escape (web) and back (Android). |
| `closeOnOutsideClick` | `boolean` | `true` | Closes on an outside press. |

## `Tooltip`

Short hint about a control: **long press** on phones, hover or focus on the web.

```tsx
import { Button, Tooltip } from 'tempest-react-native-sdk/ui';

export function HelpTooltip() {
  return (
    <Tooltip content="Copies the report's public link" placement="bottom">
      <Button label="Copy link" variant="ghost" />
    </Tooltip>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `content` | `ReactNode` | — | Hint text. |
| `children` | `ReactElement` | — | A single pressable element. |
| `placement` | `'top' \| 'bottom' \| 'left' \| 'right'` | `'top'` | Position. |
| `openDelay` | `number` | `150` | Hover/focus delay (web), in ms. |
| `disabled` | `boolean` | `false` | Turns the hint off without touching the trigger. |

!!! warning "Nothing critical in a tooltip"
    On phones, few people discover the long press. Never put in a tooltip something the user
    needs to finish the task.

!!! info "Difference from the web"
    The bubble renders in flow, not in a portal (`portal` is parity only). `Tooltip` chains
    the child's own handlers, so the trigger's `onLongPress` keeps working.

## `ConfirmDialog`

A confirmation question before an action, built on `Modal` (size `sm`). Use
`variant="danger"` for destructive actions.

```tsx
import { useState } from 'react';
import { Button, ConfirmDialog } from 'tempest-react-native-sdk/ui';

export function DeleteTask() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  async function remove() {
    setLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 800));
      setOpen(false);
    } finally {
      setLoading(false);
    }
  }
  return (
    <>
      <Button label="Delete task" onPress={() => setOpen(true)} />
      <ConfirmDialog
        open={open}
        title="Delete task?"
        description="This cannot be undone."
        variant="danger"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        loading={loading}
        onConfirm={remove}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` | — | Visible or not (controlled). |
| `title` | `ReactNode` | — | The question. |
| `description` | `ReactNode` | — | Detail below the title. |
| `confirmLabel` / `cancelLabel` | `string` | `'Confirmar'` / `'Cancelar'` | Button texts. |
| `variant` | `'primary' \| 'danger'` | `'primary'` | `'danger'` paints the confirm button with the danger token. |
| `confirmIcon` | `ReactNode` | — | Icon before the confirm text. |
| `loading` | `boolean` | `false` | Spinner on confirm and every way out blocked. |
| `hideCancel` | `boolean` | `false` | A single button, for a notice. |
| `onConfirm` | `() => void \| Promise<void>` | — | On confirm. |
| `onCancel` | `() => void` | — | On cancel, outside press, Escape or back. |

!!! warning "With `loading`, the dialog does not close"
    While `loading` is `true`, neither Cancel, an outside press, Escape nor the Android back
    button calls `onCancel`: cancelling midway would say "cancelled" with the request still
    running. Close the dialog yourself (`setOpen(false)`) when the promise settles —
    `ConfirmDialog` does not close by itself after `onConfirm`.

### Informational notice: a single button

```tsx
import { ConfirmDialog } from 'tempest-react-native-sdk/ui';

export function SessionExpired({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <ConfirmDialog
      open={open}
      title="Your session expired"
      description="Sign in again to continue."
      confirmLabel="OK"
      hideCancel
      onConfirm={onClose}
      onCancel={onClose}
    />
  );
}
```

For stacked dialogs or dialogs opened from outside the component, see `ModalsProvider` and
`useModals` in `/ui`.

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

- `Button` has no `loading`: disable it while submitting to avoid duplicate requests.
- Icon-only FABs and `Toggle`s need `aria-label`.
- Destructive actions go through `ConfirmDialog` with `variant="danger"`.
- Tooltips carry no critical information.

Related: [Data entry](inputs.md) · [Forms (`/forms`)](../modules/forms.md) ·
[Platform APIs](../tutorial/platform-apis.md).
