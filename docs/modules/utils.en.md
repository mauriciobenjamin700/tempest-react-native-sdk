# Utilities (`/utils`)

Small functions every app ends up writing — format money, dates and phone numbers, group a
list, debounce a search, export a CSV — written once, tested, with the traps already handled
(time zones, a `null` that renders as `R$ 0,00`, formulas injected into a spreadsheet).

```tsx
import { formatCurrency, formatDate, groupBy, toCsv } from 'tempest-react-native-sdk/utils';
```

## Installation

Almost everything is plain JavaScript. Two exceptions:

- `randomId` uses `expo-crypto` (**optional peer**) for secure UUIDs — Hermes has no
  `crypto.randomUUID`. Without the module it falls back to a timestamp + `Math.random()` id.
- `storage` and `createJsonStorage` write to AsyncStorage
  (`@react-native-async-storage/async-storage`, a required peer of the SDK).

```bash
npx expo install expo-crypto
```

## Absent values — one answer

Every reading formatter answers `null`/`undefined` (and `NaN`/`Infinity`) with **`—`** (the
`ABSENT_TEXT` constant), never with `R$ 0,00`, `NaN%` or an exception. A blank cell says
"does not apply"; a `—` says "the value is missing". Change the text with `{ fallback }`:

```tsx
import { Text, View } from 'react-native';

import { formatCurrency, formatDate, relativeTime } from 'tempest-react-native-sdk/utils';

type Order = { id: string; customer: string; total: number | null; createdAt: string };

export function OrderRow({ order }: { order: Order }) {
  return (
    <View>
      <Text>{order.customer}</Text>
      <Text>{formatCurrency(order.total)}</Text>
      <Text>{formatDate(order.createdAt)}</Text>
      <Text>{relativeTime(order.createdAt, { locale: 'en' })}</Text>
    </View>
  );
}
```

!!! info "Absent vs. invalid"
    The date formatters tell the two apart: absent answers the fallback (`—`), but a value
    that is **present and invalid** (`"banana"`) answers `""`. In a log, "nobody filled
    this in" and "what they filled in is broken" are different findings.

## Numbers and money

```tsx
import {
  ABSENT_TEXT,
  clamp,
  formatBytes,
  formatCents,
  formatCompactNumber,
  formatCurrency,
  formatPercent,
  percentOf,
} from 'tempest-react-native-sdk/utils';

export function numbers(): string[] {
  return [
    formatCurrency(1234.56), // "R$ 1.234,56"
    formatCurrency(null, { fallback: 'no value' }), // "no value"
    formatCents(1234), // "R$ 12,34"
    formatCents(500, { currency: 'USD', locale: 'en-US' }), // "$5.00"
    formatPercent(0.9874, { locale: 'en' }), // "98.7%"
    formatPercent(0.99996, { decimals: 2, mode: 'truncate' }), // "99,99%"
    formatPercent(percentOf(3, 4) / 100), // "75,0%"
    formatCompactNumber(1234), // "1.2K"
    formatCompactNumber(1234, 'pt-BR'), // "1,2 mil"
    formatBytes(1536), // "1.5 KB"
    formatBytes(1536, 2), // "1.5 KB" (trailing zeros drop)
    String(clamp(120, 0, 100)), // "100"
    ABSENT_TEXT, // "—"
  ];
}
```

| Function | Signature | What it does |
| --- | --- | --- |
| `formatCurrency` | `(value, options?: FormatFallbackOptions) => string` | Brazilian Real (`pt-BR`, BRL), from the major unit. |
| `formatCents` | `(cents, options?: FormatCentsOptions) => string` | Currency from **integer cents**, never through a float. `currency` defaults to `'BRL'`, `locale` to `'pt-BR'`. |
| `formatPercent` | `(fraction, options?: FormatPercentOptions) => string` | A `0…1` fraction as a percentage. `decimals` defaults to `1`, `mode` is `'round'` or `'truncate'`, `locale` defaults to `'pt-BR'`. |
| `percentOf` | `(part, total) => number` | A `0…100` percentage; a zero or non-finite base gives `0`. Not capped at 100. |
| `formatCompactNumber` | `(value, locale = 'en-US', options?) => string` | Compact notation (`1.2K`, `1,2 mil`). |
| `formatBytes` | `(bytes, decimals = 1, options?) => string` | Base 1024 (B, KB, MB, GB, TB). Trailing zeros are dropped. |
| `clamp` | `(value, min, max) => number` | Clamps to `[min, max]`; tolerates `min > max`. |

