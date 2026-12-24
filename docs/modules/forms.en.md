# Forms (`/forms`)

`tempest-react-native-sdk/forms` handles a form's **state**: values, validation, errors,
submission and dynamic lists. The API uses `react-hook-form`'s names (`useForm`,
`register`, `Controller`, `handleSubmit`, `formState`) but is implemented inside the SDK —
`react-hook-form` is not a dependency. The module also ships the Brazilian masked fields
(`CPFInput`, `CNPJInput`, `PhoneInput`, `CEPInput`, `MoneyInput`), CPF/CNPJ validators, CEP
lookup on ViaCEP and the bridge between API errors and fields.

```tsx
import { FormField, FormProvider, useForm } from 'tempest-react-native-sdk/forms';
```

`/forms` needs no optional peer. `zod` is **optional and yours**: `zodResolver` and
`useZodForm` accept any schema with `safeParse` (zod 3 or 4), so install it if you use them:

```bash
npx expo install zod
```

The visual fields (`Input`, `Select`, `Switch`...) come from `/ui` and are covered in
[Data entry](../components/inputs.md). The step-by-step of a form screen is in the
[Forms](../tutorial/forms.md) tutorial.

!!! info "Difference from the web and from react-hook-form"
    - There is no `<form>`: call `form.handleSubmit(save)` in the button's `onPress`.
    - `register` returns a **controlled** binding (`value` + `onChangeText`), because React
      Native has no DOM input to read from.
    - Errors are keyed by the full path: `errors['address.city']`, not
      `errors.address.city`.
    - The hook re-renders on every change (no proxy subscription like `react-hook-form`).

## `useForm`

Creates the form. Returns the object with `control`, `formState` and the methods.

```tsx
import { FormField, FormProvider, useForm, Controller } from 'tempest-react-native-sdk/forms';
import { Button, Input, Switch } from 'tempest-react-native-sdk/ui';

type Profile = { name: string; email: string; newsletter: boolean };

export function ProfileForm() {
  const form = useForm<Profile>({
    defaultValues: { name: '', email: '', newsletter: false },
    mode: 'onBlur',
  });

  async function save(values: Profile) {
    console.log(values);
  }

  return (
    <FormProvider {...form}>
      <FormField name="name" label="Name" required rules={{ required: 'Enter your name' }}>
        <Input />
      </FormField>
      <FormField
        name="email"
        label="Email"
        rules={{
          required: 'Enter your email',
          pattern: { value: /^[^@\s]+@[^@\s]+$/, message: 'Invalid email' },
        }}>
        <Input keyboardType="email-address" autoCapitalize="none" />
      </FormField>
      <Controller
        name="newsletter"
        control={form.control}
        render={({ field }) => (
          <Switch label="Receive news" checked={Boolean(field.value)} onChange={field.onChange} />
        )}
      />
      <Button
        label={form.formState.isSubmitting ? 'Saving...' : 'Save'}
        disabled={form.formState.isSubmitting}
        onPress={form.handleSubmit(save)}
      />
    </FormProvider>
  );
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultValues` | `Partial<TValues>` | `{}` | Initial values (and the `isDirty` baseline). |
| `values` | `TValues` | — | External values; when they really change, the form resets to them. |
| `resolver` | `Resolver<TValues>` | — | Validates everything at once (see `zodResolver`). |
| `mode` | `'onSubmit' \| 'onBlur' \| 'onChange' \| 'onTouched' \| 'all'` | `'onSubmit'` | When to validate the first time. |
| `reValidateMode` | `'onChange' \| 'onBlur' \| 'onSubmit'` | `'onChange'` | When to revalidate after the first submit. |
| `criteriaMode` | `'firstError' \| 'all'` | `'firstError'` | Passed to the `resolver`. With `zodResolver` and `'all'`, the field error is still the first issue (`type`/`message`) and `types` lists all of them. |
| `context` | `unknown` | — | Passed to the `resolver`. |

