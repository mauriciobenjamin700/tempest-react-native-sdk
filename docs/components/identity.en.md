# Identity and micro

**Identity** components show _who_ or _what_ is on screen: the person behind an account
(`Avatar`, `AvatarGroup`), a recognizable block of content (`Card`), a filter token or
selected entity (`Tag`) and icons (`Icon`). They are small, high-frequency pieces — they
show up in lists, headers and feeds — so their consistency defines the app's "face".

```tsx
import { Avatar, AvatarGroup, Card, Icon, Tag } from 'tempest-react-native-sdk/ui';
import { IconProvider, registerIcons } from 'tempest-react-native-sdk/icons';
```

None of them needs an optional peer: `react-native-svg` and `@solar-icons/react-native`,
which `Icon` uses, are already required dependencies of the package (see
[Installation](../installation.md)).

## `Avatar`

Round user picture with an initials fallback. When `uri` is missing or the image fails to
load, the initials show instead; changing `uri` clears the failure and retries.

```tsx
import { Avatar, Stack } from 'tempest-react-native-sdk/ui';

const user = { name: 'Ana Souza', photo: 'https://example.com/ana.jpg' };

export function Identities() {
  return (
    <Stack direction="horizontal" gap={3} align="center">
      <Avatar uri={user.photo} name={user.name} size="lg" />
      <Avatar name="João da Silva" />
      <Avatar name="Bia" size="sm" />
      <Avatar />
    </Stack>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `uri` | `string` | — | Picture URL. Empty or failing shows the initials. |
| `name` | `string` | — | Person's name: drives the initials and the accessible name. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Avatar size. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |
| `testID` | `string` | — | Container ID; the image gets `<testID>-image`. |

The initials are the first letter of the first and last words of `name`
(`"João da Silva"` → `JS`; `"Bia"` → `B`). Without `name`, the avatar shows `?`.

!!! info "Web difference"
    The picture goes in `uri`, not `src`, and there is no `alt`: the accessible name is
    always `name` (or `"Avatar"` when blank). Sizes are only `sm`, `md` and `lg` (no `xs`
    or `xl`), and there is no `status` (online/busy) or `onClick` yet. For a pressable
    avatar, wrap it in a `Pressable` with `accessibilityRole="button"`.

!!! tip "One element for the screen reader"
    The container is a single `accessible` element with the image role, named after
    `name`. The screen reader focuses the whole avatar instead of spelling the initials.

## `AvatarGroup`

Overlapping row of avatars with a `+N` overflow chip: meeting participants, task
assignees, team members.

```tsx
import { AvatarGroup, type AvatarGroupItem } from 'tempest-react-native-sdk/ui';

const participants: AvatarGroupItem[] = [
  { name: 'Ana Souza', src: 'https://example.com/ana.jpg' },
  { name: 'Bruno Lima' },
  { name: 'Carla Dias' },
  { name: 'Davi Rocha' },
  { name: 'Eva Prado' },
];