!!! tip "Money that travels in cents uses `formatCents`"
    Payment gateways and `MoneyInput` work in cents. Dividing by 100 before formatting is a
    float, and at the top of the safe-integer range it loses the last cent. `formatCents`
    formats from the digits.

!!! tip "`mode: 'truncate'` for model confidence"
    Rounded, `0.99996` at two decimals reads `"100,00%"` — certainty the model never
    claimed. Truncated, `"99,99%"`.

## Dates and times

```tsx
import {
  formatDate,
  formatDateForInput,
  formatDateTime,
  formatDateTimeForInput,
  formatTime,
  relativeDayLabel,
  relativeTime,
} from 'tempest-react-native-sdk/utils';

export function dates(): string[] {
  const now = new Date(2026, 4, 16, 12);
  return [
    formatDate('2026-11-16'), // "16/11/2026" in any time zone
    formatDateTime('2026-05-16T12:00:00Z'), // "16/05/2026, 09:00" in São Paulo
    formatTime('08:05:00'), // "08:05"
    formatDateForInput(new Date()), // "2026-12-22"
    formatDateTimeForInput('2026-05-16T22:00:00-03:00'), // "2026-05-16T22:00" in São Paulo
    relativeTime(new Date(Date.now() - 90_000), { locale: 'en' }), // "2m ago"
    relativeTime('2026-05-17T10:00:00Z', { locale: 'en', now }), // "in 19h" in São Paulo
    relativeDayLabel('2026-05-15', { now, locale: 'en' }), // "Yesterday"
    relativeDayLabel(new Date(), { locale: 'en', labels: { today: 'Now' } }), // "Now"
  ];
}
```