| Returns | What it does |
| --- | --- |
| `formState` | `errors`, `isDirty`, `dirtyFields`, `touchedFields`, `isSubmitting`, `isSubmitted`, `isSubmitSuccessful`, `submitCount`, `isValid`, `isValidating`. |
| `handleSubmit(onValid, onInvalid?)` | Returns the `onPress` function: validates, focuses the first invalid field and calls `onValid(values)` or `onInvalid(errors)`. |
| `register(name, rules?)` | Controlled binding for a `TextInput`/`Input`. |
| `control` | The form store, for `Controller`, `useWatch`, `useFormState`, `useFieldArray`. |
| `watch(name?)` / `getValues(name?)` | Reads one value (or all). |
| `setValue(name, value, { shouldValidate?, shouldDirty?, shouldTouch? })` | Writes a value. |
| `setError(name \| 'root', { type, message }, { shouldFocus? })` / `clearErrors(name?)` | Manual errors. |
| `trigger(name?)` | Validates now; returns `Promise<boolean>`. |
| `reset(values?, { keepErrors?, keepDirty? })` / `resetField(name)` | Back to the initial state. |
| `setFocus(name)` / `getFieldState(name)` / `unregister(name)` | Focus, one field's state, remove a field. |

### `isValid` and the submit button

Like react-hook-form, the form is validated **silently** (no error shown) on mount and
after every value change, and `formState.isValid` reflects that validation. A form with an
empty required field starts with `isValid: false`, so `disabled={!isValid}` blocks sending
without painting the field red too early:

```tsx
import { FormField, FormProvider, useForm } from 'tempest-react-native-sdk/forms';
import { Button, Input } from 'tempest-react-native-sdk/ui';

export function NewsletterForm() {
  const form = useForm<{ email: string }>({ defaultValues: { email: '' } });
  const { isValid, isSubmitting } = form.formState;
  return (
    <FormProvider {...form}>
      <FormField name="email" label="E-mail" rules={{ required: 'Informe o e-mail' }}>
        <Input autoCapitalize="none" />
      </FormField>
      <Button
        label="Assinar"
        disabled={!isValid || isSubmitting}
        onPress={form.handleSubmit((values) => console.log(values))}
      />
    </FormProvider>
  );
}
```

!!! warning "`isValid` no longer starts `true`"
    Up to the previous version, `isValid` was `true` before the first validation, even
    with an empty required field. Now it starts `false` and turns `true` as soon as the
    silent validation on mount passes; a test that expected `true` on the first render has
    to wait for that validation.

!!! warning "Errors inside `onValid` propagate"
    If `onValid` throws, `handleSubmit` sets `isSubmitSuccessful: false` and rethrows — in
    `onPress` that becomes an unhandled promise rejection. Use `try/catch` inside your
    handler (see `applyApiFieldErrors` below).

### `register`

For a standalone text field without `FormField`. Since the binding is controlled, pass
`value` and `onChangeText`:

```tsx
import { useForm } from 'tempest-react-native-sdk/forms';
import { Input } from 'tempest-react-native-sdk/ui';

export function RegisterExample() {
  const form = useForm<{ city: string }>({ defaultValues: { city: '' } });
  const city = form.register('city', { minLength: { value: 2, message: 'Too short' } });
  return (
    <Input
      label="City"
      value={String(city.value ?? '')}
      onChangeText={city.onChangeText}
      onBlur={city.onBlur}
      error={form.formState.errors.city?.message}
    />
  );
}
```

`register` returns `{ name, value, onChangeText, onChange, onBlur, ref }`; `onChange` takes
the raw value or an event.

### Field rules (`FieldRules`)

Used by `register`, `Controller` and `FormField` when no `resolver` covers the field:

| Rule | Type |
| --- | --- |
| `required` | `boolean \| string` (the string is the message) |
| `min` / `max` | `number \| { value: number; message: string }` |
| `minLength` / `maxLength` | `number \| { value: number; message: string }` |
| `pattern` | `RegExp \| { value: RegExp; message: string }` |
| `validate` | `(value, values) => boolean \| string \| undefined` (or a `Promise`) — a `string` is the error message |

## `FormProvider` and `FormField`

