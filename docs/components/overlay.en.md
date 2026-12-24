# Overlays

Everything that shows **on top** of the screen: dialogs, side panels, bottom sheets,
menus, popovers, tooltips, toasts and the image viewer. Most of it comes from
`tempest-react-native-sdk/ui`:

```tsx
import { Modal, ToastProvider, useToast } from 'tempest-react-native-sdk/ui';
```

`/ui` needs no peer beyond the required ones. Three subpaths complete the page:

| Subpath | What it brings | Also install |
| --- | --- | --- |
| `tempest-react-native-sdk/animated` | Draggable `BottomSheet` and `Reveal` | `react-native-reanimated` `react-native-worklets` |
| `tempest-react-native-sdk/ios` | `NativeSheet` (SwiftUI sheet) and the native `ContextMenu` | `@expo/ui` `expo-glass-effect` `expo-haptics` `expo-symbols` |
| `tempest-react-native-sdk/android` | Material 3 snackbar and `ToastAndroid` | `@expo/ui` |

```bash
npx expo install react-native-reanimated react-native-worklets
npx expo install @expo/ui expo-glass-effect expo-haptics expo-symbols
```

!!! info "No portal"
    On the web, overlays go to a portal in `document.body`. In React Native, `Modal`,
    `Drawer`, `Popover`, `DropdownMenu`, `ContextMenu` and `Lightbox` are built on React
    Native's `Modal`, which already is a native window above the whole app. There is no
    `PortalHost` to mount, and the `portal` prop is accepted for parity only.

