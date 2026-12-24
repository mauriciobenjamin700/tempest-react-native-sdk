# Data entry

Controls to collect data from the people using your app: text, choices, numbers, dates,
times and even signatures. They all come from `tempest-react-native-sdk/ui`:

```tsx
import { Input, Select, Switch } from 'tempest-react-native-sdk/ui';
```

`/ui` needs no optional peer. It uses `react-native-svg` (icons, stars, signature),
`react-native-gesture-handler` (sliders, signature) and `expo-clipboard`, which are already
part of the [required peers](../installation.md). The Brazilian masked fields (`CPFInput`,
`MoneyInput`...) live in `tempest-react-native-sdk/forms` and are covered in
[Forms (`/forms`)](../modules/forms.md).

!!! tip "Start with the conventions"
    Almost every field takes `label`, `helperText`, `error` and `required` the same way.
    Learn those four props once and you can use any field on this page.

## Conventions

- `label` — label above the field.
- `helperText` — help text below the field; hidden while there is an `error`.
- `error` — error message; paints the border red and replaces `helperText`.
- `required` — adds the asterisk to the label. It is visual only: you validate (or
  [`/forms`](../modules/forms.md) does). Screen readers announce the asterisk as
  "obrigatório" / "required", in the app's language (key `tempest.label.required`; on a
  standalone `Label`, the `requiredLabel` prop replaces the text).
- `size` — `'sm' | 'md' | 'lg'` on the text fields, `PinInput` and `StepperInput`.

!!! info "Difference from the web"
    React Native has no DOM, so names change in a predictable way:

    - `onChange(event)` becomes `onChangeText(text)` on text fields and `onChange(value)`
      on the others (the value arrives ready, no `event.target`).
    - `className` becomes `style`; `wrapperClassName` becomes `containerStyle` on every
      field (`DatePicker` still takes the old `wrapperStyle`, deprecated).
    - `id` becomes `nativeID`; there is no `<form>` and no `name` sent in `FormData`.
    - Lists (`Select`, `Combobox`, `MultiSelect`) open a *bottom sheet* on Android and iOS
      and an anchored popup on the web.

## Text fields

### `Input`

Single-line text. Takes every React Native `TextInput` prop (`keyboardType`,
`autoCapitalize`, `secureTextEntry`, `maxLength`...), plus the label, help, error and icons
inside the border.

```tsx
import { useState } from 'react';
import { Icon, Input } from 'tempest-react-native-sdk/ui';

export function EmailField() {
  const [email, setEmail] = useState('');
  return (
    <Input
      label="Email"
      placeholder="you@company.com"
      keyboardType="email-address"
      autoCapitalize="none"
      leftIcon={<Icon name="mail" size={18} />}
      value={email}
      onChangeText={setEmail}
      error={email && !email.includes('@') ? 'Invalid email' : undefined}
      helperText="Only used to recover your password"
      required
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | — | Label above the field. |
| `helperText` | `string` | — | Help below the field; hidden while there is an `error`. |
| `error` | `string` | — | Error message; red border. |
| `required` | `boolean` | `false` | Asterisk on the label. |
| `leftIcon` / `rightIcon` | `ReactNode` | — | Adornment inside the border, before/after the text. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Height, padding and font. |
| `disabled` | `boolean` | `false` | Disables and dims the field (alias of `editable={false}`, the web name). |
| `editable` | `boolean` | `true` | `false` disables and dims the field. |
| `containerStyle` | `StyleProp<ViewStyle>` | — | Style of the outer wrapper. |
| `ref` | `Ref<TextInput>` | — | Points to the inner `TextInput` (`ref.current.focus()`). |
| ... | `TextInputProps` | — | Every `TextInput` prop. |

Accessibility: like `Textarea` and `PasswordInput`, `Input` gives the `TextInput` its
`label` as `accessibilityLabel` and `error` (else `helperText`) as `accessibilityHint`, and
marks `disabled` in `accessibilityState`. Explicit `accessibilityLabel` and
`accessibilityHint` win.

!!! note "Old names"
    `hint`, `leftSlot` and `rightSlot` still work as deprecated aliases of `helperText`,
    `leftIcon` and `rightIcon`. When both names are set, the web name wins.

### `Textarea`

Multi-line text with the same label/help/error API as `Input` (no icons). `rows` sets the
visible lines and the minimum height.

```tsx
import { useState } from 'react';
import { Textarea } from 'tempest-react-native-sdk/ui';