`FormProvider` publishes the form to the components below: `<FormProvider {...form}>`.
`FormField` binds **one** control to the form without a `Controller` per field: it injects
`value`, `onChange`, `onChangeText`, `onBlur`, `ref`, `label`, `helperText`, `error` and
`required` into the child. It works with `Input`, `Textarea`, `PasswordInput`, the masked
fields and any control with `value` + `onChange`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `FieldPath<TValues>` | — | Field name; dotted paths work (`address.city`). |
| `label` | `ReactNode` | — | Passed to the child. |
| `helperText` | `ReactNode` | — | Passed when there is no error (also as `hint`). |
| `required` | `boolean` | — | Asterisk on the child (the rule goes in `rules`). |
| `rules` | `FieldRules` | — | Field rules. |
| `control` | `Control` | from `FormProvider` | Explicit control, outside a provider. |
| `children` | `ReactElement` | — | The control to render (a single one). |

!!! warning "Outside a `FormProvider`"
    `FormField`, `Controller`, `useController`, `useWatch`, `useFormState` and
    `useFieldArray` need a `control` — as a prop or from a `FormProvider` above. Without
    either, they throw `Error('No form to bind to: ...')` on render.

## `Controller` and `useController`

For controls whose contract is not `value` + `onChange(value)`, such as `Switch` and
`Checkbox` (`checked`), use `Controller` (see `newsletter` in the `useForm` example) or the
`useController` hook:

```tsx
import { useController } from 'tempest-react-native-sdk/forms';
import { Checkbox } from 'tempest-react-native-sdk/ui';

export function AgreeField() {
  const { field, fieldState } = useController({ name: 'agree', rules: { required: 'Accept the terms' } });
  return (
    <Checkbox
      label={fieldState.error?.message ?? 'I accept the terms'}
      checked={Boolean(field.value)}
      onChange={field.onChange}
    />
  );
}
```

| Option | Type | Description |
| --- | --- | --- |
| `name` | `FieldPath<TValues>` | Field. |
| `control` | `Control` | Optional inside a `FormProvider`. |
| `rules` | `FieldRules` | Field rules. |
| `defaultValue` | `unknown` | Value while the field has none. |

Returns `{ field, fieldState, formState }`: `field` has `name`, `value`, `onChange`,
`onBlur` and `ref`; `fieldState` has `invalid`, `isDirty`, `isTouched` and `error`.
`Controller` is the same hook as a component, with `render`.

## `useFormContext`, `useFormState` and `useWatch`

For child components that read the form without receiving it as a prop:

```tsx
import { useFormContext, useFormState, useWatch } from 'tempest-react-native-sdk/forms';
import { Button } from 'tempest-react-native-sdk/ui';

type Profile = { name: string; email: string; newsletter: boolean };

export function SubmitBar() {
  const form = useFormContext<Profile>();
  const { isDirty, isSubmitting } = useFormState();
  const name = useWatch({ name: 'name' });
  if (!form) return null;
  return (
    <Button
      label={`Save ${String(name ?? '')}`}
      disabled={!isDirty || isSubmitting}
      onPress={form.handleSubmit((values) => console.log(values))}
    />
  );
}
```

- `useFormContext()` — the form of the nearest `FormProvider`, typed
  `UseFormReturn<T> | null`.
- `useFormState({ control? })` — the `formState`, without owning the form.
- `useWatch({ name?, control?, defaultValue? })` — one value (or all) that re-renders only
  when that slice changes.

!!! warning "`useFormContext` outside the provider"
    Outside a `FormProvider`, `useFormContext` returns `null`, and its type
    (`UseFormReturn<T> | null`) makes you handle it, like the example's
    `if (!form) return null` (after the hooks, so their order does not change). Code that
    relied on the non-null type now needs that check.

## `useFieldArray`

Dynamic lists (`items.0.product`, `items.1.product`...). Each item has a stable `id` to use
as `key`.