| Function | Output | Absent | Note |
| --- | --- | --- | --- |
| `formatDate` | `dd/MM/yyyy` | `—` | A bare `yyyy-MM-dd` shows the day it names in every time zone. |
| `formatDateTime` | `dd/MM/yyyy HH:mm` | `—` | Same contract; a bare `yyyy-MM-dd` shows at `00:00`. |
| `formatTime` | `HH:mm` | `—` | Takes an instant, a `Date` or a time of day (`"14:30:00"`, FastAPI's `time`). A date with no time gives `""`. |
| `formatDateForInput` | `yyyy-MM-dd` | `""` | **Local** calendar parts, not `toISOString()`. |
| `formatDateTimeForInput` | `yyyy-MM-ddTHH:mm` | `""` | Same, seconds dropped. |
| `relativeTime` | `"2h ago"`, `"in 3d"` | — | `locale` `'pt-BR'` (default) or `'en'`; optional `now`. |
| `relativeDayLabel` | `"Today"`, `"Yesterday"` or the date | `—` | For headers of a list grouped by day; compares local calendar days. |

!!! warning "`relativeTime` doesn't handle absent values"
    Unlike the others, `relativeTime` doesn't accept `null` and has no `fallback`: a string
    that is not a date produces `"in NaNy"`. Validate before calling it.

!!! info "Difference from web"
    On the web `formatDateForInput` and `formatDateTimeForInput` feed `<input type="date">`
    and `<input type="datetime-local">`. React Native has no such inputs: use the values to
    prefill a `TextInput`, a form field or whatever serialization your `DatePicker` expects.
    The format and the local-time-zone rule are the same.

!!! tip "Dates are formatted in `pt-BR`"
    `formatDate`, `formatDateTime` and `formatTime` always use the `pt-BR` pattern. For
    another locale, use a module-level `Intl.DateTimeFormat`.

## Brazilian documents and phone numbers

```tsx
import { formatCPF, formatPhone, formatPhoneBR, onlyDigits } from 'tempest-react-native-sdk/utils';

export function masks(): string[] {
  return [
    formatCPF('12345678909'), // "123.456.789-09"
    formatCPF('1234567'), // "123.456.7"
    formatPhone('1191234', { mobile: true }), // "(11) 91234"
    formatPhoneBR('11912345678'), // "(11) 91234-5678"
    onlyDigits('(11) 91234-5678'), // "11912345678"
  ];
}
```

| Function | What it does |
| --- | --- |
| `formatCPF` | The `XXX.XXX.XXX-XX` mask applied to partial digits. |
| `formatCpf` | **Deprecated**: alias of `formatCPF` (identical output), kept for compatibility. Use `formatCPF`. |
| `formatPhone(value, { mobile? })` | `(XX) XXXX-XXXX` or `(XX) XXXXX-XXXX` by length; with `mobile: true`, groups `5+4` from the first digit and inserts the missing `9`. |
| `formatPhoneBR` | Length-based mask, without the `mobile` option. |
| `onlyDigits` | Strips every non-digit. |

!!! tip "Mobile-only field: `formatPhone(v, { mobile: true })`"
    Without `mobile`, a half-typed mobile number renders as a landline (`(11) 9123-4`) and
    the hyphen jumps when the 11th digit arrives. With `mobile`, it stays put.

Validation (`validateCPF`, `validateCNPJ`), the CNPJ (numeric or alphanumeric) and CEP
masks (`formatCNPJ`, `formatCEP`) and the ready-made fields (`CPFInput`, `CNPJInput`,
`CEPInput`) live in `/forms`, which also re-exports `formatCPF`, `formatPhone` and
`FormatPhoneOptions`.

## Strings

```tsx
import { camelCase, capitalize, foldText, kebabCase, pluralize, slugify, truncate } from 'tempest-react-native-sdk/utils';

export function strings(): string[] {
  return [
    slugify('São Paulo / Centro'), // "sao-paulo-centro"
    truncate('The quick brown fox', 12), // "The quick b…"
    capitalize('hello world'), // "Hello world"
    camelCase('foo-bar_baz'), // "fooBarBaz"
    kebabCase('APIResponse'), // "api-response"
    pluralize(2, 'person', 'people'), // "people"
    foldText('Usuários'), // "usuarios"
  ];
}
```

`truncate(input, max, suffix = '…')` counts the suffix inside `max`. `pluralize` without a
plural appends `s`. `foldText` strips diacritics and lowercases — the normalization the
SDK's searches use, so "joao" finds "João".

## Arrays, objects and sorting

```tsx
import { chunk, compareValues, deepMerge, groupBy, omit, pick, range, uniqueBy } from 'tempest-react-native-sdk/utils';

type User = { id: number; name: string; city: string; password?: string };

export function collections(users: User[]) {
  const byCity = groupBy(users, (u) => u.city);
  const unique = uniqueBy(users, (u) => u.id);
  const pages = chunk(unique, 20);
  const indexes = range(0, 5);
  const sorted = [...users].sort((a, b) => compareValues(a.name, b.name));
  const publicUser = omit(users[0] as User, ['password']);
  const summary = pick(users[0] as User, ['id', 'name']);
  return { byCity, pages, indexes, sorted, publicUser, summary };
}

type Config = { api: { url: string; timeoutMs: number }; tags: string[] };

export function configuration(): Config {
  const base: Config = { api: { url: 'https://api.example.com', timeoutMs: 5000 }, tags: ['a'] };
  return deepMerge(base, { api: { timeoutMs: 10_000 } });
}
```

| Function | What it does |
| --- | --- |
| `groupBy(items, key)` | `Record<key, T[]>`. |
| `uniqueBy(items, key)` | Keeps the first occurrence of each key. |
| `chunk(items, size)` | Slices of `size`; throws `RangeError` when `size < 1`. |
| `range(start, end, step = 1)` | `end` is exclusive; a step in the wrong direction gives `[]`. |
| `compareValues(a, b)` | Type-aware comparator: numbers as numbers, dates by instant, strings in natural order (`"item 2"` before `"item 10"`); `null`/`undefined` first. |
| `pick(obj, keys)` / `omit(obj, keys)` | Shallow copy with/without the keys. |
| `deepMerge(target, source)` | Recursively merges plain objects; **arrays are replaced**, not merged. Takes a `DeepPartial<T>`. |
| `isEmpty(value)` | `true` for `null`, `undefined`, `''`, `[]`, `{}`, empty `Map`/`Set`; `false` for numbers, booleans and dates. |

## Type guards

```tsx
import { assertNever, isDefined, isEmpty, isNumber, isPlainObject, isString } from 'tempest-react-native-sdk/utils';

type Shape = { kind: 'circle'; r: number } | { kind: 'square'; side: number };

export function area(shape: Shape): number {
  switch (shape.kind) {
    case 'circle':
      return Math.PI * shape.r ** 2;
    case 'square':
      return shape.side ** 2;
    default:
      return assertNever(shape);
  }
}

export function guards(values: unknown[]): number {
  const present = values.filter(isDefined);
  return (
    present.filter(isString).length +
    present.filter(isNumber).length +
    present.filter(isPlainObject).length +
    (isEmpty(present) ? 1 : 0)
  );
}
```

`assertNever` fails compilation when a union case is left unhandled and throws at runtime if
an unexpected value arrives.

## Functions and promises

```tsx
import { useEffect, useState } from 'react';
import { ScrollView, Text } from 'react-native';

import { debounce, memoizeOne, once, sleep, throttle, withTimeout } from 'tempest-react-native-sdk/utils';

declare function search(q: string): void;
declare function loadConfig(): { version: string };

export function DebouncedSearch() {
  const [q, setQ] = useState('');
  useEffect(() => {
    const searchLater = debounce((text: string) => search(text), 300);
    searchLater(q);
    return () => searchLater.cancel();
  }, [q]);
  const onScroll = throttle(() => console.log('scroll'), 200);
  return (
    <ScrollView onScroll={onScroll} scrollEventThrottle={16}>
      <Text onPress={() => setQ(`${q}a`)}>{q}</Text>
    </ScrollView>
  );
}

export const config = once(() => loadConfig());
export const sum = memoizeOne((a: number, b: number) => a + b);

export async function withDeadline(): Promise<Response | null> {
  await sleep(500);
  try {
    return await withTimeout(fetch('https://api.example.com/slow'), 3000, 'API too slow');
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') return null;
    throw error;
  }
}
```

| Function | What it does |
| --- | --- |
| `debounce(fn, wait)` | Runs on the trailing edge with the latest arguments; `.cancel()` drops the pending call. |
| `throttle(fn, wait)` | Runs immediately (leading edge), then at most once per window, with a final trailing call; `.cancel()` drops the pending call. |
| `once(fn)` | Runs once and returns the same result afterwards. |
| `memoizeOne(fn)` | Caches only the last call (arguments compared with `Object.is`). |
| `sleep(ms)` | A promise that resolves after `ms`. |
| `withTimeout(promise, ms, message?)` | Rejects with an `Error` whose `name === 'TimeoutError'` if `ms` elapses first. It **does not cancel** the original promise. |

!!! tip "In components, prefer `/hooks`"
    Inside a component, `useDebounce` and friends from `/hooks` handle the lifecycle. These
    functions are for code outside React or when you own the `cancel()`.

## IDs and third-party URLs

```tsx
import { Text } from 'react-native';

import { randomId, safeAttachmentUrl, safeImageUrl, safeLinkUrl } from 'tempest-react-native-sdk/utils';

export function newDraft() {
  return { id: randomId('draft'), createdAt: new Date().toISOString() };
}

export function SafeLink({ url }: { url: string }) {
  const href = safeLinkUrl(url);
  const img = safeImageUrl(url);
  const attachment = safeAttachmentUrl(url);
  return <Text>{href ?? img ?? attachment ?? 'link blocked'}</Text>;
}
```

- `randomId(prefix?)` — a UUID from `expo-crypto`; with `prefix`, `"draft-<uuid>"`.
- `safeLinkUrl(raw)` — accepts `http:`, `https:`, `mailto:`, `tel:`, `sms:` and relative
  URLs; `null` for everything else (including `java\tscript:`).
- `safeImageUrl(raw)` — the same, plus raster `data:image/...;base64` (SVG excluded).
- `safeAttachmentUrl(raw)` — `http:`, `https:`, `blob:`, relative and raster `data:image`;
  returns the URL **as given** (spaces preserved).

!!! warning "Before `Linking.openURL` with someone else's data"
    User-supplied text (a comment, a chat, a ticket) can carry a dangerous scheme. Pass it
    through `safeLinkUrl` and only open it when the result isn't `null`.

## Export: CSV, XLSX and ZIP

```tsx
import { createZip, toCsv, writeXlsx, type CsvColumn } from 'tempest-react-native-sdk/utils';

type User = { id: number; name: string; city: string };

const columns: CsvColumn<User>[] = [
  { key: 'name', header: 'Name' },
  { key: 'city', header: 'City', csv: (u) => u.city.toUpperCase() },
];

export async function exportAll(users: User[]) {
  const csv = toCsv(users, columns, { delimiter: ';' });
  const sheet = writeXlsx(['Name', 'Score'], [['Ada', 99], ['Alan', null]]);
  const zip = await createZip(
    [
      { path: 'users.csv', data: csv },
      { path: 'scores.xlsx', data: sheet },
    ],
    { onProgress: ({ loaded, total }) => console.log(`${loaded}/${total}`) },
  );
  return zip;
}
```

`toCsv(rows, columns, options?)`:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `delimiter` | `',' \| ';'` | `','` | Use `';'` for Excel on locales with a decimal comma, or it opens everything in one column. |
| `bom` | `boolean` | `true` | Prefix the UTF-8 BOM so Excel keeps accented characters. |
| `neutralizeFormulas` | `boolean` | `true` | Prefix `'` to text starting with `=`, `+`, `-`, `@`, TAB or CR (CSV injection, OWASP). Numbers are never prefixed. |

`writeXlsx(headers, rows)` builds a single-sheet `.xlsx` workbook and returns its **bytes**
(`Uint8Array`); `null` becomes an empty cell, numbers become numeric cells.

`createZip(entries, options?)` builds a `.zip` and returns a `Promise<Uint8Array>`. Each
`ZipEntry` has a `path` (relative, `/`-separated) and `data` (bytes, UTF-8 text or anything
with `arrayBuffer()`). Options are `onProgress`, `signal` (`AbortSignal`) and `level`. Empty,
repeated or escaping paths (`..`, absolute, `\`) throw `TypeError`.

!!! info "Difference from web"
    - The web `downloadCsv` **does not exist** on native: build the string with `toCsv`,
      write it with a file module and share it with `/share`.
    - `createZip` and `writeXlsx` **don't compress** (entries are STORED): the web uses
      `fflate`, which is not a dependency of the native package. The file opens
      everywhere, but isn't smaller. `level` is accepted and ignored.
    - Both return `Uint8Array` instead of `Blob`, because React Native can't build a `Blob`
      from bytes.

## JSON storage

```tsx
import { createJsonStorage, storage } from 'tempest-react-native-sdk/utils';

const drafts = createJsonStorage();

export async function preferences() {
  await storage.set('theme', { mode: 'dark' });
  const theme = await storage.get('theme', { mode: 'light' });
  await drafts.set('draft', { title: 'Untitled' });
  const raw = await drafts.getRaw('draft');
  await drafts.remove('draft');
  return { theme, raw };
}
```

`storage` is the default JSON store on AsyncStorage. `createJsonStorage(codec?, adapter?)`
creates another one, with your own `StorageCodec` (`serialize`/`deserialize`) and
`StorageAdapter`. `get(key, fallback)` returns `fallback` when the key is missing or can't
be decoded; failed writes are silently dropped. `getRaw`/`setRaw` skip the codec.

!!! info "Difference from web"
    On the web the methods are synchronous (`localStorage`). On native **all of them return
    a `Promise`**, because AsyncStorage is asynchronous. The web `compressedStorage` was not
    ported.

For user preferences with theme and language, see the
[preferences tutorial](../tutorial/preferences.md).

## Schema validation

`validateWithSchema(schema, value)` takes a [Standard Schema](https://standardschema.dev)
(zod ≥ 3.24, valibot, arktype) or any object with `.safeParse`, and returns
`{ ok: true, data }` or `{ ok: false, issues }`, each issue being `{ path, message }`:

```tsx
import { validateWithSchema, type SchemaLike } from 'tempest-react-native-sdk/utils';

declare const orderSchema: SchemaLike<{ id: string }>;

export function validate(payload: unknown) {
  const result = validateWithSchema(orderSchema, payload);
  if (!result.ok) {
    return result.issues.map((issue) => `${issue.path}: ${issue.message}`);
  }
  return result.data.id;
}
```

An asynchronous schema is refused as a validation failure, not thrown.

## SDK diagnostics — `setDevBuild`

The SDK prints diagnostic `console.warn`s (withheld credential, missing CSRF token) only in
development, detected through `__DEV__`. `setDevBuild(true | false)` forces the mode;
`setDevBuild(undefined)` restores detection.

## HTTP client

`/utils` re-exports `createHttpClient`, `HttpClient`, `createInMemoryCsrfAdapter` and the
client types (`HttpClientConfig`, `RequestOptions`, `RetryOptions`…, also as
`HttpRequestOptions`/`HttpRetryOptions`). Usage is in the
[data tutorial](../tutorial/data.md).

## Recap

- Reading formatters answer `—` (or `fallback`) to absent values; the "for input" ones, `""`.
- `formatCurrency` (major unit) vs. `formatCents` (cents); `formatPercent` takes a fraction.
- Dates respect the local day: `formatDate('2026-11-16')` is 16/11 in every time zone.
- `toCsv` guards against formula injection; `writeXlsx` and `createZip` return an
  uncompressed `Uint8Array`.
- `storage`/`createJsonStorage` are asynchronous on native.
- `safeLinkUrl` before opening any URL that came from someone else.