export function NotesField() {
  const [notes, setNotes] = useState('');
  return (
    <Textarea
      label="Notes"
      rows={4}
      value={notes}
      onChangeText={setNotes}
      maxLength={500}
      helperText={`${notes.length}/500`}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `rows` | `number` | `3` | Visible lines (`numberOfLines` and minimum height). |
| `disabled` | `boolean` | `false` | Alias of `editable={false}`. |
| `label`, `helperText`, `error`, `required`, `containerStyle`, `ref` | — | — | Same as `Input`. |

The error is announced by the screen reader (`accessibilityHint`) and the label becomes the
field's accessible name.

### `PasswordInput`

Password field with a show/hide button and an optional strength meter.

```tsx
import { useState } from 'react';
import { estimatePasswordStrength, PasswordInput } from 'tempest-react-native-sdk/ui';

export function NewPasswordField() {
  const [password, setPassword] = useState('');
  return (
    <PasswordInput
      label="New password"
      value={password}
      onChangeText={setPassword}
      showStrength
      error={password && estimatePasswordStrength(password) < 2 ? 'Password too weak' : undefined}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `showStrength` | `boolean` | `false` | Shows the strength meter below the field. |
| `strength` | `0 \| 1 \| 2 \| 3 \| 4` | computed | Fixed strength instead of the automatic one. |
| `strengthLabels` | tuple of 5 `string` | `tempest.password.strength0`–`4` (`Muito fraca` … `Excelente`) | Label per level. |
| `toggleLabels` | `{ show: string; hide: string }` | `tempest.password.show` / `.hide` (`Mostrar senha` / `Esconder senha`) | Accessible name of the eye button. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels. See [i18n](../modules/i18n.md#how-sdk-components-pick-their-language). |
| `disabled` | `boolean` | `false` | Disables the field and the button. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Size. |
| `label`, `helperText`, `error`, `required`, `containerStyle`, `ref` | — | — | Same as `Input`. |

!!! note "Defaults follow the provider"
    Without an `I18nProvider` the strength and toggle labels are Portuguese. Under an
    `en` provider (or with `locale="en"`) they are English; `strengthLabels` and
    `toggleLabels` still win.

`estimatePasswordStrength(password)` is the same heuristic as the web: one point per
criterion (8+ characters, 12+ characters, mixed case, digit, symbol), capped at `4`. Use it
to validate on submit with the same rule the meter shows.

### `PinInput`

Verification code (OTP) in separate cells. Pasting the whole code fills every cell;
`onComplete` fires when the last one is filled.

```tsx
import { useState } from 'react';
import { PinInput } from 'tempest-react-native-sdk/ui';

export function OtpField() {
  const [code, setCode] = useState('');
  return (
    <PinInput
      label="Verification code"
      length={6}
      value={code}
      onChange={setCode}
      onComplete={(value) => console.log('verify', value)}
      helperText="We sent the code by SMS"
      autoFocus
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `length` | `number` | `6` | Number of cells. |
| `type` | `'numeric' \| 'alphanumeric'` | `'numeric'` | Accepted characters. |
| `value` / `defaultValue` | `string` | — | Controlled / uncontrolled. |
| `onChange` | `(value: string) => void` | — | Concatenated value on every change. |
| `onComplete` | `(value: string) => void` | — | When the last cell is filled. |
| `masked` | `boolean` | `false` | Hides the characters. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Cell size. |
| `disabled`, `autoFocus` | `boolean` | `false` | Disables / focuses the first cell on mount. |
| `label`, `helperText`, `error` | `string` | — | Label, help and error. |

### `SearchBar`

Search field with a magnifier and a clear button (`tempest.searchBar.clear`, `Limpar busca`) shown while there is
text. Always controlled: pass `value` and `onChange`.

```tsx
import { useState } from 'react';
import { SearchBar } from 'tempest-react-native-sdk/ui';

export function ProductSearch() {
  const [query, setQuery] = useState('');
  return (
    <SearchBar
      value={query}
      onChange={setQuery}
      onClear={() => console.log('search cleared')}
      placeholder="Search products"
      fullWidth
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | — | Current text (required). |
| `onChange` | `(value: string) => void` | — | New text (replaces `onChangeText`). |
| `onClear` | `() => void` | — | After the clear button empties the field. |
| `fullWidth` | `boolean` | `false` | Takes the full width (no 360 pt cap). |
| `placeholder` | `string` | `tempest.searchBar.placeholder` (`'Buscar...'`) | Empty-field text. Without it the input is named `tempest.searchBar.label` (`Buscar`). |
| `clearLabel` | `string` | `tempest.searchBar.clear` (`'Limpar busca'`) | Name of the clear button. Native addition. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in texts. See [i18n](../modules/i18n.md#how-sdk-components-pick-their-language). |
| `containerStyle` | `StyleProp<ViewStyle>` | — | Style of the outer wrapper. |

!!! tip "Debounce"
    To search the server while the user types, combine it with `useDebounce` from
    `tempest-react-native-sdk/hooks` instead of firing one request per key.

### `ChipInput`

Several values in one field: type and confirm (Enter or comma) to turn the text into a
*chip*. Backspace on an empty field removes the last one; leaving the field commits the
draft.

```tsx
import { useState } from 'react';
import { ChipInput } from 'tempest-react-native-sdk/ui';

export function TagsField() {
  const [tags, setTags] = useState<string[]>(['urgent']);
  return <ChipInput label="Tags" placeholder="Type and confirm" value={tags} onChange={setTags} />;
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string[]` | — | Current chips (required). |
| `onChange` | `(next: string[]) => void` | — | New list. |
| `commitKeys` | `string[]` | Enter, `,`, Tab | Keys that commit the draft. |
| `normalize` | `boolean` | `true` | Lowercase, `trim` and dedupe. |
| `aria-label` | `string` | — | Accessible name when there is no `label`. |
| `label`, `placeholder`, `helperText`, `error`, `disabled` | — | — | As in the other fields. |

!!! info "Difference from the web"
    On Android and iOS, Enter commits through `onSubmitEditing` (the keyboard stays open)
    and one-character keys such as `,` commit as soon as they are typed — pasting `a, b`
    creates two chips. `Tab` does not exist on the soft keyboard.

!!! warning "`normalize` changes the text"
    With the default `normalize`, `"New York"` becomes `"new york"`. For proper names, pass
    `normalize={false}`.

## Option lists

### `Select`

Single choice from a list. Three variants: `'field'` (default, with label, help and error),
`'chip'` (the control alone, for a settings row) and `'bare'` (the mechanism without border,
background or height, for a custom look).

```tsx
import { useState } from 'react';
import { Select, toOptions } from 'tempest-react-native-sdk/ui';

const STATES = { CA: 'California', NY: 'New York', TX: 'Texas' };

export function StateField() {
  const [state, setState] = useState('');
  return (
    <Select
      label="State"
      placeholder="Pick a state"
      options={toOptions(STATES)}
      value={state}
      onChange={setState}
      required
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `SelectOption[]` | — | `{ value: string \| number; label: string; disabled?: boolean }`. |
| `value` / `defaultValue` | `string \| number` | `''` with a placeholder, else the 1st option | Controlled / uncontrolled. |
| `onChange` | `(value: string) => void` | — | Chosen value, **always as a string**. |
| `placeholder` | `string` | — | Text while the value is `''`. |
| `clearable` | `boolean` | `false` | Keeps an entry that goes back to `''`. |
| `variant` | `'field' \| 'chip' \| 'bare'` | `'field'` | Look of the control. |
| `caretIcon` | `ReactNode` | SDK chevron | Replaces the arrow. |
| `label`, `helperText`, `error` | `string` | — | `'field'` variant only. |
| `required`, `disabled` | `boolean` | `false` | Asterisk / disables. |
| `aria-label` | `string` | — | Required on the `'chip'` and `'bare'` variants. |
| `containerStyle` / `style` | `StyleProp<ViewStyle>` | — | Outer wrapper / control. |

!!! info "Difference from the web"
    There are no `<option>` children: pass `options`. A controlled `value` that matches no
    option shows the placeholder instead of falling back to the first option like HTML.

**Placeholder and optional field.** Without `clearable`, the placeholder is not a list entry
and cannot be picked again — right for a required field. On an optional field, `clearable`
lets the user go back to empty.

**`chip` variant.** Made for the right side of a settings row. It has no visible label, so
`aria-label` is required (TypeScript enforces it):

```tsx
import { useState } from 'react';
import { Select } from 'tempest-react-native-sdk/ui';

export function LanguageChip() {
  const [lang, setLang] = useState('en');
  return (
    <Select
      variant="chip"
      aria-label="Language"
      value={lang}
      onChange={setLang}
      options={[
        { value: 'pt-BR', label: 'Português' },
        { value: 'en', label: 'English' },
      ]}
    />
  );
}
```

#### Options from a map: `toOptions`, `withAllOption`, `withEmptyOption`

- `toOptions(map)` turns a `Record<string, string>` or a `Map` into `{ value, label }[]`
  (the `value` becomes a string).
- `withAllOption(options, label?)` prepends the "All" entry with value `ALL_OPTION_VALUE`
  (`'all'`) — typical of a filter.
- `withEmptyOption(options, label?)` prepends the empty entry (`''`,
  `'— Não definido —'`) — typical of a nullable field.
- `useOptionLabels()` returns `{ all, empty }`, the labels of those two entries.

```tsx
import { useState } from 'react';
import { View } from 'react-native';
import { Select, toOptions, withAllOption, withEmptyOption } from 'tempest-react-native-sdk/ui';

const STATUS = { open: 'Open', done: 'Done' };

export function StatusFilter() {
  const [status, setStatus] = useState('all');
  const [owner, setOwner] = useState('');
  return (
    <View style={{ gap: 12 }}>
      <Select
        label="Status"
        value={status}
        onChange={setStatus}
        options={withAllOption(toOptions(STATUS), 'All')}
      />
      <Select
        label="Owner"
        value={owner}
        onChange={setOwner}
        options={withEmptyOption([{ value: 'ana', label: 'Ana' }], '— Not set —')}
      />
    </View>
  );
}
```

!!! note "Labels in the provider's language"
    `useOptionLabels()` reads `tempest.select.all` and `tempest.select.empty` from the
    `I18nProvider` catalog; without the key it answers with the SDK table in the
    provider's language (`'Todos'` / `'— Não definido —'` in pt-BR, `'All'` /
    `'— Not set —'` in English). `useOptionLabels('en')` forces the English table.
    `withAllOption`/`withEmptyOption` called without a label stay pt-BR: pass
    `labels.all` / `labels.empty`, as above.

!!! tip "Native variant on iOS"
    `tempest-react-native-sdk/ios` exports a `Select` backed by the real SwiftUI picker
    (`presentation`: `'menu' | 'segmented' | 'wheel' | 'inline'`) with the same API. It
    only works on iOS; see the [platform contract](../advanced/platform-contract.md).

### `Combobox`

Searchable field for long lists. On the web you type in the field itself and the list
filters below; on Android and iOS, tapping the field opens a *bottom sheet* with a search
box. The default filter ignores case and accents.

```tsx
import { useState } from 'react';
import { Combobox } from 'tempest-react-native-sdk/ui';

const CITIES = [
  { value: 'sf', label: 'San Francisco' },
  { value: 'sp', label: 'São Paulo' },
  { value: 'sea', label: 'Seattle' },
];

export function CityField() {
  const [city, setCity] = useState('');
  return (
    <Combobox
      label="City"
      placeholder="Type to search"
      options={CITIES}
      value={city}
      onChange={setCity}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `ComboboxOption<V>[]` | — | `{ value: V; label: string; disabled?: boolean }`, with `V` = `string` (default) or `number`, as in `Select`. |
| `value` | `V \| ''` | — | Chosen value (always controlled); `''` shows the placeholder. |
| `onChange` | `(value: V) => void` | — | When an option is chosen; receives the option's `value`, with its type. |
| `filter` | `(option, query) => boolean` | accent-insensitive substring | Custom filter. |
| `emptyMessage` | `string` | `tempest.picker.empty` (`'Nenhuma opção encontrada'`) | No-match text; `''` hides it. |
| `portal` | `boolean` | `true` | Web only: list in a portal with `position: fixed`. |
| `placeholder` | `string` | `tempest.picker.placeholder` (`'Selecione'`) | Empty-field text. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in texts (`tempest.picker.*`, including the native sheet's search and close). See [i18n](../modules/i18n.md#how-sdk-components-pick-their-language). |
| `label`, `helperText`, `error`, `required`, `disabled` | — | — | As in the other fields. |

### `MultiSelect`

Like `Combobox`, with several values. `maxItems` caps how many can be chosen.

```tsx
import { useState } from 'react';
import { MultiSelect } from 'tempest-react-native-sdk/ui';

export function SkillsField() {
  const [skills, setSkills] = useState<string[]>([]);
  return (
    <MultiSelect
      label="Skills"
      placeholder="Pick up to 3"
      maxItems={3}
      options={[
        { value: 'ts', label: 'TypeScript' },
        { value: 'py', label: 'Python' },
        { value: 'go', label: 'Go' },
        { value: 'rs', label: 'Rust' },
      ]}
      value={skills}
      onChange={setSkills}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `V[]` | — | Chosen values (always controlled); `V` = `string` (default) or `number`. |
| `onChange` | `(value: V[]) => void` | — | New list. |
| `maxItems` | `number` | — | Item cap. |
| `options`, `filter`, `emptyMessage`, `portal`, `placeholder`, `locale` | — | — | Same as `Combobox`. The chips are named `tempest.picker.remove` (`Remover {label}`). |
| `label`, `helperText`, `error`, `required`, `disabled` | — | — | As in the other fields. |

!!! info "Numeric values"
    `Combobox` and `MultiSelect` take options with a numeric `value`, like `Select`: the type
    is inferred from `options` and `onChange` hands the number back. The web takes `string`
    only.

## Choices and toggles

### `Checkbox`

Checkbox with a label and a description. Supports the indeterminate state. Works controlled
(`checked` + `onChange`) or uncontrolled (`defaultChecked`).

```tsx
import { useState } from 'react';
import { Checkbox } from 'tempest-react-native-sdk/ui';

export function TermsCheckbox() {
  const [accepted, setAccepted] = useState(false);
  return (
    <Checkbox
      label="I have read and accept the terms"
      description="You can revoke it anytime in Settings."
      checked={accepted}
      onChange={setAccepted}
    />
  );
}
```

The indeterminate state is for the "select all" of a partially checked list:

```tsx
import { useState } from 'react';
import { Checkbox } from 'tempest-react-native-sdk/ui';

export function SelectAll() {
  const [selected, setSelected] = useState<string[]>(['a']);
  const all = ['a', 'b', 'c'];
  const some = selected.length > 0 && selected.length < all.length;
  return (
    <Checkbox
      label="Select all"
      checked={selected.length === all.length}
      indeterminate={some}
      onChange={(checked) => setSelected(checked ? all : [])}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` / `defaultChecked` | `boolean` | — / `false` | Controlled / uncontrolled. |
| `onChange` | `(checked: boolean) => void` | — | Next state. |
| `indeterminate` | `boolean` | `false` | Draws the dash regardless of `checked`. |
| `label` / `description` | `ReactNode` | — | Main / secondary text. |
| `disabled` | `boolean` | `false` | Blocks and dims. |
| `style` | `StyleProp<ViewStyle>` | — | Row style. |

Accessibility: `role="checkbox"` with `aria-checked` (`"mixed"` when indeterminate). On the
web, Space toggles it like an `<input>`.

### `Radio` / `RadioGroup`

One option among a few, all visible. Inside a `RadioGroup`, the group drives the selection;
outside one, each `Radio` is driven by `checked`.

```tsx
import { useState } from 'react';
import { Radio, RadioGroup } from 'tempest-react-native-sdk/ui';

export function PlanField() {
  const [plan, setPlan] = useState('monthly');
  return (
    <RadioGroup value={plan} onChange={setPlan} accessibilityLabel="Plan">
      <Radio value="monthly" label="Monthly" description="$9.90 per month" />
      <Radio value="yearly" label="Yearly" description="$99.00 per year" />
      <Radio value="lifetime" label="Lifetime" disabled />
    </RadioGroup>
  );
}
```

| Prop (`RadioGroup`) | Type | Default | Description |
| --- | --- | --- | --- |
| `value` / `defaultValue` | `string` | — | Controlled / uncontrolled. |
| `onChange` | `(value: string) => void` | — | Chosen value. |
| `horizontal` | `boolean` | `false` | Row instead of column. |
| `disabled` | `boolean` | `false` | Disables every radio. |
| `accessibilityLabel` | `string` | — | Group name for the screen reader. |
| `name` | `string` | generated | Group name (metadata only). |

| Prop (`Radio`) | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | — | Identifies the radio in the group (required). |
| `label` / `description` | `ReactNode` | — | Main / secondary text. |
| `checked` | `boolean` | — | Outside a group only. |
| `onChange` | `(value: string) => void` | — | Outside a group only. |
| `disabled` | `boolean` | `false` | Disables this radio. |

!!! info "Difference from the web"
    Inside a group, the radio is disabled when either the group **or** the radio is
    disabled (on the web, `disabled={false}` on the group re-enables a radio). On the web,
    each radio is its own Tab stop: arrow-key navigation within the group does not exist.

### `Switch`

On/off with the same look on Android, iOS and web (drawn with views, not the platform
`Switch`).

```tsx
import { useState } from 'react';
import { Switch } from 'tempest-react-native-sdk/ui';

export function NotificationsSwitch() {
  const [enabled, setEnabled] = useState(true);
  return <Switch label="Email notifications" checked={enabled} onChange={setEnabled} />;
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` / `defaultChecked` | `boolean` | — / `false` | Controlled / uncontrolled. |
| `onChange` | `(checked: boolean) => void` | — | Next state. |
| `label` | `ReactNode` | — | Text next to the track. |
| `disabled` | `boolean` | `false` | Blocks and dims. |

!!! tip "Native variant on iOS"
    Want the real UISwitch, with haptics and VoiceOver behavior? Use the `Switch` from
    `tempest-react-native-sdk/ios` (same API, iOS only). See
    [Platform APIs](../tutorial/platform-apis.md).

## Numbers

### `Slider`

One thumb: tap the track to jump, drag to adjust. The value is snapped to `step` and clamped
to `[min, max]`; `onChange` only fires when the value actually changes.

```tsx
import { useState } from 'react';
import { Slider } from 'tempest-react-native-sdk/ui';

export function VolumeSlider() {
  const [volume, setVolume] = useState(40);
  return (
    <Slider
      label="Volume"
      value={volume}
      onChange={setVolume}
      step={5}
      formatValue={(value) => `${value}%`}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` | — | Current value (controlled). |
| `onChange` | `(value: number) => void` | — | New value. |
| `min` / `max` | `number` | `0` / `100` | Bounds. |
| `step` | `number` | `1` | Step, counted from `min`. |
| `formatValue` | `(value: number) => string` | raw number | Text of the badge and of the announced value. |
| `label` / `helperText` | `string` | — | Label and help. |
| `error` | `string` | — | Error under the track: replaces `helperText`, tints the label and becomes the thumb's accessibility hint. |
| `required` | `boolean` | `false` | Asterisk on the label. |
| `aria-label` | `string` | — | Accessible name; wins over `label`. |
| `disabled` | `boolean` | `false` | Blocks touch, keys and accessibility actions. |

!!! info "Accessibility"
    On Android and iOS, the screen reader adjusts it with the `increment`/`decrement`
    actions. On the web it is a `role="slider"` answering arrows, PageUp/PageDown and
    Home/End.

!!! warning "Inside a `ScrollView`"
    Dragging uses `react-native-gesture-handler`, so the app must be inside a
    `GestureHandlerRootView` — `TempestProvider` already does it.

### `RangeSlider`

Two thumbs for a `[min, max]` range. The thumb nearest to the touch moves, and they never
cross.

```tsx
import { useState } from 'react';
import { RangeSlider, type RangeValue } from 'tempest-react-native-sdk/ui';

export function PriceRange() {
  const [range, setRange] = useState<RangeValue>([100, 800]);
  return (
    <RangeSlider
      label="Price range"
      min={0}
      max={1000}
      step={50}
      value={range}
      onChange={setRange}
      formatValue={([low, high]) => `$${low} – $${high}`}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `RangeValue` (`[number, number]`) | — | Current pair (controlled). |
| `onChange` | `(value: RangeValue) => void` | — | New pair. |
| `formatValue` | `(value: RangeValue) => string` | `low – high` | Badge text. |
| `min`, `max`, `step`, `label`, `helperText`, `error`, `required`, `aria-label`, `disabled` | — | — | Same as `Slider` (`error` becomes the hint of both thumbs). |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the thumb names. See [i18n](../modules/i18n.md#how-sdk-components-pick-their-language). |

Each thumb is its own adjustable element, announced as `"<label> (mínimo)"` and
`"<label> (máximo)"` (`tempest.rangeSlider.namedMin` / `.namedMax`; without a label,
`tempest.rangeSlider.min` / `.max`; English under an `en` provider).

### `StepperInput`

− and + buttons around a number, common for cart quantities. Each button disables itself at
its bound, and the new number is announced after each press.

```tsx
import { useState } from 'react';
import { StepperInput } from 'tempest-react-native-sdk/ui';

export function QuantityField() {
  const [qty, setQty] = useState(1);
  return (
    <StepperInput
      label="Quantity"
      value={qty}
      onChange={setQty}
      min={1}
      max={10}
      labels={{ decrement: 'Decrease', increment: 'Increase' }}
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` | — | Current value (controlled). |
| `onChange` | `(value: number) => void` | — | New value, already clamped. |
| `min` / `max` | `number` | `0` / `Infinity` | Bounds. |
| `step` | `number` | `1` | Increment per press. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Size. |
| `formatValue` | `(value: number) => string` | — | Formats the displayed number (same name as `Slider`). |
| `format` | `(value: number) => string` | — | Deprecated: use `formatValue`. The web name; `formatValue` wins when both are set. |
| `labels` | `{ decrement?: string; increment?: string }` | `tempest.stepper.decrement` / `.increment` (`Diminuir` / `Aumentar`) | Accessible names of the buttons. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the button names. See [i18n](../modules/i18n.md#how-sdk-components-pick-their-language). |
| `label` | `ReactNode` | — | Label above. |
| `disabled` | `boolean` | `false` | Disables everything. |

!!! info "Difference from the web"
    Native rounds `value + step` to the precision of `value` and `step` before clamping, so
    `0.1 + 0.2` gives `0.3` (the web emits the raw sum and can drift).

### `RatingStars`

Star rating. `readonly` shows a rating without letting it change; `disabled` is an
unavailable control (dimmed and announced as disabled).

```tsx
import { useState } from 'react';
import { View } from 'react-native';
import { RatingStars } from 'tempest-react-native-sdk/ui';

export function ReviewStars() {
  const [stars, setStars] = useState(0);
  return (
    <View style={{ gap: 8 }}>
      <RatingStars
        value={stars}
        onChange={setStars}
        label="Your rating"
        size="lg"
        getStarLabel={(count) => `${count} star${count === 1 ? '' : 's'}`}
      />
      <RatingStars value={4.5} readonly />
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` | — | Rating (`0` = none). |
| `max` | `number` | `5` | Total stars. |
| `onChange` | `(value: number) => void` | — | When a star is pressed. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | 16, 20 or 28 pt. |
| `readonly` | `boolean` | `false` | Ignores presses, not dimmed. |
| `disabled` | `boolean` | `false` | Dims and blocks. |
| `label` | `string` | `'Avaliação'` | Accessible name of the group. |
| `getStarLabel` | `(count: number) => string` | `"n estrela(s)"` | Name of each star. |

## Dates and times

The `/ui` pickers are pure JavaScript and look the same on every platform. The system
pickers (iOS wheel, Android Material 3) live in `/ios` (`DatePicker`) and `/android`
(`MaterialDatePicker`), with the same string API.

### `Calendar`

One-month grid to pick a day. Controlled (`value`, which accepts `null` for "no selection")
or uncontrolled (`defaultValue`).

```tsx
import { useState } from 'react';
import { Calendar } from 'tempest-react-native-sdk/ui';

export function AgendaCalendar() {
  const [day, setDay] = useState<Date | null>(new Date());
  return <Calendar value={day} onChange={setDay} weekStartsOn={1} minDate={new Date()} locale="en-US" />;
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` / `defaultValue` | `Date \| null` / `Date` | — | Controlled / uncontrolled. |
| `onChange` | `(date: Date) => void` | — | Chosen day. |
| `month` / `onMonthChange` | `Date` / `(month: Date) => void` | — | Controlled visible month. |
| `minDate` / `maxDate` | `Date` | — | Inclusive bounds. |
| `weekStartsOn` | `0 \| 1` | `0` | Sunday or Monday. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Day and month names (`Intl`) and the `tempest.calendar.previous` / `.next` buttons. See [i18n](../modules/i18n.md#how-sdk-components-pick-their-language). |

### `DatePicker`

Field that opens a dialog with a calendar, a month grid and/or a time picker. The value is a
**string** in the HTML `<input type>` format, so the same state works on the web.

| `mode` | `value` format |
| --- | --- |
| `'date'` (default) | `YYYY-MM-DD` |
| `'datetime-local'` | `YYYY-MM-DDTHH:MM` |
| `'time'` | `HH:MM` |
| `'month'` | `YYYY-MM` |

```tsx
import { useState } from 'react';
import { DatePicker } from 'tempest-react-native-sdk/ui';

export function BirthField() {
  const [birth, setBirth] = useState('');
  return (
    <DatePicker
      label="Date of birth"
      value={birth}
      onChange={setBirth}
      max="2026-12-31"
      placeholder="mm/dd/yyyy"
      locale="en-US"
    />
  );
}
```

Picking a day (or month) commits and closes. In the time modes, every pick commits and the
dialog closes on **Concluir** (Done). **Limpar** (Clear) emits `''`.

```tsx
import { useState } from 'react';
import { DatePicker } from 'tempest-react-native-sdk/ui';

export function MeetingField() {
  const [when, setWhen] = useState('');
  return <DatePicker label="Meeting" mode="datetime-local" value={when} onChange={setWhen} locale="en-US" />;
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | — | Value in the `mode` format, or `''`. |
| `onChange` | `(value: string) => void` | — | New value. |
| `mode` | `'date' \| 'datetime-local' \| 'time' \| 'month'` | `'date'` | What to pick. |
| `min` / `max` | `string` | — | `YYYY-MM-DD` (or `YYYY-MM` in `month` mode). |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Display format and labels (`tempest.datePicker.*`, plus the `Calendar` and `TimePicker` keys; they get the raw prop, so they read the catalog too). See [i18n](../modules/i18n.md#how-sdk-components-pick-their-language). |
| `placeholder` | `string` | `tempest.datePicker.placeholder` (`'Selecionar'`) | Empty-field text. |
| `disabled` | `boolean` | `false` | Disables. |
| `label`, `helperText`, `error` | `string` | — | Label, help and error. |
| `containerStyle` | `StyleProp<ViewStyle>` | — | Wrapper style (web `wrapperClassName`), the name `Input` and `Select` use. |
| `wrapperStyle` | `StyleProp<ViewStyle>` | — | Deprecated: use `containerStyle`. |

!!! warning "`min`/`max` only bound date and month"
    In the `time` and `datetime-local` modes, `min` and `max` do not restrict the time.

### `DateRangePicker`

Inline calendar to pick a period, with optional shortcuts and start/end times.

```tsx
import { useState } from 'react';
import { DateRangePicker, RELATIVE_RANGE_PRESETS, type DateRange } from 'tempest-react-native-sdk/ui';

export function PeriodFilter() {
  const [range, setRange] = useState<DateRange>({ start: null, end: null });
  const [preset, setPreset] = useState<string | null>(null);
  return (
    <DateRangePicker
      value={range}
      onChange={(next, detail) => {
        setRange(next);
        setPreset(detail.preset);
      }}
      presets={RELATIVE_RANGE_PRESETS}
      preset={preset}
      numberOfMonths={1}
      withTime
      locale="en-US"
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `DateRange` (`{ start: Date \| null; end: Date \| null }`) | — | Period (controlled). |
| `onChange` | `(range, detail: { preset: string \| null }) => void` | — | `preset` is `null` on a manual pick. |
| `numberOfMonths` | `number` | `2` | How many month grids. |
| `defaultMonth` | `Date` | range start or today | Initial visible month. |
| `minDate` / `maxDate` | `Date` | — | Bounds. |
| `weekStartsOn` | `0 \| 1` | `0` | Sunday or Monday. |
| `presets` | `readonly DateRangePreset[]` | — | Shortcut buttons. |
| `preset` | `string \| null` | — | Id of the active shortcut (to highlight). |
| `withTime` | `boolean` | `false` | Hour and minute pickers. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Names, shortcuts (`tempest.dateRange.*`), hours and month buttons (`tempest.calendar.*`). See [i18n](../modules/i18n.md#how-sdk-components-pick-their-language). |

!!! tip "Two months on a phone"
    The default `numberOfMonths={2}` stacks two grids. On a phone screen, `1` usually fits
    better.

A `DateRangePreset` stores a **function** (`range(now)`), not dates: the period is computed
on press, so a screen left open for hours does not filter by the instant it loaded.
`RELATIVE_RANGE_PRESETS` ships `1h`, `24h`, `7d` and `30d`; their labels come from the i18n
keys in `PRESET_LABEL_KEYS`. To restore a saved id (from the URL or storage), use
`resolveDateRangePreset`, which returns `null` for an unknown id instead of throwing:

```tsx
import { RELATIVE_RANGE_PRESETS, resolveDateRangePreset } from 'tempest-react-native-sdk/ui';

export function restoreRange(savedId: string | null) {
  return resolveDateRangePreset(RELATIVE_RANGE_PRESETS, savedId);
}
```

The step-by-step with the URL is in the [Forms](../tutorial/forms.md) tutorial.

### `TimePicker`

Inline time picker with hour and minute columns (plus AM/PM with `use12Hours`). Always emits
24h `"HH:MM"`.

```tsx
import { useState } from 'react';
import { TimePicker } from 'tempest-react-native-sdk/ui';

export function OpeningTime() {
  const [time, setTime] = useState('09:00');
  return <TimePicker label="Opens at" value={time} onChange={setTime} minuteStep={15} use12Hours locale="en" />;
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | — | 24h `"HH:MM"`, or `''`. |
| `onChange` | `(value: string) => void` | — | New time. |
| `minuteStep` | `number` | `5` | Minute granularity. |
| `use12Hours` | `boolean` | `false` | 1–12 column and AM/PM (still emits 24h). |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Column labels (`tempest.timePicker.*`). See [i18n](../modules/i18n.md#how-sdk-components-pick-their-language). |
| `label`, `helperText`, `disabled` | — | — | Label, help and disabled. |
| `error` | `string` | — | Error under the columns: replaces `helperText`, tints the label and becomes the columns' accessibility hint. |
| `required` | `boolean` | `false` | Asterisk on the label. |

## Other fields

### `SignaturePad`

Signature capture — the "sign here" of a delivery receipt. Strokes become SVG paths, so
`undo` replays the rest and the export stays vector.

```tsx
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { Button, SignaturePad, type SignaturePadHandle } from 'tempest-react-native-sdk/ui';

export function DeliveryReceipt() {
  const pad = useRef<SignaturePadHandle>(null);
  const [empty, setEmpty] = useState(true);
  return (
    <View style={{ gap: 12 }}>
      <SignaturePad
        ref={pad}
        label="Customer signature"
        height={180}
        clearLabel="Clear"
        undoLabel="Undo"
        onEmptyChange={setEmpty}
      />
      <Button
        label="Send receipt"
        disabled={empty}
        onPress={() => {
          const svg = pad.current?.toSVG();
          console.log(svg);
        }}
      />
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `width` | `number` | available width | Surface width. |
| `height` | `number` | `160` | Surface height. |
| `penColor` / `penWidth` | `string` / `number` | theme `text` color / `2` | Stroke. |
| `onBegin` / `onEnd` | `() => void` / `(dataUrl: string) => void` | — | Start and end of each stroke; `onEnd` gets an SVG data URL. |
| `onEmptyChange` | `(isEmpty: boolean) => void` | — | When the surface becomes empty or stops being so. |
| `showActions` | `boolean` | `true` | Clear and Undo buttons. |
| `clearLabel` / `undoLabel` | `string` | `tempest.signaturePad.clear` / `.undo` (`'Limpar'` / `'Desfazer'`) | Button texts. |
| `label` | `string` | `tempest.signaturePad.label` (`'Assinatura'`) | Accessible name. |
| `locale` | `TempestLocale` | provider, else `'pt-BR'` | Language of the built-in labels. See [i18n](../modules/i18n.md#how-sdk-components-pick-their-language). |
| `disabled` | `boolean` | `false` | Blocks drawing. |
| `ref` | `Ref<SignaturePadHandle>` | — | `clear`, `undo`, `isEmpty`, `toSVG`, `toDataURL`, `toBlob`. |

!!! warning "SVG only"
    `toDataURL('image/png')` returns `''` and `toBlob('image/png')` returns `null`:
    rasterizing would need a view-capture module that is not an SDK dependency. Send the SVG
    (`toSVG()`) or the SVG data URL.

!!! info "Inside a `ScrollView`"
    Drawing is a `react-native-gesture-handler` gesture; once the stroke starts, it wins over
    scrolling.

### `IconPicker`

Icon field: an `Input` with a live preview and tappable suggestions that always emits the
canonical slug. Full reference in
[Icons → `IconPicker`](../modules/icons.md#ready-made-icon-field-iconpicker).

## Laying out the form: `Form`, `FormSection`, `FormRow`, `FormActions`

Layout containers for fields. They hold no state and do not validate — that is
[`/forms`](../modules/forms.md)' job.

```tsx
import { Button, Form, FormActions, FormRow, FormSection, Input } from 'tempest-react-native-sdk/ui';

export function AddressForm() {
  return (
    <Form>
      <FormSection title="Address" description="Where we deliver the order" layout="grid" columns={2}>
        <Input label="ZIP code" />
        <Input label="Number" />
        <Input label="Street" />
        <Input label="District" />
      </FormSection>
      <FormRow>
        <Input label="City" />
        <Input label="State" />
      </FormRow>
      <FormActions align="between">
        <Button label="Cancel" variant="ghost" />
        <Button label="Save" />
      </FormActions>
    </Form>
  );
}
```

| Component | Main props | Default |
| --- | --- | --- |
| `Form` | `layout: 'stack' \| 'inline' \| 'grid'`, `columns`, `gap` | `'stack'`, `2`, `4` (16 px) |
| `FormSection` | `title`, `description`, plus `layout`/`columns`/`gap` | `'stack'` |
| `FormRow` | `gap` | `3` (12 px) |
| `FormActions` | `align: 'start' \| 'center' \| 'end' \| 'between'`, `gap` | `'end'`, `2` (8 px) |

A numeric `gap` is a step of the 4 px scale (`4` → 16 px); a string (`"24px"` or `"24"`) is
read as pixels.

!!! info "Difference from the web"
    There is no `<form>` and no submit event, so `Form` has no `onSubmit`: call
    `form.handleSubmit(save)` in the button's `onPress`. With `layout="grid"`, `columns`
    must be a number — a CSS template (`"1fr 2fr"`) falls back to 2 columns.

## Outside `/ui`

| From the web | On native |
| --- | --- |
| `FileUpload`, `ImageCropper` | `tempest-react-native-sdk/media` (system file and image pickers). |
| `Dropzone` | Not applicable: drag-and-drop files do not exist on phones; use `FileUpload`. |
| `CPFInput`, `CNPJInput`, `PhoneInput`, `CEPInput`, `MoneyInput`, `FormField` | `tempest-react-native-sdk/forms` — see [Forms](../modules/forms.md). |

Native variants with the same API (only on their platform):

| `/ui` component | iOS (`/ios`) | Android (`/android`) |
| --- | --- | --- |
| `Select` | `Select` (SwiftUI picker) | — |
| `Switch` | `Switch` (UISwitch) | — |
| `DatePicker` | `DatePicker` (SwiftUI picker) | `MaterialDatePicker` (Material 3) |
| `ToggleGroup` | — | `MaterialChipGroup` (Material 3 chips) |

They throw in development on the wrong platform; pick with `Platform.OS` as in
[Platform APIs](../tutorial/platform-apis.md).

## Accessibility

- `Textarea`, `PasswordInput`, `Switch`, `Checkbox`, `Radio`, `Select` and the sliders use
  `label` as the accessible name; on `Input`, pass `accessibilityLabel` yourself. Without a
  visible label, pass `aria-label` (or `accessibilityLabel`).
- Checkbox, radio, switch and stars expose the role and state (`aria-checked`) that TalkBack
  and VoiceOver read.
- Sliders and the stepper answer the screen reader's adjust actions.
- Do not signal errors by color alone: pass the message in `error`.

## Recap

| Component | Use for |
| --- | --- |
| `Input` / `Textarea` | Short / long text |
| `PasswordInput` | Password with show/hide and strength |
| `PinInput` | Verification code |
| `SearchBar` | Search with a clear button |
| `ChipInput` | A list of typed tags |
| `Select` | One option among a few |
| `Combobox` / `MultiSelect` | One / several options with search |
| `Checkbox` / `Switch` | Boolean |
| `Radio` / `RadioGroup` | One option, all visible |
| `Slider` / `RangeSlider` | Continuous number / range |
| `StepperInput` | Quantity with − and + |
| `RatingStars` | Rating |
| `Calendar` / `DatePicker` / `DateRangePicker` / `TimePicker` | Day / date in a field / period / time |
| `SignaturePad` | Signature |
| `IconPicker` | Pick an icon by slug |
| `Form*` | Lay out the fields on screen |

Next: wire these fields to validation and submission with [Forms (`/forms`)](../modules/forms.md).