```tsx
import { FormField, FormProvider, useFieldArray, useForm } from 'tempest-react-native-sdk/forms';
import { Button, FormRow, Input } from 'tempest-react-native-sdk/ui';

type Order = { items: { product: string; qty: number }[] };

export function OrderItems() {
  const form = useForm<Order>({ defaultValues: { items: [{ product: '', qty: 1 }] } });
  const { fields, append, remove } = useFieldArray<{ product: string; qty: number }, Order>({
    name: 'items',
    control: form.control,
  });
  return (
    <FormProvider {...form}>
      {fields.map((item, index) => (
        <FormRow key={item.id}>
          <FormField name={`items.${index}.product`} label="Product">
            <Input />
          </FormField>
          <Button label="Remove" variant="ghost" onPress={() => remove(index)} />
        </FormRow>
      ))}
      <Button label="Add item" variant="secondary" onPress={() => append({ product: '', qty: 1 })} />
    </FormProvider>
  );
}
```

| Returns | Signature |
| --- | --- |
| `fields` | `(TItem & { id: string })[]` |
| `append` / `prepend` | `(value: TItem \| TItem[]) => void` |
| `insert` | `(index, value: TItem \| TItem[]) => void` |
| `remove` | `(index?: number \| number[]) => void` — without an index, removes all |
| `update` | `(index, value: TItem) => void` |
| `replace` | `(values: TItem[]) => void` |
| `move` / `swap` | `(from, to) => void` / `(a, b) => void` |

`keyName` renames the key (`id` by default).

## Validation with zod: `useZodForm`, `zodResolver`, `validateForm`

`useZodForm(schema, options)` is `useForm` with the resolver already wired and the types
taken from the schema:

```tsx
import { z } from 'zod';
import { FormField, FormProvider, useZodForm } from 'tempest-react-native-sdk/forms';
import { Button, Input, PasswordInput } from 'tempest-react-native-sdk/ui';

const signUpSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'At least 8 characters'),
});

export function SignUp() {
  const form = useZodForm(signUpSchema, { defaultValues: { email: '', password: '' } });
  return (
    <FormProvider {...form}>
      <FormField name="email" label="Email">
        <Input autoCapitalize="none" />
      </FormField>
      <FormField name="password" label="Password">
        <PasswordInput />
      </FormField>
      <Button label="Create account" onPress={form.handleSubmit((values) => console.log(values))} />
    </FormProvider>
  );
}
```

- `zodResolver(schema)` — the resolver, to pass to `useForm({ resolver })` (same shape as
  `@hookform/resolvers/zod`).
- `validateForm(schema, values)` — validates outside a form and returns
  `{ success: true, data, errors: {} }` or `{ success: false, errors }`, with `errors` as a
  `Record<path, message>` (the first error per path wins).

```tsx
import { z } from 'zod';
import { useForm, validateForm, zodResolver } from 'tempest-react-native-sdk/forms';

const signUpSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'At least 8 characters'),
});

export function useSignUpWithResolver() {
  return useForm({ resolver: zodResolver(signUpSchema), defaultValues: { email: '', password: '' } });
}

export function checkOutsideForm(values: unknown) {
  const result = validateForm(signUpSchema, values);
  if (!result.success) {
    console.log(result.errors.email);
    return null;
  }
  return result.data.email;
}
```

!!! info "Input and output types"
    The form is typed by the schema's **input** (`SchemaInput`), and at runtime
    `handleSubmit` receives the `safeParse` **output** (with `transform`/`coerce`
    applied). If the schema transforms values, convert the type in the handler.

### Every issue of a field: `criteriaMode: 'all'`

With `criteriaMode: 'all'`, `zodResolver` keeps the **first** issue as `type`/`message`
(what `FormField` shows) and lists every issue of the field in `FieldError.types`
(`MultipleFieldErrors`), keyed by zod code; a repeated code becomes an array:

```tsx
import { z } from 'zod';
import { useForm, zodResolver, type MultipleFieldErrors } from 'tempest-react-native-sdk/forms';

const passwordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Mínimo de 8 caracteres')
      .regex(/[0-9]/, 'Inclua um número'),
    confirm: z.string(),
  })
  .refine((values) => values.password === values.confirm, { message: 'As senhas não conferem' });

export function usePasswordForm() {
  return useForm({
    resolver: zodResolver(passwordSchema),
    criteriaMode: 'all',
    defaultValues: { password: '', confirm: '' },
  });
}

export function passwordProblems(types: MultipleFieldErrors | undefined): string[] {
  return Object.values(types ?? {}).flatMap((value) =>
    typeof value === 'string' ? [value] : Array.isArray(value) ? value : []
  );
}
```

