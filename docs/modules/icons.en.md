# Icons by slug

The SDK draws icons from a **lucide slug** (`search`, `house`, `shopping-cart`), the same
addressing as the web `tempest-react-sdk`. That lets you store the icon name in a database,
a spreadsheet or a CMS and render it with a single component. 🔎

There are two imports:

```tsx
import { Icon, IconPicker } from 'tempest-react-native-sdk/ui';
import { registerIcons, fromMaterialSymbol } from 'tempest-react-native-sdk/icons';
```

- `tempest-react-native-sdk/ui` ships the `Icon` and `IconPicker` components.
- `tempest-react-native-sdk/icons` ships the registry, the name helpers, the Material
  Symbols bridge and the types.

The glyphs come from `@solar-icons/react-native` (*linear* style), a **required** peer of
the SDK, together with `react-native-svg`. If you followed the
[installation](../installation.md), both are already in the app:

```bash
npx expo install @solar-icons/react-native react-native-svg
```

!!! info "Difference from web"
    On web, `Icon` lives in `tempest-react-sdk/icons` and reaches all ~2000 lucide icons,
    fetched on demand in *shards*. Native ships no lucide build: the **217 slugs in
    `iconNames`** are drawn with the closest Solar glyph and are already in the bundle. Any
    other slug renders once the app registers a component for it (`registerIcons` or
    `<IconProvider registry>`). That is why there is no Vite plugin, slug CLI or
    `DynamicIcon` here, and `size` is numeric only (no `"1em"`).

## The shortest path

```tsx
import { View } from 'react-native';

import { Icon } from 'tempest-react-native-sdk/ui';

export function IconsBasic() {
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Icon name="search" size={18} />
      <Icon name="heart" color="#e11d48" />
      <Icon name="settings" accessibilityLabel="Settings" />
    </View>
  );
}
```