export function Participants({ openList }: { openList: () => void }) {
  return (
    <AvatarGroup
      label="Meeting participants"
      items={participants}
      max={3}
      size="sm"
      onOverflowClick={openList}
      overflowLabel={(count) => `See ${count} more participants`}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `AvatarGroupItem[]` | — | Participants (`{ name: string; src?: string }`). |
| `max` | `number` | `4` | How many avatars show before `+N`. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Size of each avatar. |
| `label` | `string` | — | Accessible name of the group. |
| `onOverflowClick` | `() => void` | — | Turns `+N` into a button ("see all"). |
| `overflowLabel` | `(count: number) => string` | `` count => `Mais ${count}` `` | Accessible name of the `+N` chip. |
| `style` | `StyleProp<ViewStyle>` | — | Row style. |
| `testID` | `string` | — | Test ID. |

!!! warning "`src` here, `uri` on `Avatar`"
    Each `AvatarGroup` item uses `src` (as on the web), while the standalone `Avatar` uses
    `uri`. When mapping a user list, use the right name.

The row is a single `role="group"` named by `label`, and each avatar exposes its own
name: the screen reader hears one related group, not loose images. The `+N` chip carries
the remaining count, so the total is never hidden. Without `onOverflowClick`, the chip is
plain text and not focusable.

## `Card`

Block that groups related content: a list item, a dashboard panel, a summary.

```tsx
import { Card, ThemedText } from 'tempest-react-native-sdk/ui';

export function OrderSummary() {
  return (
    <Card variant="outlined" padding="lg">
      <ThemedText type="subtitle">Order #1234</ThemedText>
      <ThemedText themeColor="textSecondary">3 items · $89.90</ThemedText>
    </Card>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'elevated' \| 'subtle' \| 'outlined'` | `'elevated'` | Shadowed, soft background or bordered. |
| `padding` | `'none' \| 'sm' \| 'md' \| 'lg'` | `'md'` | Inner spacing from the theme tokens. |
| `children` | `ReactNode` | — | Content. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. Other `ViewProps` pass through. |

!!! info "Web difference"
    The native `Card` is a styled `View`. There is no `title` or `actions` yet (build the
    header with `ThemedText` and `Stack direction="horizontal"`), `elevation` becomes
    `variant`, `flush` becomes `padding="none"`, and there is no `interactive`/`onClick`:
    wrap the card in a `Pressable` to make it pressable.

## `Tag`

Removable chip for filter tokens, applied filters and selected entities. Unlike
[`Badge`](feedback.md#badge), which only shows status and cannot be removed.

```tsx
import { useState } from 'react';
import { Stack, Tag } from 'tempest-react-native-sdk/ui';

export function AppliedFilters() {
  const [cities, setCities] = useState(['São Paulo', 'Recife']);

  return (
    <Stack direction="horizontal" gap={2} wrap>
      {cities.map((city) => (
        <Tag
          key={city}
          variant="primary"
          size="sm"
          onRemove={() => setCities((current) => current.filter((c) => c !== city))}
          removeLabel={`Remove ${city}`}>
          {city}
        </Tag>
      ))}
      <Tag variant="info">{`Filters (${cities.length})`}</Tag>
    </Stack>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'neutral' \| 'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'` | `'neutral'` | Chip color. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Size. |
| `onRemove` | `() => void` | — | Shows the remove button and is called when it is pressed. |
| `removeLabel` | `string` | `'Remover'` | Accessible name of the remove button. |
| `children` | `ReactNode` | — | Content. Strings and numbers (including interpolation) become `Text`. |
| `style` | `StyleProp<ViewStyle>` | — | Chip style. Other `ViewProps` pass through. |

!!! tip "Give the remove button context"
    With several chips on screen, a screen reader user who hears "Remove" five times
    cannot tell the buttons apart. Pass a `removeLabel` with the item name, as in the
    example.

Long text wraps inside the chip instead of pushing the remove button out of the parent.
The `info` variant uses the theme accent colors, because the theme has no `info` color.

## `Icon`

Draws an icon by **lucide slug** — the same addressing as `tempest-react-sdk` — or by
component.

```tsx
import { Icon, Skeleton, Stack } from 'tempest-react-native-sdk/ui';
import { fromMaterialSymbol } from 'tempest-react-native-sdk/icons';

export function Icons({ category }: { category: { icon_code: string | null } }) {
  return (
    <Stack direction="horizontal" gap={3} align="center">
      <Icon name="search" size={18} />
      <Icon name="heart" color="#e11d48" accessibilityLabel="Favorite" />
      <Icon name="shopping_cart" />
      <Icon name={fromMaterialSymbol(category.icon_code, 'folder')} size={20} />
      <Icon name="rocket" fallback={<Skeleton variant="circle" width={24} />} />
    </Stack>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `IconName \| string` | — | Lucide slug. Built-ins autocomplete; any string is accepted. |
| `icon` | `IconComponent` | — | Component to draw, instead of `name` (exclusive). |
| `size` | `number` | provider, then `24` | Width and height. |
| `strokeWidth` | `number` | provider, then the set's | Stroke width. |
| `color` | `string` | theme `text` color | Glyph color. |
| `fallback` | `ReactNode` | nothing | Rendered when the slug resolves to nothing. |
| `normalize` | `boolean` | `true` | Cleans `name` before lookup (`shopping_cart`, `" Save"`, old aliases). |
| `accessibilityLabel` | `string` | — | Accessible name. Without it the icon is decorative and hidden. |
| `style` | `StyleProp<ViewStyle>` | — | Glyph style. |
| `testID` | `string` | — | Test ID. |

!!! info "Web difference: a smaller built-in set"
    On the web, `Icon` reaches all ~2000 lucide icons. Here, the slugs in `iconNames`
    (over 200, drawn with Solar glyphs) work with no setup; any other slug renders only
    once the app registers a component for it. An unknown slug renders `fallback` and
    warns **once** in development — it never throws. `size` is numeric only.

### Registering icons outside the set

Register components in the global registry with `registerIcons`, or for one subtree with
`<IconProvider registry>`. Any component that accepts `IconComponentProps` works: icons
from `@solar-icons/react-native` and `lucide-react-native` already do.

```tsx
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import {
  createIconRegistry,
  IconProvider,
  registerIcons,
  type IconComponentProps,
} from 'tempest-react-native-sdk/icons';
import { Icon } from 'tempest-react-native-sdk/ui';

function RocketIcon({ size = 24, color, ...rest }: IconComponentProps) {
  return (
    <Text style={{ fontSize: size, color }} {...rest}>
      🚀
    </Text>
  );
}

registerIcons({ rocket: RocketIcon });

const appIcons = createIconRegistry({ rocket: RocketIcon });

export function AppWithIcons({ children }: { children: ReactNode }) {
  return (
    <IconProvider registry={appIcons} size={20} strokeWidth={1.75}>
      {children}
    </IconProvider>
  );
}

export function ComponentIcon() {
  return <Icon icon={RocketIcon} accessibilityLabel="Launch" />;
}
```

`IconProvider`:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `registry` | `IconRegistry` | `{}` | Extra slugs for the subtree, looked up before the global registry. |
| `size` | `number` | — | Default size of the `Icon`s below. |
| `strokeWidth` | `number` | — | Default stroke of the `Icon`s below. |
| `children` | `ReactNode` | — | Subtree. |

!!! tip "A stable registry"
    Build the registry with `createIconRegistry` at module level, as in the example. A new
    object on every render recreates the context and re-renders every icon below it.

### Name utilities

All in `tempest-react-native-sdk/icons`:

| Function | What it does |
| --- | --- |
| `iconNames` | Sorted list of the built-in slugs. |
| `normalizeIconName(code)` | Trims, lowercases, turns `_` into `-` and resolves old aliases (`" Shopping_Cart"` → `shopping-cart`). |
| `resolveIconAlias(slug)` | Alias resolution only (`alert-circle` → `circle-exclamation-point`). |
| `isIconName(value)` | `true` when the slug draws something now (built in or registered with `registerIcons`). |
| `validateIconName(value, message?)` | For forms: `undefined` when valid (empty counts as valid), otherwise the message (`DEFAULT_ICON_PICKER_MESSAGE`). |
| `fromMaterialSymbol(code, fallback?)` | Turns a Material Symbols name (common in APIs) into a lucide slug; unknown becomes `fallback` (`MATERIAL_SYMBOL_FALLBACK`). |
| `useIcon(slug)` | Hook returning the slug's component (or `undefined`), re-rendering after `registerIcons`. |

!!! info "Loading functions exist for parity only"
    `loadIcon`, `preloadIcons` and `subscribeToIconErrors` keep the web API, where icons
    come from the network. On native everything is bundled: the first two resolve at once
    and the third never fires. `iconStatus(slug)` only answers `'ready'` or `'missing'`.

## Not available on native

| Web | On native |
| --- | --- |
| `Kbd` | Not applicable: physical keyboard shortcuts are not part of mobile. |
| `Avatar` `status` / `onClick` | Not yet; use a `Badge` next to it and a `Pressable` around it. |
| `Card` `title` / `actions` / `interactive` | Build the header with `ThemedText` and `Stack` inside the `Card`; wrap it in a `Pressable` to press it. |

## Recap

- `Avatar` takes `uri` + `name`; initials are the fallback and the name is the accessible
  label.
- `AvatarGroup` stacks avatars (`items` with `src`), collapses into `+N` after `max` and
  becomes a button with `onOverflowClick`.
- `Card` is a container with `variant` and `padding`; you build title and actions inside.
- `Tag` is the removable chip: `onRemove` + a `removeLabel` with context.
- `Icon` uses lucide slugs; the built-in set is smaller than the web's, and the rest comes
  in through `registerIcons` or `<IconProvider registry>`.