For a password `'abc'`, `errors.password?.types` holds both issues (the `min` and the
`regex`), each under the code zod gave it, ready for a requirements list.

!!! note "Error at the object root"
    A zod issue without a path (the whole-object `refine` in the example above) lands in
    `errors.root`, the same key `setError('root', ...)` writes, so a single `errors.root`
    shows both. `validateForm` still uses `'_root'` in that case (web SDK parity).

## Brazilian masked fields

`CPFInput`, `CNPJInput`, `PhoneInput` and `CEPInput` are the `/ui` `Input` with a mask and
the right keyboard (numeric, phone or, for `CNPJInput`, text). `onChange` receives the **masked** string; `value`
and `onChange` are optional so they work inside `FormField`, which injects both.

```tsx
import {
  CEPInput,
  CNPJInput,
  CPFInput,
  FormField,
  FormProvider,
  PhoneInput,
  unmask,
  useForm,
  validateCNPJ,
  validateCPF,
} from 'tempest-react-native-sdk/forms';
import { Button } from 'tempest-react-native-sdk/ui';

type Customer = { cpf: string; cnpj: string; phone: string; cep: string };

export function CustomerForm() {
  const form = useForm<Customer>({ defaultValues: { cpf: '', cnpj: '', phone: '', cep: '' } });
  return (
    <FormProvider {...form}>
      <FormField name="cpf" label="CPF" rules={{ validate: (v) => validateCPF(String(v)) || 'Invalid CPF' }}>
        <CPFInput />
      </FormField>
      <FormField name="cnpj" label="CNPJ" rules={{ validate: (v) => validateCNPJ(String(v)) || 'Invalid CNPJ' }}>
        <CNPJInput />
      </FormField>
      <FormField name="phone" label="Mobile">
        <PhoneInput />
      </FormField>
      <FormField name="cep" label="CEP">
        <CEPInput />
      </FormField>
      <Button label="Save" onPress={form.handleSubmit((v) => console.log(unmask(v.cpf)))} />
    </FormProvider>
  );
}
```

| Function | What it does |
| --- | --- |
| `validateCPF(value)` | Checks the check digits; accepts masked or raw; rejects all-equal digits. |
| `validateCNPJ(value)` | Same for a CNPJ, numeric or alphanumeric, case-insensitively. |
| `formatCEP(value)` | `00000-000`, progressive for partial input. |
| `formatCNPJ(value)` | `00.000.000/0000-00`, progressive; letters are upper-cased (`12.ABC.345/01DE-35`). |
| `unmask(value)` | Strips the mask: the digits, plus the letters of an alphanumeric CNPJ upper-cased — use it before sending to the API. |

!!! info "Alphanumeric CNPJ"
    `validateCNPJ`, `formatCNPJ`, `unmask` and `CNPJInput` accept the Receita Federal's
    alphanumeric CNPJ (IN RFB 2.229/2024, letters in the first 12 positions, e.g.
    `12.ABC.345/01DE-35`), case-insensitively: `formatCNPJ('12abc34501de35')` returns
    `12.ABC.345/01DE-35` and `unmask` returns `12ABC34501DE35`. The last two characters are
    still numeric, and an all-digit CNPJ validates as before. That is why `CNPJInput` opens
    the **text** keyboard with `autoCapitalize="characters"`, not the numeric one.

!!! tip "Other masks"
    `formatCPF`, `formatPhone` and the `FormatPhoneOptions` type also come from
    `tempest-react-native-sdk/forms` (the same functions as `/utils`), so every form mask
    is one import away. `formatCpf` from `/utils` is a deprecated alias of `formatCPF`.

## Money: `MoneyInput`, `useMoneyMask`, `centsFromDigits`