!!! warning "One dialog over another on iOS"
    UIKit does not present a second `Modal` from a controller that is already presenting.
    A `ConfirmDialog` mounted **next to** an open `Modal` simply does not show on iOS.
    Render the secondary dialog **inside** the first one's `children`. Details in
    [`ModalsProvider`](#modalsprovider-and-usemodals).

## `Modal`

A centered dialog over a dimmed backdrop, with a title, a scrollable body and a footer of
actions.

```tsx
import { useState } from 'react';

import { Button, Input, Modal } from 'tempest-react-native-sdk/ui';

export function EditNameModal() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <Button label="Edit name" onPress={() => setOpen(true)} />
      <Modal
        open={open}
        onClose={close}
        title="Edit name"
        closeLabel="Close"
        fullscreenOnMobile
        footer={<Button label="Save" onPress={close} />}>
        <Input label="Name" />
      </Modal>
    </>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` | — | Visible or not. |
| `onClose` | `() => void` | — | Called on close (button, backdrop, Android back, `Escape` on web). |
| `title` | `ReactNode` | — | Header. Text becomes a `Text`. |
| `children` | `ReactNode` | — | Body; scrolls when taller than the screen. |
| `footer` | `ReactNode` | — | Actions row under the body. |
| `size` | `'sm' \| 'md' \| 'lg' \| 'xl' \| '2xl' \| '3xl'` | `'md'` | Max width: 400, 560, 800, 1024, 1280, 1440. |
| `closeOnBackdrop` | `boolean` | `true` | Closes on a backdrop press. |
| `closeOnEsc` | `boolean` | `true` | Closes on `Escape` (web), Android back and the iOS dismiss gesture. |
| `hideCloseButton` | `boolean` | `false` | Hides the header X. |
| `fullscreen` | `boolean` | `false` | Fullscreen at every width. |
| `fullscreenOnMobile` | `boolean` | `false` | Fullscreen below 640dp. |
| `aria-label` | `string` | — | Accessible name when there is no text `title`. |
| `closeLabel` | `string` | `tempest.common.close` | Accessible name of the close button; wins over the catalog. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels. |
| `style` | `StyleProp<ViewStyle>` | — | Style of the dialog card. |
| `testID` | `string` | — | Test ID (the backdrop gets `<testID>-backdrop`). |

!!! tip "Accessibility"
    The native `Modal` isolates the screen reader (on iOS, `aria-modal` turns on
    `accessibilityViewIsModal`). On web, react-native-web traps focus in the dialog. The
    fade is skipped when the OS asks for reduced motion. In fullscreen, the content
    respects every safe-area inset, including the landscape notch.

!!! info "Difference from web"
    `closeOnEsc` also governs the Android back button and the iOS dismiss gesture,
    because on native the three are the same "leave the dialog" request. `closeLabel` and
    `locale` are native additions; the button name comes from the catalog key
    `tempest.common.close` (see [i18n](../modules/i18n.md#how-sdk-components-pick-their-language)).

## `Drawer`

A panel anchored to a screen edge. It slides in with `Animated` and the backdrop fades;
both are skipped under reduced motion.

```tsx
import { useState } from 'react';

import { Button, Checkbox, Drawer } from 'tempest-react-native-sdk/ui';

export function FiltersDrawer() {
  const [open, setOpen] = useState(false);
  const [available, setAvailable] = useState(false);

  return (
    <>
      <Button label="Filters" variant="secondary" onPress={() => setOpen(true)} />
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Filters"
        placement="right"
        mobilePlacement="bottom"
        showHandle
        footer={<Button label="Apply" onPress={() => setOpen(false)} />}>
        <Checkbox label="Available only" checked={available} onChange={setAvailable} />
      </Drawer>
    </>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` | — | Visible or not. |
| `onClose` | `() => void` | — | Called on close. |
| `placement` | `'right' \| 'left' \| 'top' \| 'bottom'` | `'right'` | Edge the panel slides from. |
| `mobilePlacement` | `DrawerPlacement` | — | Edge used below 768dp (`'bottom'` on phones). |
| `showHandle` | `boolean` | `false` | Drag pill on `top`/`bottom` (visual only). |
| `fitContent` | `boolean` | `false` | On `top`/`bottom`, the panel takes the height of its content (capped at `min(70vh, 480px)`, scrolling past it) instead of the fixed height. Native addition. |
| `title` | `ReactNode` | — | Header. |
| `footer` | `ReactNode` | — | Pinned footer. |
| `closeOnBackdrop` | `boolean` | `true` | Closes on a backdrop press. |
| `closeOnEsc` | `boolean` | `true` | Closes on `Escape` (web) and Android back. |
| `hideCloseButton` | `boolean` | `false` | Hides the X. |
| `closeLabel` | `string` | `tempest.common.close` | Accessible name of the close button; wins over the catalog. |
| `aria-label` | `string` | — | Accessible name of the panel when there is no text `title`. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels. |
| `style` | `StyleProp<ViewStyle>` | — | Panel style. |
| `testID` | `string` | — | Test ID. |

!!! tip "`Drawer` with `mobilePlacement=\"bottom\"` or `BottomSheet`?"
    The bottom `Drawer` does not drag: the pill is only visual. For a sheet the user drags
    down to close, use [`BottomSheet`](#bottomsheet) from `/animated` or, on iOS,
    [`NativeSheet`](#nativesheet-ios).

## `ConfirmDialog`

A quick confirmation prompt on a size `sm` `Modal`. Use `variant="danger"` for
destructive actions.

```tsx
import { useState } from 'react';

import { Button, ConfirmDialog } from 'tempest-react-native-sdk/ui';

async function deleteOrder(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 800));
}

export function DeleteOrderButton() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  return (
    <>
      <Button label="Delete" variant="ghost" onPress={() => setOpen(true)} />
      <ConfirmDialog
        open={open}
        title="Delete order?"
        description="This cannot be undone."
        variant="danger"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        loading={loading}
        onCancel={() => setOpen(false)}
        onConfirm={async () => {
          setLoading(true);
          await deleteOrder();
          setLoading(false);
          setOpen(false);
        }}
      />
    </>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` | — | Visible or not. |
| `title` | `ReactNode` | — | The question. |
| `description` | `ReactNode` | — | Detail, in the `Modal` body. |
| `confirmLabel` | `string` | `tempest.confirmDialog.confirm` ("Confirmar") | Confirm button label; wins over the catalog. |
| `cancelLabel` | `string` | `tempest.confirmDialog.cancel` ("Cancelar") | Cancel button label; wins over the catalog. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels (passed to the `Modal`). |
| `variant` | `'primary' \| 'danger'` | `'primary'` | Variant of the confirm button (`'danger'` is the `Button` `variant="danger"`). |
| `confirmIcon` | `ReactNode` | — | Icon before the confirm label. |
| `loading` | `boolean` | `false` | Confirmation in flight: the confirm button goes `loading` (spinner over the text), Cancel disabled and **no** way out calls `onCancel`. |
| `hideCancel` | `boolean` | `false` | One button only, for an "OK" notice. |
| `onConfirm` | `() => void \| Promise<void>` | — | Called on confirm. |
| `onCancel` | `() => void` | — | Called on cancel, backdrop, back or `Escape`. |

!!! warning "While `loading`, there is no way out"
    With `loading`, the backdrop, `Escape` and the Android back button are ignored and the
    X disappears. Cancelling mid-request would say "cancelled" with the request still
    running. Make sure `loading` goes back to `false` in the `catch` too. `ConfirmDialog`
    does not close by itself after `onConfirm`: close it yourself (`setOpen(false)`) when the
    promise settles.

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

For stacked dialogs or dialogs opened from outside the component, see
[`ModalsProvider` and `useModals`](#modalsprovider-and-usemodals).

## `ModalsProvider` and `useModals`

An **imperative** dialog API: open a content modal or a confirmation from anywhere,
without keeping `open` in state. Mount the provider once, near the root.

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

```tsx
import { Button, ThemedText, useModals } from 'tempest-react-native-sdk/ui';

async function archiveAll(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 800));
}

export function ArchiveActions() {
  const modals = useModals();

  return (
    <>
      <Button
        label="Archive all"
        onPress={() =>
          modals.confirm({
            title: 'Archive all?',
            message: 'Conversations leave the inbox.',
            confirmLabel: 'Archive',
            cancelLabel: 'Cancel',
            danger: true,
            onConfirm: archiveAll,
          })
        }
      />
      <Button
        label="About"
        variant="ghost"
        onPress={() => {
          const id = modals.open({
            title: 'About',
            size: 'sm',
            children: <ThemedText onPress={() => modals.close(id)}>Version 1.0. Tap to close.</ThemedText>,
          });
        }}
      />
    </>
  );
}
```

| `ModalsApi` method | Signature | Description |
| --- | --- | --- |
| `open` | `(options: OpenModalOptions) => string` | Pushes a content modal and returns its id. |
| `confirm` | `(options: ConfirmModalOptions) => string` | Pushes a `ConfirmDialog` and returns its id. |
| `close` | `(id: string) => void` | Removes one modal from the stack. |
| `closeAll` | `() => void` | Empties the stack. |

`OpenModalOptions`: `children` (required), `title`, `size` (`'md'`), `closeOnBackdrop`
(`true`), `closeOnEsc` (`true`), `hideCloseButton`, `onClose`.

`ConfirmModalOptions`: `message` (required), `title`, `confirmLabel` (catalog
default, "Confirmar"), `cancelLabel` ("Cancelar"), `danger`, `hideCancel`, `onConfirm`, `onCancel`. If
`onConfirm` returns a promise, the dialog stays `loading` until it settles.

!!! warning "`useModals` outside the provider throws"
    `useModals()` without a `ModalsProvider` above throws `MissingProviderError` (an `Error`,
    with `hook: 'useModals'`, `provider: 'ModalsProvider'` and the message
    `useModals must be used within a <ModalsProvider>`). The provider is **not**
    mounted by `TempestProvider` or `AppProviders`: mount it yourself.

!!! info "Nested stack"
    Each new entry is rendered **inside** the native window of the previous one, so the
    newest sits on top on Android, iOS and web, and back/`Escape` closes the top one first.
    Since the stack lives at the root, on iOS it cannot appear over a component
    `Modal`/`Drawer` that is already open: in there, render the dialog in its `children` or
    mount another `ModalsProvider` inside the dialog content.

## `Popover`

A lightweight panel anchored to a trigger. It opens on the trigger press and closes on an
outside press, back (Android) or `Escape` (web). When the requested side has no room, it
flips to the opposite one and is clamped inside the window.

```tsx
import { Button, Popover, ThemedText } from 'tempest-react-native-sdk/ui';

export function ShippingInfo() {
  return (
    <Popover trigger={<Button label="Shipping" variant="secondary" />} placement="bottom">
      <ThemedText>Free shipping on orders over $99.</ThemedText>
    </Popover>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `trigger` | `ReactElement` | — | Pressable element; receives `onPress`, `aria-expanded` and `aria-controls`. |
| `children` | `ReactNode` | — | Panel content. Text becomes a themed `Text`. |
| `placement` | `'top' \| 'bottom' \| 'left' \| 'right'` | `'bottom'` | Preferred side. |
| `open` / `onOpenChange` | `boolean` / `(open) => void` | — | Controlled mode. |
| `defaultOpen` | `boolean` | `false` | Initial state in uncontrolled mode. |
| `closeOnEsc` | `boolean` | `true` | Closes on `Escape` (web) and back (Android). |
| `closeOnOutsideClick` | `boolean` | `true` | Closes on a press outside the panel. |
| `portal` | `boolean` | — | Accepted for parity; the panel always floats in a `Modal`. |
| `style` | `StyleProp<ViewStyle>` | — | Panel style. |
| `testID` | `string` | — | Test ID. |

!!! info "Difference from web"
    The trigger receives `onPress`, not `onClick`. The trigger's own `onPress` is still
    called before the panel toggles.

## `Tooltip`

A short hint about an element. On Android and iOS it **opens on long press** and hides
1.5 s after the finger lifts; on web it opens on hover/focus after `openDelay`.

```tsx
import { Button, Tooltip } from 'tempest-react-native-sdk/ui';

export function CopyLinkButton() {
  return (
    <Tooltip content="Copies the page link">
      <Button label="Copy link" variant="ghost" />
    </Tooltip>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `content` | `ReactNode` | — | Content. Plain text recommended. |
| `children` | `ReactElement` | — | A single pressable element. |
| `placement` | `'top' \| 'bottom' \| 'left' \| 'right'` | `'top'` | Position relative to the trigger. |
| `disabled` | `boolean` | `false` | Turns the hint off without touching the trigger. |
| `openDelay` | `number` | `150` | Hover/focus delay (ms) on web. |
| `portal` | `boolean` | — | Accepted for parity; the bubble always renders in flow. |

!!! warning "Can be clipped by `overflow: hidden`"
    The bubble is absolutely positioned next to the trigger (a `Modal` would steal the
    hover on web), so an ancestor with `overflow: 'hidden'` clips it, and it is not moved
    back at the window edge. Do not put essential information only in a tooltip: on touch,
    few people discover the long press.

!!! tip "Accessibility"
    The `content` text also becomes the trigger's `accessibilityHint`, the native stand-in
    for `aria-describedby`. Screen readers read the hint without the long press.

`Tooltip` chains the child's own handlers, so the trigger's `onLongPress` keeps working.

## `DropdownMenu`

A menu of actions anchored to a button (an item's "⋯"). Actions close the menu; `checkbox`
entries keep it open so several can be toggled.

```tsx
import { useState } from 'react';

import { Button, DropdownMenu, Icon } from 'tempest-react-native-sdk/ui';

export function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  const [pinned, setPinned] = useState(false);

  return (
    <DropdownMenu
      trigger={<Button label="Actions" variant="ghost" leftIcon={<Icon name="ellipsis-vertical" size={18} />} />}
      placement="bottom-end"
      items={[
        { type: 'label', id: 'title', label: 'Order #42' },
        { type: 'item', id: 'edit', label: 'Edit', icon: <Icon name="pencil" size={18} />, onSelect: onEdit },
        { type: 'checkbox', id: 'pin', label: 'Pin to top', checked: pinned, onSelect: () => setPinned((v) => !v) },
        { type: 'separator', id: 'sep' },
        { type: 'item', id: 'delete', label: 'Delete', danger: true, onSelect: onDelete },
      ]}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `trigger` | `ReactElement` | — | Pressable element that opens the menu. |
| `items` | `DropdownMenuEntry[]` | — | `item`, `checkbox`, `separator` or `label` (all with an `id`). |
| `placement` | `'bottom-start' \| 'bottom-end' \| 'top-start' \| 'top-end'` | `'bottom-start'` | Position; flips vertically without room. |
| `portal` | `boolean` | — | Accepted for parity. |
| `style` | `StyleProp<ViewStyle>` | — | Menu style. |
| `testID` | `string` | — | Test ID. |

| Entry | Fields |
| --- | --- |
| `{ type: 'item' }` | `id`, `label`, `onSelect`, `icon?`, `danger?`, `disabled?` |
| `{ type: 'checkbox' }` | `id`, `label`, `checked`, `onSelect`, `icon?`, `disabled?` |
| `{ type: 'separator' }` | `id` |
| `{ type: 'label' }` | `id`, `label` |

Closes on an outside press, the back button (Android), Escape and Tab (web). On the web,
arrows, Home/End, Enter and Space navigate and activate.

## `ContextMenu`

A menu opened **at the touch point**: long press on Android/iOS, right click on web, or a
plain press with `trigger="click"`. It is the SDK's JS menu, looking the same on all three
platforms.

```tsx
import { ContextMenu, ThemedText, useToast } from 'tempest-react-native-sdk/ui';

export function MessageBubble({ text }: { text: string }) {
  const toast = useToast();

  return (
    <ContextMenu
      items={[
        { label: 'Reply', onSelect: () => toast.info('Replying') },
        { label: 'Copy', onSelect: () => toast.success('Copied') },
        { separator: true },
        { label: 'Delete', danger: true, onSelect: () => toast.warning('Deleted') },
      ]}>
      <ThemedText>{text}</ThemedText>
    </ContextMenu>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ContextMenuEntry[]` | — | `{ label, onSelect?, disabled?, danger? }` or `{ separator: true }` (the web shape), or `DropdownMenu` entries (`{ type, id, … }`). |
| `children` | `ReactNode` | — | The area that opens the menu. |
| `trigger` | `'contextmenu' \| 'click' \| 'both'` | `'contextmenu'` | Pointer gesture. Touch always gets the long press. |
| `longPressDelay` | `number` | `500` | Long-press hold (ms); `0` turns it off. |
| `viewportMargin` | `number` | `8` | Minimum gap to the window edge. |
| `openLabel` | `string` | `tempest.contextMenu.open` (`'Abrir menu'`) | Label of the `longpress` accessibility action that opens the menu. |
| `menuLabel` | `string` | `tempest.contextMenu.label` (`'Menu de contexto'`) | Accessible name of the open menu. |
| `locale` | `TempestLocale` | the `I18nProvider` locale, else `'pt-BR'` | Language of the two labels above. |
| `style` | `StyleProp<ViewStyle>` | — | Menu panel style. |
| `testID` | `string` | — | Test ID. |

!!! tip "Accessibility"
    A screen reader has no finger position: the component exposes the `longpress`
    accessibility action, which opens the menu right below the area. The long press that
    opens the menu consumes the gesture, so the area's `onPress` does not also fire.

!!! info "System menu on iOS"
    Want the native iOS menu, with the lifted preview and the system blur? Use the
    `ContextMenu` from `tempest-react-native-sdk/ios`. Same API, but `label` is a `string`,
    `children` is a single element and `longPressDelay`/`viewportMargin` do not exist (iOS
    owns timing and placement). It is iOS-only: pick it with `Platform.OS`.

!!! note "One list for both menus"
    `ContextMenu` takes `DropdownMenu` entries (`{ type: 'item' | 'checkbox' | 'separator' |
    'label', id, … }`) besides the web shape (`{ label }` / `{ separator: true }`), so the
    same list feeds the `⋮` button and the long press:

    ```tsx
    const actions: DropdownMenuEntry[] = [
      { type: 'item', id: 'copy', label: 'Copy', onSelect: copy },
      { type: 'separator', id: 's' },
      { type: 'item', id: 'del', label: 'Delete', danger: true, onSelect: remove },
    ];

    <DropdownMenu trigger={<Button label="⋮" />} items={actions} />
    <ContextMenu items={actions}>{row}</ContextMenu>
    ```

    A native addition: the web `ContextMenu` takes `ContextMenuItem` only.

## `ToastProvider` and `useToast`

Transient notifications that hide by themselves ("Saved", "Item removed"). The provider
draws the stack; the `useToast` hook returns the imperative API. Mount `ToastProvider` near
the root of the app.

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';
import { ToastProvider } from 'tempest-react-native-sdk/ui';

export default function RootLayout() {
  return (
    <ToastProvider position="bottom-center" defaultDuration={3000}>
      <Stack />
    </ToastProvider>
  );
}
```

```tsx
import { Button, useToast } from 'tempest-react-native-sdk/ui';

export function SaveWithToast({ saveOrder }: { saveOrder: () => Promise<void> }) {
  const toast = useToast();

  const save = async () => {
    const id = toast.show({ title: 'Saving…', duration: 0 });
    try {
      await saveOrder();
      toast.success('Order saved.', { id });
    } catch {
      toast.error('Could not save.', { id, title: 'Error' });
    }
  };

  return <Button label="Save" onPress={save} />;
}
```

Reusing the `id` of a toast already on screen **replaces** it in place (and restarts its
timer) instead of stacking another one — that is how "Saving…" above turns into "Order
saved.".

`ToastProvider`:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | The app. |
| `defaultDuration` | `number` | `4000` | Default time before hiding, in ms. |
| `position` | `'top-right' \| 'top-left' \| 'top-center' \| 'bottom-right' \| 'bottom-left' \| 'bottom-center'` | `'top-right'` | Where the stack appears, respecting the safe area. |
| `showAccentBorder` | `boolean` | `true` | 4px colored left stripe in the variant color (`<status>Solid`, as on the web; 3:1 or more on `surface`). With `false`, the left border matches the other sides (1px, `colors.border`). Native only. |

`useToast()` returns a `ToastApi`:

| Method | Signature | Description |
| --- | --- | --- |
| `show` | `(options: ToastOptions) => string` | Shows a toast and returns its `id`. |
| `success` / `error` / `warning` / `info` | `(description: string, options?) => string` | Shortcuts that fix `variant` and `description`. |
| `dismiss` | `(id: string) => void` | Removes the toast. |

`ToastOptions`:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `id` | `string` | generated | Reusing a visible `id` replaces the toast. |
| `title` | `string` | — | Title. |
| `description` | `string` | — | Text. |
| `variant` | `'success' \| 'warning' \| 'error' \| 'danger' \| 'info'` | `'info'` | Tone. `error` is the canonical name (the web one); `danger`, the name the other components use, is accepted as an alias. |
| `duration` | `number` | `defaultDuration` | In ms. `0` keeps it until `dismiss`. |
| `icon` | `ReactNode` | — | Decorative icon, clipped to 32 × 32. |
| `iconLabel` | `string` | — | Makes the icon `role="img"` with this name. |
| `align` | `'start' \| 'center'` | `'start'` | Text alignment; `center` for the short celebratory toast. |
| `showAccentBorder` | `boolean` | the provider's | Turns the colored stripe on or off for this toast only, over the `ToastProvider`'s `showAccentBorder`. |

```tsx
import { Text } from 'react-native';
import { Button, useToast } from 'tempest-react-native-sdk/ui';

export function Celebrate() {
  const toast = useToast();
  return (
    <Button
      label="Finish"
      onPress={() =>
        toast.show({ title: 'Goal reached!', variant: 'success', align: 'center', icon: <Text>🎉</Text> })
      }
    />
  );
}
```

A toast with no title, no description and no icon that renders something **is not
shown**: `toast.error('')` from an aborted request does not paint an empty box (the `id`
is still returned).

!!! tip "Already mounted by `AppProviders`"
    If the app uses `AppProviders` from `tempest-react-native-sdk`, it already mounts a
    `ToastProvider` at `bottom-center` and `useToast` works on every screen. With only
    `TempestProvider`, mount your own. Outside a provider, `useToast()` throws
    `MissingProviderError` (from `tempest-react-native-sdk/ui`), with `hook: 'useToast'`,
    `provider: 'ToastProvider'` and the message `useToast must be used inside a <ToastProvider>`.
    On the web it is a plain `Error` with the same message.

    Every hook that needs a provider throws the same class, each with the message it already
    had: `useModals`, `useI18n`, `useDataProvider`, `useUserPreferences`,
    `useFeatureFlag`/`useFlagValue`, `useQueryClient`, `useMaterialSnackbar` and a
    `ToggleGroupItem` outside a `ToggleGroup`. Each of their subpaths exports it
    (`tempest-react-native-sdk`, `/ui`, `/i18n`, `/data`, `/feature-flags`, `/hooks`,
    `/query`, `/android`), so an error boundary can test
    `error instanceof MissingProviderError` and read `error.provider`.

    The mounted `ToastProvider` takes its props from the `toast` prop of `AppProviders`
    (`position` stays `bottom-center` unless you pass another). To drop the colored
    stripe from every toast in the app:

    ```tsx
    <AppProviders toast={{ showAccentBorder: false }}>
      <Stack />
    </AppProviders>
    ```

!!! warning "Toast behind a `Modal` (Android and iOS)"
    React Native's `Modal` is a separate native window; toasts shown while a
    `Modal`/`Drawer` is open appear **behind** it. Show the toast after closing the
    dialog, or mount a second `ToastProvider` inside the dialog content.

## `Lightbox`

A fullscreen image viewer: counter, close, previous/next, thumbnails and captions, drawn
with `expo-image`. Swiping sideways navigates on every platform; neighbours are
prefetched.

```tsx
import { useState } from 'react';
import { Pressable } from 'react-native';

import { Image, Lightbox, type LightboxItem } from 'tempest-react-native-sdk/ui';

const PHOTOS: LightboxItem[] = [
  { src: 'https://picsum.photos/id/10/1200/800', alt: 'Forest', caption: 'North trail' },
  { src: 'https://picsum.photos/id/20/1200/800', alt: 'Desk' },
];

export function Gallery() {
  const [index, setIndex] = useState<number | null>(null);

  return (
    <>
      {PHOTOS.map((photo, i) => (
        <Pressable key={photo.src} onPress={() => setIndex(i)}>
          <Image src={photo.src} alt={photo.alt} style={{ width: 120, height: 80 }} />
        </Pressable>
      ))}
      <Lightbox
        items={PHOTOS}
        open={index !== null}
        index={index ?? 0}
        onIndexChange={setIndex}
        onClose={() => setIndex(null)}
        closeLabel="Close"
        previousLabel="Previous image"
        nextLabel="Next image"
      />
    </>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `LightboxItem[]` | — | `src`, `alt` (required), `caption?`, `thumbnail?`. |
| `open` | `boolean` | — | Visible or not. |
| `onClose` | `() => void` | — | Called on close. |
| `index` | `number` | `0` | Image shown. |
| `onIndexChange` | `(index: number) => void` | — | When passed, makes the index controlled. |
| `showThumbnails` | `boolean` | `true` with more than 1 item | Thumbnail strip. |
| `showCounter` | `boolean` | `true` | `3 / 12` counter. |
| `loop` | `boolean` | `true` | Wraps around at the ends. |
| `closeLabel` / `previousLabel` / `nextLabel` | `string` | `tempest.common.close` / `tempest.lightbox.previous` / `tempest.lightbox.next` | Accessible names; win over the catalog. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels. |
| `style` | `StyleProp<ViewStyle>` | — | Root style. |

!!! tip "`alt` is required"
    A gallery of unlabelled images is unusable with a screen reader, so `alt` is required
    by the type.

## `BottomSheet`

A **draggable** bottom sheet from `tempest-react-native-sdk/animated`: dragging the handle
down closes it, the backdrop fades and the animation runs on the UI thread with
Reanimated.

```tsx
import { useState } from 'react';

import { BottomSheet } from 'tempest-react-native-sdk/animated';
import { Button, ListTile } from 'tempest-react-native-sdk/ui';

export function ShareSheet() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <Button label="Share" onPress={() => setOpen(true)} />
      <BottomSheet
        open={open}
        onClose={close}
        title="Share"
        subtitle="Pick a destination"
        scrollable
        maxHeight="70%">
        <ListTile title="Copy link" onPress={close} />
        <ListTile title="Send by email" onPress={close} />
      </BottomSheet>
    </>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` | — | Visible or not (same name as `Modal` and `Drawer`). |
| `visible` | `boolean` | — | **Deprecated**: old name of `open`, still accepted; `open` wins when both are set. |
| `onClose` | `() => void` | — | Called on drag down, backdrop, X and Android back. |
| `title` / `subtitle` | `string` | — | Header. |
| `children` | `ReactNode` | — | Content. |
| `footer` | `ReactNode` | — | Pinned footer. |
| `headerRight` | `ReactNode` | — | Actions before the X. |
| `closeIcon` | `ReactNode` | `×` | Replaces the close icon. |
| `scrollable` | `boolean` | `false` | Body inside a `ScrollView`. |
| `maxHeight` | `number \| \`${number}%\`` | — | Maximum sheet height. |
| `closeLabel` | `string` | `tempest.common.close` | Accessible name of the X; wins over the catalog. |
| `backdropLabel` | `string` | `tempest.bottomSheet.backdrop` ("Close sheet") | Accessible name of the backdrop that dismisses the sheet. |
| `aria-label` | `string` | — | Accessible name of the sheet when there is no `title`. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels. |
| `testID` | `string` | — | Test ID of the sheet. |

On iOS and Android the sheet is a `role="dialog"` with `aria-modal` (iOS
`accessibilityViewIsModal`), named by `title` or `aria-label`; on web react-native-web's
`Modal` host takes the dialog role and receives the name.

!!! warning "`/animated` peers"
    Importing from `/animated` requires `react-native-reanimated` and
    `react-native-worklets` installed (plus Reanimated's Babel plugin, which
    `babel-preset-expo` already enables). Without them, the import breaks the bundle.
    `/ui` does not depend on them.

!!! info "`open`, not `visible`"
    `BottomSheet` opens with `open`, like `Modal` and `Drawer`. The old `visible` keeps
    working, marked `@deprecated`. Its close labels come from the catalog or from
    `closeLabel` / `backdropLabel`; see
    [i18n](../modules/i18n.md#how-sdk-components-pick-their-language).

## `NativeSheet` (iOS)

The **native** iOS sheet (SwiftUI `.sheet` through `@expo/ui`), with detents and the same
shape as `BottomSheet`. iOS only: pick it with `Platform.OS`. Full reference in
[iOS → `NativeSheet`](../modules/ios.md#nativesheet).

## Android snackbar and toast

`tempest-react-native-sdk/android` brings the **Material 3** snackbar
(`MaterialSnackbarProvider` and `useMaterialSnackbar`) and the system `ToastAndroid`
(`showAndroidToast`). Full reference in
[Android → Snackbar and toast](../modules/android.md#snackbar-and-toast).

## `Reveal`

Not an overlay, but it lives in `/animated` next to `BottomSheet`: it animates the content
**entrance** (a fade with a 24dp travel or a 0.95 scale) with a Reanimated `Keyframe` on
the UI thread.

```tsx
import { FlatList } from 'react-native';

import { Reveal } from 'tempest-react-native-sdk/animated';
import { Card, ThemedText } from 'tempest-react-native-sdk/ui';

const STEPS = [
  { id: '1', title: 'Discovery' },
  { id: '2', title: 'Proposal' },
  { id: '3', title: 'Delivery' },
];

export function StepsList() {
  return (
    <FlatList
      data={STEPS}
      keyExtractor={(step) => step.id}
      renderItem={({ item, index }) => (
        <Reveal variant="up" delay={index * 80}>
          <Card>
            <ThemedText type="subtitle">{item.title}</ThemedText>
          </Card>
        </Reveal>
      )}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'fade' \| 'up' \| 'down' \| 'left' \| 'right' \| 'scale'` | `'up'` | Entrance kind. |
| `delay` | `number` | `0` | Delay (ms). Use `index * 80` to stagger. |
| `duration` | `number` | `420` | Duration (ms). |
| `once` / `threshold` / `rootMargin` / `as` | — | — | Accepted for parity; no effect on native. |

It also accepts every `ViewProps`.

!!! info "Difference from web"
    React Native has no `IntersectionObserver`: the entrance plays when the element
    **mounts**. In a `FlatList` items mount as they scroll in, which gives the
    reveal-on-scroll effect; in a `ScrollView` everything mounts at once. Under the OS
    reduced-motion setting no animation is attached.

## Not available on native

| Web | On native |
| --- | --- |
| `Portal` | Not applicable: overlays use the native `Modal`. |
| `HoverCard` | Not applicable: there is no hover on touch screens. Use `Popover`. |
| `ClickOutside` / `useClickOutside` | Not applicable: use `Popover`/`Modal` with close on backdrop. |
| `useFocusTrap` / `useScrollLock` | The native `Modal` already isolates focus and scrolling. |

## Recap

- `Modal`, `Drawer`, `ConfirmDialog` and `Lightbox` are native windows: no portal, with
  Android back and web `Escape` calling `onClose`.
- On iOS, a secondary dialog goes **inside** the first one.
- `useModals` and `useToast` are imperative APIs; only `ToastProvider` comes mounted (via
  `AppProviders`).
- `Popover`, `Tooltip`, `DropdownMenu` and `ContextMenu` cover menus and hints; on touch,
  the tooltip is a long press.
- `/animated` brings the draggable `BottomSheet` and `Reveal`; `/ios` the `NativeSheet` and
  the system menu; `/android` the Material 3 snackbar. The last two are single-platform.