- Without `size`, the icon is `24` dp (or the nearest `IconProvider`'s `size`).
- Without `color`, it uses `theme.colors.text`, so it follows light/dark on its own.
- `name` autocompletes the built-in slugs but accepts any `string`: a name coming from an
  API compiles fine.

### `Icon` props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `IconName \| string` | — | Lucide slug. Exclusive with `icon`. |
| `icon` | `IconComponent` | — | The icon component, no lookup. Exclusive with `name`. |
| `size` | `number` | provider `size`, then `24` | Width and height in dp. |
| `strokeWidth` | `number` | provider `strokeWidth`, then the glyph's | Stroke width. |
| `color` | `string` | `theme.colors.text` | Glyph color. |
| `fallback` | `ReactNode` | `null` | What to render when the slug resolves to nothing. |
| `normalize` | `boolean` | `true` | Cleans `name` before the lookup (see below). Ignored with `icon`. |
| `accessibilityLabel` | `string` | — | Accessible name. Without it the icon is decorative and hidden from screen readers. |
| `testID` | `string` | — | Test id. |
| `style` | `StyleProp<ViewStyle>` | — | Style forwarded to the glyph. |

!!! tip "Accessibility"
    An icon next to text is decoration: leave out `accessibilityLabel` and TalkBack /
    VoiceOver skip it. An icon **alone** inside a button needs the label — or, better, put
    the `accessibilityLabel` on the wrapping `Pressable`.

## A slug from the database

The case slugs exist for: the category arrives from the API with an `iconSlug` you don't
know ahead of time.

```tsx
import { Text, View } from 'react-native';

import { Icon, Skeleton } from 'tempest-react-native-sdk/ui';

type Category = { id: string; name: string; iconSlug: string };

export function CategoryRow({ category }: { category: Category }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Icon name={category.iconSlug} size={20} fallback={<Skeleton width={20} height={20} />} />
      <Text>{category.name}</Text>
    </View>
  );
}
```

With `normalize` (on by default), `Icon` cleans the value before the lookup:
`" Shopping_Cart"` becomes `shopping-cart` (trim, lowercase, `_` → `-`) and a deprecated
lucide slug becomes the canonical one.

### A name that doesn't exist

A slug that resolves to nothing **never throws**: `Icon` renders `fallback` (nothing by
default) and, in development, warns **once per slug** in the console:

```text
[tempest-react-native-sdk] <Icon name="foguete" /> — no icon for this slug. Use a built-in slug (see `iconNames`) or add one with `registerIcons`.
```

### Old slugs keep working

Lucide renames icons between versions. `iconAliases` holds the 324 deprecated names mapped
to their canonical slug (`alert-circle` → `circle-exclamation-point`), so a name stored in
the database years ago keeps drawing.

## Icons outside the set: `registerIcons`

Need a slug that isn't in `iconNames`? Register a component for it, once, at module level
(the root `_layout.tsx` is a good place):

```tsx
import { RocketIcon } from '@solar-icons/react-native/linear/rocket';
import { Pressable, Text } from 'react-native';

import { registerIcons } from 'tempest-react-native-sdk/icons';
import { Icon } from 'tempest-react-native-sdk/ui';

registerIcons({ rocket: RocketIcon });

export function LaunchButton() {
  return (
    <Pressable accessibilityRole="button" style={{ flexDirection: 'row', gap: 8 }}>
      <Icon name="rocket" />
      <Text>Launch</Text>
    </Pressable>
  );
}
```

- The registry is global and cumulative; registering the same slug again replaces the
  component (last one wins).
- Registering **after** the tree mounted also works: every `Icon` showing its `fallback`
  re-renders.
- Any component that accepts `IconComponentProps` works: Solar, `lucide-react-native` or
  your own art.

!!! info "Keys are normalized"
    `registerIcons` stores the key in canonical form (`normalizeIconName`: trim, lowercase,
    `_` → `-` and alias resolution), the same form `Icon` looks up. `registerIcons({ 'alert-circle': X })`
    draws for `<Icon name="alert-circle">` and `<Icon name="circle-exclamation-point">`. The
    `IconProvider` `registry` follows the same rule.

!!! tip "Works for your own art too"
    The key doesn't have to be a lucide slug:

    ```tsx
    import { View } from 'react-native';

    import { registerIcons, type IconComponentProps } from 'tempest-react-native-sdk/icons';

    export function MyLogo({ size = 24, color }: IconComponentProps) {
      return (
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
      );
    }

    registerIcons({ 'minha-marca': MyLogo });
    ```

    Now `<Icon name="minha-marca" />` works, with the same default `size` and `color`.

### Already holding the component? Pass it directly

```tsx
import { RocketIcon } from '@solar-icons/react-native/linear/rocket';

import { Icon } from 'tempest-react-native-sdk/ui';

export function DirectIcon() {
  return <Icon icon={RocketIcon} size={32} accessibilityLabel="Rocket" />;
}
```

No lookup, no registration. It exists so a screen that mixes literal icons with
data-driven ones can use **one** component for both — and the `IconProvider` defaults
apply to both. `name` and `icon` are mutually exclusive: passing both is a type error.

## `IconProvider`: subtree scope

The provider covers what is **local to part of the tree**: a registry only that section
sees, and default `size` / `strokeWidth`.

```tsx
import { RocketIcon } from '@solar-icons/react-native/linear/rocket';
import type { ReactNode } from 'react';

import { createIconRegistry, IconProvider } from 'tempest-react-native-sdk/icons';

const ADMIN_ICONS = createIconRegistry({ rocket: RocketIcon });

export function AdminSection({ children }: { children: ReactNode }) {
  return (
    <IconProvider registry={ADMIN_ICONS} size={20} strokeWidth={1.5}>
      {children}
    </IconProvider>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `registry` | `IconRegistry` | `{}` | Extra slugs for this subtree, looked up before the global registry. |
| `size` | `number` | — | Default `size` for every `Icon` below. |
| `strokeWidth` | `number` | — | Default `strokeWidth` for every `Icon` below. |
| `children` | `ReactNode` | — | The subtree. |

`createIconRegistry` is just a typed identity function: declare the registry **outside**
the component. A new object on every render changes the context value and re-renders every
icon in the section.

A slug resolves in this order: nearest `IconProvider` `registry` → `registerIcons` →
built-in set.

## `useIcon`: the component, without `Icon`

To build your own component that needs the glyph (a chip, a map marker), call `useIcon`
with the **canonical** slug. It follows the same resolution order and re-renders when
something is registered later:

```tsx
import { Text } from 'react-native';

import { normalizeIconName, useIcon, useIconContext } from 'tempest-react-native-sdk/icons';

export function StatusGlyph({ slug, label }: { slug: string; label: string }) {
  const Glyph = useIcon(normalizeIconName(slug));
  const context = useIconContext();
  if (!Glyph) return <Text>{label}</Text>;
  return <Glyph size={context?.size ?? 16} color="#475569" />;
}
```

`useIconContext()` returns the nearest provider's `IconContextValue` (`registry`, `size`,
`strokeWidth`), or `null` outside one.

## Backends that store Material Symbols

Python/Flutter backends often store a category icon as a Material Symbol (`build`,
`format_paint`, `electrical_services`). `fromMaterialSymbol` translates it into a lucide slug
and **always** returns one:

```tsx
import { fromMaterialSymbol } from 'tempest-react-native-sdk/icons';
import { Icon } from 'tempest-react-native-sdk/ui';

export function ServiceCategory({ iconCode }: { iconCode: string | null }) {
  return <Icon name={fromMaterialSymbol(iconCode)} size={20} />;
}

export function ServiceCategoryCustomFallback({ iconCode }: { iconCode: string | null }) {
  return <Icon name={fromMaterialSymbol(iconCode, 'folder')} size={20} />;
}
```

- An empty, `null` or unknown code becomes `fallback` (default `MATERIAL_SYMBOL_FALLBACK`,
  `circle-question-mark`) — the category never leaves a hole in the grid.
- The input is trimmed and lowercased before the lookup.
- Every slug the `materialToLucide` table (~260 codes) returns is in the built-in set, so it
  draws without registration. Some are Solar approximations (`hard-hat`, `construction`,
  `baby`, `trophy`…): register a component for the slug to replace one.

!!! warning "Custom `fallback` outside the set"
    A `fallback` that isn't in `iconNames` only draws after it is registered.

## Ready-made icon field: `IconPicker`

A text field with a live preview and tappable suggestions — for the admin screen that
creates categories:

```tsx
import { useState } from 'react';

import { IconPicker } from 'tempest-react-native-sdk/ui';

export function CategoryForm() {
  const [icon, setIcon] = useState('');
  return <IconPicker label="Icon" value={icon} onChange={setIcon} limit={24} previewSize={24} />;
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | — | The chosen slug (always canonical). |
| `onChange` | `(slug: string) => void` | — | Called with the normalized slug on every keystroke and on a suggestion tap. |
| `limit` | `number` | `40` | How many suggestions to show. |
| `previewSize` | `number` | `20` | Size of the preview glyph. |
| `invalidMessage` | `string` | `DEFAULT_ICON_PICKER_MESSAGE` | Message for a slug that doesn't exist. |
| `emptyPreview` | `ReactNode` | `null` | Shown in the preview while nothing valid is chosen. |
| others | `InputProps` | — | Every `Input` prop except `value`, `onChange`, `onChangeText` and `error`. |

Suggestions and validation cover everything that draws there: `iconNames`, what was added
with `registerIcons` and the nearest `IconProvider`'s `registry`.

!!! info "Difference from web"
    The browser `<datalist>` becomes a horizontal row of suggestion chips, and an invalid
    slug shows up as the `Input` error text (React Native has no `<form>` validity).

### Rather build your own?

The name helpers are the same ones `IconPicker` uses:

| Function | What it does |
| --- | --- |
| `normalizeIconName(code)` | Trim, lowercase, `_` → `-` and alias resolution: `" Shopping_Cart"` → `shopping-cart`. |
| `resolveIconAlias(slug)` | Alias only: `alert-circle` → `circle-exclamation-point`; any other slug is returned as is. |
| `isIconName(value, registry?)` | `true` when the slug (or an alias of it) draws right now: built in, added with `registerIcons` or present in the given `registry`. |
| `validateIconName(value, message?, registry?)` | `undefined` when valid or empty; otherwise the message (`DEFAULT_ICON_PICKER_MESSAGE` by default). |

!!! note "`isIconName` and `IconProvider`"
    A plain function can't read context: to count the slugs of an `IconProvider`, pass its
    `registry`, as `IconPicker` does:

    ```tsx
    const scoped = useIconContext()?.registry;
    const error = validateIconName(value, undefined, scoped);
    ```

## The full list, browsable in the app

`iconNames` is the sorted array of built-in slugs. A catalog screen:

```tsx
import { FlatList, Text, View } from 'react-native';

import { iconNames } from 'tempest-react-native-sdk/icons';
import { Icon } from 'tempest-react-native-sdk/ui';

export function IconCatalog() {
  return (
    <FlatList
      data={iconNames}
      keyExtractor={(name) => name}
      numColumns={4}
      renderItem={({ item }) => (
        <View style={{ flex: 1, alignItems: 'center', padding: 12, gap: 4 }}>
          <Icon name={item} size={24} />
          <Text style={{ fontSize: 10 }}>{item}</Text>
        </View>
      )}
    />
  );
}
```

## Parity functions (no-ops on native)

They exist so code shared with the web compiles unchanged. Since every native icon is
already in the bundle, they do no work:

| Function | On native |
| --- | --- |
| `loadIcon(slug)` | Promise resolved immediately. |
| `preloadIcons(slugs)` | Promise resolved immediately. |
| `iconStatus(slug)` | Only `'ready'` or `'missing'` (never `'loading'` / `'error'`). |
| `subscribeToIconErrors(listener)` | Never calls the listener; returns the unsubscribe function. |

`peekIcon(slug)` returns the registered or built-in component for a canonical slug, without
normalizing and without going through `IconProvider`.

## Reference

| Symbol | Type | Description |
| --- | --- | --- |
| `BUILT_IN_ICONS` | `Record<BuiltInIconName, () => IconComponent>` | Loaders of the built-in glyphs. |
| `iconNames` | `readonly IconName[]` | Built-in slugs, sorted (217). |
| `iconAliases` | `Record<string, string>` | Deprecated slug → canonical (324 entries). |
| `materialToLucide` | `Record<string, string>` | Material Symbol → lucide slug. |
| `MATERIAL_SYMBOL_FALLBACK` | `string` | `'circle-question-mark'`. |
| `DEFAULT_ICON_PICKER_MESSAGE` | `string` | `'Ícone inexistente. Use um slug do lucide, em kebab-case.'` (PT-BR; override it with `invalidMessage`). |
| `IconName` / `BuiltInIconName` | type | Union of the built-in slugs. |
| `IconComponent` | type | `ComponentType<IconComponentProps>`. |
| `IconComponentProps` | type | `size`, `color`, `strokeWidth`, accessibility props, `testID`, `style`. |
| `IconRegistry` | type | `Readonly<Record<string, IconComponent>>`. |
| `IconContextValue` | type | `{ registry, size, strokeWidth }`. |
| `IconLoadError` | type | `{ slug, error }` — parity; never emitted on native. |

## Recap

- `<Icon name="slug" />` (from `/ui`) draws a lucide slug with a Solar glyph; color and size
  follow the theme and `IconProvider`.
- An unknown slug renders `fallback` and warns once in dev — it never crashes.
- Beyond the 217 built-ins: `registerIcons` (global) or `<IconProvider registry>` (scoped),
  keyed by the canonical slug.
- `fromMaterialSymbol` translates the backend `icon_code` and always returns something that
  draws.
- `IconPicker` is the ready field; `normalizeIconName` / `validateIconName` build your own.

See also: [First screen with /ui](../tutorial/first-screen.md) and
[Theme and tokens](theme-tokens.md).