`MoneyInput` is a bank-app style amount field: digits enter from the right as cents (`1` →
`R$ 0,01`), Backspace removes the last digit and a paste keeps only digits. The value is
always in **integer cents**.

```tsx
import { useState } from 'react';
import { MoneyInput } from 'tempest-react-native-sdk/forms';

export function PriceField() {
  const [cents, setCents] = useState(0);
  return <MoneyInput label="Price" value={cents} onChange={setCents} maxCents={1_000_000_00} />;
}
```

Without `nullable`, clearing everything emits `0`; with `nullable`, it emits `null` — use it
for an optional field:

```tsx
import { useState } from 'react';
import { MoneyInput } from 'tempest-react-native-sdk/forms';

export function OptionalDiscount() {
  const [cents, setCents] = useState<number | null>(null);
  return <MoneyInput label="Discount (optional)" nullable value={cents} onChange={setCents} />;
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` (or `number \| null` with `nullable`) | — | Amount in cents. |
| `onChange` | `(cents) => void` | — | New amount in cents. |
| `nullable` | `boolean` | `false` | An empty field emits `null` instead of `0`. |
| `currency` | `string` (ISO 4217) | `'BRL'` | Currency. |
| `locale` | `string` (BCP 47) | `'pt-BR'` | Formatting. |
| `maxCents` | `number` | `Number.MAX_SAFE_INTEGER` | Ceiling; digits that would pass it are dropped. |
| `name` / `nameFormat` | — | — | Accepted for parity and ignored (there is no `FormData`). |
| ... | `InputProps` | — | `label`, `helperText`, `error`... |

For another field (a `TextInput` of yours), `useMoneyMask` returns the props to spread —
`value`, `onChangeText`, `selection` (which pins the caret at the end), `inputMode` and
`keyboardType`:

```tsx
import { useState } from 'react';
import { useMoneyMask } from 'tempest-react-native-sdk/forms';
import { Input } from 'tempest-react-native-sdk/ui';

export function CustomMoneyField() {
  const [cents, setCents] = useState<number | null>(null);
  const mask = useMoneyMask({ value: cents, onChange: setCents, currency: 'USD', locale: 'en-US' });
  return <Input label="Amount" {...mask} />;
}
```

`centsFromDigits(text, maxCents?)` is the pure conversion behind it: `'R$ 12,34'` → `1234`;
no digit (or only zeros) → `null`. It throws `RangeError` when `maxCents` is negative or
`NaN`.

## CEP: `useViaCEP`

Looks up the address of a Brazilian CEP (postal code) on ViaCEP. A new lookup aborts the
previous one, and unmounting aborts the pending one.

```tsx
import { useState } from 'react';
import { View } from 'react-native';
import { CEPInput, useViaCEP } from 'tempest-react-native-sdk/forms';
import { ThemedText } from 'tempest-react-native-sdk/ui';

export function AddressLookup() {
  const [cep, setCep] = useState('');
  const viaCep = useViaCEP();
  return (
    <View style={{ gap: 8 }}>
      <CEPInput
        label="CEP"
        value={cep}
        onChange={(value) => {
          setCep(value);
          if (value.length === 9) void viaCep.lookup(value);
        }}
        error={viaCep.error ?? undefined}
        helperText={viaCep.loading ? 'Looking up the address...' : undefined}
      />
      {viaCep.data ? (
        <ThemedText>
          {viaCep.data.logradouro}, {viaCep.data.bairro} — {viaCep.data.localidade}/{viaCep.data.uf}
        </ThemedText>
      ) : null}
    </View>
  );
}
```

| Returns | Type | Description |
| --- | --- | --- |
| `lookup(cep)` | `(cep: string) => Promise<ViaCEPResult \| null>` | Looks up; accepts masked or raw. |
| `data` | `ViaCEPResult \| null` | `cep`, `logradouro`, `complemento`, `bairro`, `localidade`, `uf`... |
| `loading` | `boolean` | Lookup in flight. |
| `error` / `errorCode` | `string \| null` / `'invalid' \| 'not-found' \| 'unavailable' \| null` | Ready message / reason. |
| `reset()` | `() => void` | Cancels and clears everything. |

