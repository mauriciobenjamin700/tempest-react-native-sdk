# Identity and micro

**Identity** components show _who_ or _what_ is on screen: the person behind an account
(`Avatar`, `AvatarGroup`), a recognizable block of content (`Card`), a filter token or
selected entity (`Tag`) and icons (`Icon`). They are small, high-frequency pieces — they
show up in lists, headers and feeds — so their consistency defines the app's "face".

```tsx
import { Avatar, AvatarGroup, Card, Icon, Tag } from 'tempest-react-native-sdk/ui';
```

None of them needs an optional peer: `react-native-svg` and `@solar-icons/react-native`,
which `Icon` uses, are already required dependencies of the package (see
[Installation](../installation.md)).

## `Avatar`

Round user picture with an initials fallback. When `src` is missing or the image fails to
load, the initials show instead; changing `src` clears the failure and retries.

```tsx
import { Avatar, Stack } from 'tempest-react-native-sdk/ui';

const user = { name: 'Ana Souza', photo: 'https://example.com/ana.jpg' };

export function Identities() {
  return (
    <Stack direction="horizontal" gap={3} align="center">
      <Avatar src={user.photo} name={user.name} size="xl" status="online" />
      <Avatar name="João da Silva" onPress={() => console.log('profile')} />
      <Avatar name="Bia" size="sm" status="busy" />
      <Avatar size="xs" />
    </Stack>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `string` | — | Picture URL. Empty or failing shows the initials. |
| `uri` | `string` | — | **Deprecated**: old name of `src`, still accepted; `src` wins. |
| `name` | `string` | — | Person's name: drives the initials and the accessible name. |
| `alt` | `string` | — | Accessible name; wins over `name`. |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'` | `'md'` | Diameter: 24, 32, 44, 64 or 80dp. |
| `status` | `'online' \| 'offline' \| 'busy'` | — | Corner presence dot (success, muted, danger). |
| `onPress` | `() => void` | — | Makes the avatar a button. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |
| `testID` | `string` | — | Container ID; the image gets `<testID>-image` and the dot `<testID>-status`. |

The initials are the first letter of the first and last words of `name`
(`"João da Silva"` → `JS`; `"Bia"` → `B`). Without `name`, the avatar shows `?`.

!!! info "Web difference"
    Same API as the web (`src`, `alt`, `name`, `size`, `status`), with `onClick` →
    `onPress`. `md` and `lg` keep the native 44/64dp (40/56 on the web). The `status` dot
    is hidden from screen readers, as on the web: if presence matters, say it in `alt`.

!!! tip "One element for the screen reader"
    The container is a single `accessible` element with the image role (button, with
    `onPress`), named after `alt` or `name`. The screen reader focuses the whole avatar instead of spelling the initials.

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
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'` | `'md'` | Size of each avatar. |
| `label` | `string` | — | Accessible name of the group. |
| `onOverflowClick` | `() => void` | — | Turns `+N` into a button ("see all"). |
| `overflowLabel` | `(count: number) => string` | `` count => `Mais ${count}` `` | Accessible name of the `+N` chip. |
| `style` | `StyleProp<ViewStyle>` | — | Row style. |
| `testID` | `string` | — | Test ID. |

Each item uses `src`, the same name as the standalone `Avatar` and the web.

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
| `title` | `ReactNode` | — | Header title; text becomes a `Text` with the `header` role. |
| `actions` | `ReactNode` | — | Actions on the title's row, at the end; they wrap under a long title. |
| `footer` | `ReactNode` | — | Actions row at the bottom, aligned to the end. |
| `children` | `ReactNode` | — | Content. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. Other `ViewProps` pass through. |

With `title`, `actions` or `footer`, the card gets a header and/or footer separated by
divider lines, and `padding` moves into each section (header, body, footer) so the lines
run edge to edge, as on the web.

```tsx
import { Button, Card, ThemedText } from 'tempest-react-native-sdk/ui';

export function RecentOrders() {
  return (
    <Card
      title="Recent orders"
      actions={<Button label="See all" variant="ghost" size="sm" />}
      footer={<Button label="New order" size="sm" />}>
      <ThemedText>3 orders waiting to ship.</ThemedText>
    </Card>
  );
}
```

!!! info "Web difference"
    `title`, `actions` and `footer` follow the web. `elevation` becomes `variant`, `flush`
    becomes `padding="none"`, and there is no `interactive`/`onClick`: wrap the card in a
    `Pressable` to make it pressable.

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
| `variant` | `'neutral' \| 'primary' \| 'success' \| 'warning' \| 'danger' \| 'error' \| 'info'` | `'neutral'` | Chip color. `'error'` is an alias of `'danger'` (the canonical name) and paints the same. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Size. |
| `onRemove` | `() => void` | — | Shows the remove button and is called when it is pressed. |
| `removeLabel` | `string` | `tempest.tag.remove` ("Remove") | Accessible name of the remove button; wins over the catalog. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels. |
| `children` | `ReactNode` | — | Content. Strings and numbers (including interpolation) become `Text`. |
| `style` | `StyleProp<ViewStyle>` | — | Chip style. Other `ViewProps` pass through. |

!!! tip "Give the remove button context"
    With several chips on screen, a screen reader user who hears "Remove" five times
    cannot tell the buttons apart. Pass a `removeLabel` with the item name, as in the
    example.

Long text wraps inside the chip instead of pushing the remove button out of the parent.
As on the web, each tone writes with its readable ink over its own tint
(`primaryOnSoft` for `primary`, `<status>Fg` for the statuses, `info` included), which
clears 4.5:1 in every theme.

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

The native built-in set is smaller than the web's: an unknown slug renders `fallback` and
never throws. The `Icon` props are in [Icons → `Icon` props](../modules/icons.md#icon-props);
to register icons outside the set
([`registerIcons`](../modules/icons.md#icons-outside-the-set-registericons),
[`IconProvider` and `createIconRegistry`](../modules/icons.md#iconprovider-subtree-scope)) and
for the name helpers, see [Icons by slug](../modules/icons.md).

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