Messages follow the `I18nProvider` (`pt*` → Portuguese, anything else → English; Portuguese
without a provider). Override them with `useViaCEP({ messages: { 'not-found': '...' } })`;
the built-in ones are in `VIACEP_MESSAGES`.

!!! info "Network"
    The hook does not throw: a network failure or a non-OK response becomes
    `errorCode: 'unavailable'`. A CEP with fewer than 8 digits becomes `'invalid'` without a
    request. Every failed lookup (`invalid`, `not-found`, `unavailable`) clears `data`, so
    the form never shows the previous CEP's address next to the error.

## API errors on fields: `applyApiFieldErrors`

When the backend rejects the submission with per-field errors (`ApiError.fields`, from
`tempest-react-native-sdk/http`), `applyApiFieldErrors` copies each message onto the right
field with `type: 'server'` and focuses the first one. Names the form does not render come
back in `unmatched` for you to show in a banner. Any other error marks nothing.

```tsx
import { useState } from 'react';
import { applyApiFieldErrors, FormField, FormProvider, useForm } from 'tempest-react-native-sdk/forms';
import { Button, Input, ThemedText } from 'tempest-react-native-sdk/ui';

type NewUser = { email: string; username: string };

export function NewUserForm({ createUser }: { createUser: (values: NewUser) => Promise<void> }) {
  const form = useForm<NewUser>({ defaultValues: { email: '', username: '' } });
  const [banner, setBanner] = useState<string | null>(null);

  async function save(values: NewUser) {
    try {
      await createUser(values);
    } catch (error) {
      const { unmatched } = applyApiFieldErrors(form, error);
      const rest = Object.values(unmatched);
      setBanner(rest.length > 0 ? rest.join('\n') : null);
    }
  }

  return (
    <FormProvider {...form}>
      {banner ? <ThemedText>{banner}</ThemedText> : null}
      <FormField name="email" label="Email">
        <Input />
      </FormField>
      <FormField name="username" label="Username">
        <Input />
      </FormField>
      <Button label="Create" onPress={form.handleSubmit(save)} />
    </FormProvider>
  );
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `fields` | `Iterable<string>` | names with a defined value | Fields the form renders. |
| `focus` | `boolean` | `true` | Focuses the first marked field. |

Returns `{ marked: string[]; unmatched: Record<string, string> }`. For the general error
text, combine it with `describeApiError` from `/http`, as in the
[forms tutorial](../tutorial/forms.md).

!!! tip "Field without an initial value"
    Without `fields`, a name only counts as "part of the form" when its value is not
    `undefined`. Give `defaultValues` for every field, or pass `fields` explicitly.

## `createFormControl`

The store behind `useForm`, without React: handy to test validation rules or build a form
outside a component.

```tsx
import { createFormControl } from 'tempest-react-native-sdk/forms';

export const standaloneControl = createFormControl<{ q: string }>({ defaultValues: { q: '' } });
```

## Recap

| Piece | What for |
| --- | --- |
| `useForm` + `FormProvider` + `FormField` | A form with bound fields and no manual wiring |
| `Controller` / `useController` | Controls with a different contract (`checked`) |
| `useWatch` / `useFormState` / `useFormContext` | Read the form from a child component |
| `useFieldArray` | Dynamic lists |
| `useZodForm` / `zodResolver` / `validateForm` | Validation with a zod schema |
| `CPFInput` / `CNPJInput` / `PhoneInput` / `CEPInput` | Brazilian masked fields |
| `validateCPF` / `validateCNPJ` / `unmask` | Validate and strip documents (numeric or alphanumeric CNPJ) |
| `formState.isValid` | Silent validation from mount: `disabled={!isValid}` works |
| `criteriaMode: 'all'` + `FieldError.types` | Every issue of a field |
| `MoneyInput` / `useMoneyMask` | Amount in cents, bank-app style |
| `useViaCEP` | Address from a CEP |
| `applyApiFieldErrors` | Backend errors on the right fields |

Related: [Data entry](../components/inputs.md) · [Actions](../components/actions.md) ·
[Forms tutorial](../tutorial/forms.md).
