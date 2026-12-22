# Brazil (`/br`)

Everything a Brazilian app ends up rewriting: IBGE states and municipalities, offline
geocoding, holidays and business days, Pix copy-and-paste codes, boletos, the NF-e access
key, WhatsApp links and color scales for maps. 🇧🇷

```tsx
import { pixPayload, listStates, isBusinessDay } from 'tempest-react-native-sdk/br';
```

`/br` has no optional peer dependency: it is plain TypeScript plus the bundled IBGE data.
It runs in Expo Go, in a development build and on web, with no extra `npx expo install`.

!!! info "Data inside the bundle"
    On Android/iOS Metro has no on-demand *chunks* like the web's Vite. The data ships
    inside the app: the municipality list (always), the GeoJSON of the 27 states (~100 KB)
    and the per-state municipal GeoJSON (~2.4 MB in total). Both GeoJSON sets are only
    **evaluated** on the first call (lazy `require`), so they cost nothing at app start.

!!! tip "CPF, CNPJ and CEP do not live here"
    Document validation and masks are in `tempest-react-native-sdk/forms` (`validateCPF`,
    `validateCNPJ`, `formatCNPJ`, `formatCEP`, `unmask` and the `CPFInput`, `CNPJInput`,
    `CEPInput`, `PhoneInput` fields, plus `formatCPF` and `formatPhone`, also exported by
    `tempest-react-native-sdk/utils`). The CNPJ may be numeric or alphanumeric. See the
    [forms tutorial](../tutorial/forms.md).

## When to use it

- A State → City picker in a sign-up or address form.
- Storing the municipality's **IBGE code** instead of the typed name.
- "Where am I?": GPS coordinate → municipality, without calling any API.
- Generating a static Pix QR (poster, counter) or reading a pasted copy-and-paste code.
- Reading the boleto a barcode scanner returned and showing amount and due date.
- Computing deadlines in business days ("D+2 business days") honoring banking holidays.

## Part 1 — States and municipalities

### Lists and validation

```tsx
import { Text, View } from 'react-native';

import {
  getState,
  isValidCity,
  listStates,
  normalizeUf,
  statesByRegion,
} from 'tempest-react-native-sdk/br';

export function StatesSummary() {
  const states = listStates();
  const sp = getState('sp');
  const nordeste = statesByRegion('Nordeste');

  return (
    <View>
      <Text>{states.length} unidades federativas</Text>
      <Text>{sp?.name} tem {sp?.cities.length} municípios</Text>
      <Text>Nordeste: {nordeste.map((state) => state.uf).join(', ')}</Text>
      <Text>{normalizeUf(' rj ')}</Text>
      <Text>{isValidCity('PI', 'picos') ? 'Picos existe no PI' : 'não achei'}</Text>
    </View>
  );
}
```

| Function | Returns | What it does |
| --- | --- | --- |
| `listStates()` | `readonly BrazilState[]` | The 27 federative units, sorted by name. |
| `getState(uf)` | `BrazilState \| null` | One unit by acronym, case-insensitive. |
| `statesByRegion(region)` | `readonly BrazilState[]` | Units of a macro-region (`BrRegion`). |
| `citiesByUf(uf)` | `string[]` | Municipality names of the unit. `[]` for an unknown UF. |
| `isValidUf(value)` | `boolean` | Whether it is one of the 27 acronyms. |
| `normalizeUf(value)` | `UF \| null` | `" sp "` → `"SP"`; `"xx"` → `null`. |
| `isValidCity(uf, city)` | `boolean` | Whether the municipality exists in the unit (case-insensitive). |

`BrazilState` carries `uf`, `name`, `region`, `cities`, `municipalities` (with IBGE code)
and `administrativeRegions` (DF only).

### Feeding a `Select` or `Combobox`

`ufChoices()` and `cityChoices(uf)` return `{ value, label }`, the shape the `Select` and
`Combobox` of `tempest-react-native-sdk/ui` already accept:

```tsx
import { useState } from 'react';
import { View } from 'react-native';

import { cityChoices, ufChoices } from 'tempest-react-native-sdk/br';
import { Combobox, Select } from 'tempest-react-native-sdk/ui';

export function AddressCityPicker() {
  const [uf, setUf] = useState('');
  const [city, setCity] = useState('');

  return (
    <View style={{ gap: 12 }}>
      <Select
        label="Estado"
        placeholder="Escolha o estado"
        options={ufChoices()}
        value={uf}
        onChange={(next) => {
          setUf(next);
          setCity('');
        }}
      />
      <Combobox
        label="Cidade"
        placeholder={uf ? 'Digite para buscar' : 'Escolha o estado primeiro'}
        options={cityChoices(uf)}
        value={city}
        onChange={setCity}
      />
    </View>
  );
}
```

!!! info "Difference from web"
    The web ships a ready-made `BrazilStateCitySelect` that also emits the
    `municipalityId`. It **does not exist on native yet**: build the pair with `Select` +
    `Combobox` as above and resolve the code with `resolveMunicipality(uf, city)` (next
    section).

### The IBGE code is what you store

Municipality names change (`Presidente Juscelino` became `Serra Caiada` in 2013). The
7-digit code does not. Store the code and display the name:

```tsx
import { Text } from 'react-native';

import { municipalitiesByUf, resolveMunicipality } from 'tempest-react-native-sdk/br';

export function SavedAddressCity({ uf, typedName }: { uf: string; typedName: string }) {
  const municipality = resolveMunicipality(uf, typedName);
  const total = municipalitiesByUf(uf).length;

  if (municipality === null) {
    return <Text>Município não encontrado em {uf} ({total} municípios).</Text>;
  }
  return (
    <Text>
      {municipality.name} — IBGE {municipality.id}
    </Text>
  );
}
```

`resolveMunicipality(uf, name)` accepts four ways of writing the same place: the current
name, a former name, a spelling with different accents/case
(`"sant'ana do livramento"`) and, in the DF, an administrative region (`"Ceilândia"` →
Brasília). It returns `null` when nothing in that unit answers to the name.

### The Federal District

The DF has **one** municipality (Brasília) and 35 administrative regions. Nobody writes
"Brasília" in an address, so `administrativeRegionsByUf('DF')` lists the regions
(`BrazilAdministrativeRegion`, with `id`, `name` and `municipalityId`). Outside the DF it
returns `[]`, which is a valid result, not an error.

### Which IBGE vintage the data comes from

```tsx
import { Text } from 'react-native';

import { datasetVintage, pendingGeometryIds } from 'tempest-react-native-sdk/br';

export function DatasetInfo() {
  const { roster, mesh } = datasetVintage();
  return (
    <Text>
      Lista de {roster}, malha de {mesh}. Sem geometria: {pendingGeometryIds().join(', ')}
    </Text>
  );
}
```

`pendingGeometryIds()` lists municipalities that already exist in the roster but have no
IBGE boundary yet (today, Boa Esperança do Norte/MT). They are selectable, but geocoding
cannot place them.

## Part 2 — Offline geocoding

Everything here is `async` (the index is evaluated on the first call) and runs without
network.

### Seat or centroid

Each municipality has two useful points:

- **`"seat"`** (default): the *sede*, where the town hall and the people are. Use it for
  markers, distances and "nearest to me".
- **`"centroid"`**: the middle of the territory. Use it to frame the map and place labels.

The result (`MunicipalityPoint`) says which point it holds in `point`: a seat lookup
answers `"centroid"` for the few municipalities whose seat lies outside their own boundary.

### "Where am I?" (GPS → municipality)

```tsx
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import {
  nearestMunicipality,
  reverseGeocode,
  type NearestMunicipality,
  type ReverseGeocodeResult,
} from 'tempest-react-native-sdk/br';

export function WhereAmI({ latitude, longitude }: { latitude: number; longitude: number }) {
  const [inside, setInside] = useState<ReverseGeocodeResult | null>(null);
  const [nearest, setNearest] = useState<NearestMunicipality | null>(null);

  useEffect(() => {
    void reverseGeocode({ latitude, longitude }).then(setInside);
    void nearestMunicipality({ latitude, longitude }).then(setNearest);
  }, [latitude, longitude]);

  return (
    <Text>
      Você está em {inside ? `${inside.name}/${inside.uf}` : '...'}; sede mais próxima:{' '}
      {nearest ? `${nearest.name} (${nearest.distanceKm.toFixed(1)} km)` : '...'}
    </Text>
  );
}
```

| Function | Returns | What it does |
| --- | --- | --- |
| `reverseGeocode(coord, { uf? })` | `Promise<ReverseGeocodeResult \| null>` | Municipality whose boundary (~2 km simplification) contains the point. Inside no polygon, falls back to the nearest centroid. Pass `uf` to skip picking the state; then the fallback is the nearest municipality of **that** `uf`, never one from another state. |
| `nearestMunicipality(coord, { point? })` | `Promise<NearestMunicipality \| null>` | Nearest municipality, with `distanceKm`. Fast, geometry-free. |
| `geocodeMunicipality(name, uf?, { point? })` | `Promise<MunicipalityPoint[]>` | Exact name (accent-insensitive). Several states have a "Bonito", hence a list. |
| `searchMunicipalities(query, { uf?, limit?, point? })` | `Promise<MunicipalityPoint[]>` | Substring search for autocomplete; prefix matches first. `limit` defaults to `20`. |
| `municipalitySeat(id)` / `municipalityCentroid(id)` | `Promise<MunicipalityPoint \| null>` | Point by IBGE code. |
| `stateCentroid(uf)` | `Promise<{ latitude, longitude } \| null>` | Centroid of the unit. |

!!! tip "Pair it with GPS"
    The coordinate usually comes from `useGeolocation` or `createPositionTracker`, in
    `tempest-react-native-sdk/geo` (peer `expo-location`). See the [/geo](geo.md) page.

`MunicipalityCentroid` is a deprecated alias of `MunicipalityPoint`, kept for parity with
the web.

### Geometry (GeoJSON)

```tsx
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import {
  loadBrUfGeoJson,
  loadStateMunicipalities,
  type StateMunicipalities,
} from 'tempest-react-native-sdk/br';

export function GeometryStats() {
  const [ufCount, setUfCount] = useState(0);
  const [sp, setSp] = useState<StateMunicipalities | null>(null);

  useEffect(() => {
    void loadBrUfGeoJson().then((collection) => setUfCount(collection.features.length));
    void loadStateMunicipalities('SP').then(setSp);
  }, []);

  return (
    <Text>
      {ufCount} estados; SP com {sp?.features.length ?? 0} contornos municipais
    </Text>
  );
}
```

- `loadBrUfGeoJson()` → `BrUfFeatureCollection`: the 27 boundaries, each with `uf`,
  `name`, `region` and `centroid` (`[longitude, latitude]`).
- `loadStateMunicipalities(uf)` → `StateMunicipalities | null`: the municipalities of one
  unit (`MunicipalityFeature`, with `id`, `name`, `centroid`).

Rings (`Ring`) are `[longitude, latitude]` pairs, as in any GeoJSON. To draw them, project
with `fitProjection`/`projectMercator` from [/geo](geo.md) and draw with
`react-native-svg`.

!!! info "Difference from web"
    The web has the `BrazilMap` and `BrazilStateMap` components (clickable SVG,
    choropleth, pan and zoom). They **do not exist on native yet**: `/br` provides the
    data, the color scales and the legend; drawing is up to the app.

## Part 3 — Color scales and legend

To paint a map or a table by a metric:

```tsx
import { Text, View } from 'react-native';

import {
  DIVERGING_RDBU,
  quantizeScale,
  regionLegendItems,
  SEQUENTIAL_GREENS,
  sequentialScale,
  thresholdScale,
} from 'tempest-react-native-sdk/br';

const values: Record<string, number> = { SP: 82, RJ: 47, MG: 31 };

const continuous = sequentialScale(0, 100);
const buckets = quantizeScale(0, 100, SEQUENTIAL_GREENS);
const bands = thresholdScale([10, 50], DIVERGING_RDBU.slice(0, 3));

export function ScaleSwatches() {
  return (
    <View style={{ gap: 4 }}>
      {Object.entries(values).map(([uf, value]) => (
        <View key={uf} style={{ flexDirection: 'row', gap: 4 }}>
          <View style={{ width: 16, height: 16, backgroundColor: continuous(value) }} />
          <View style={{ width: 16, height: 16, backgroundColor: buckets(value) }} />
          <View style={{ width: 16, height: 16, backgroundColor: bands(value) }} />
          <Text>{uf}</Text>
        </View>
      ))}
      {regionLegendItems().map((item) => (
        <Text key={item.color} style={{ color: item.color }}>
          ● {item.label}
        </Text>
      ))}
    </View>
  );
}
```

| Symbol | What it is |
| --- | --- |
| `sequentialScale(min, max, palette?)` | Continuous: interpolates the palette across `min`–`max`. Default palette `SEQUENTIAL_BLUES`. Returns `rgb(...)`. |
| `quantizeScale(min, max, palette?)` | Discrete: `palette.length` equal buckets. Throws `Error` on an empty palette. |
| `thresholdScale(thresholds, palette)` | By threshold: `palette[i]` applies in `[thresholds[i-1], thresholds[i])`; the palette needs `thresholds.length + 1` colors. Throws `Error` on an empty palette. |
| `SEQUENTIAL_BLUES`, `SEQUENTIAL_GREENS`, `SEQUENTIAL_VIRIDIS` | Colorblind-safe sequential palettes, light to dark. |
| `DIVERGING_RDBU` | Diverging (red ↔ blue) for signed metrics. |
| `REGION_COLORS` | One color per macro-region. |
| `regionLegendItems()` | `LegendItem[]` (`{ color, label }`) for a region legend. |

`ColorScale` is the type `(value: number) => string`.

## Part 4 — Pix

### Building the copy-and-paste code

`pixPayload` builds the BR Code string (EMV MPM with CRC16). Draw the QR with the `QRCode`
of `tempest-react-native-sdk/ui`, which encodes on the device, without network:

```tsx
import { Text, View } from 'react-native';

import { pixPayload, PixError } from 'tempest-react-native-sdk/br';
import { QRCode } from 'tempest-react-native-sdk/ui';

export function StorePixPoster({ amount }: { amount?: number }) {
  let payload: string;
  try {
    payload = pixPayload({
      key: 'loja@example.com',
      merchantName: 'Loja Tempest',
      merchantCity: 'São Paulo',
      amount,
      txid: 'BALCAO01',
    });
  } catch (error) {
    if (error instanceof PixError) return <Text>{error.message}</Text>;
    throw error;
  }

  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <QRCode value={payload} size={240} label="QR code do Pix da loja" />
      <Text selectable>{payload}</Text>
    </View>
  );
}
```

`PixStaticInput` fields:

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `key` | `string` | — | CPF, CNPJ, e-mail, phone or EVP. Validated and normalized. |
| `merchantName` | `string` | — | Payee name, up to 25 characters (longer throws). |
| `merchantCity` | `string` | — | City, up to 15 characters. |
| `amount` | `number` | — | Amount in BRL. Omit to let the payer type it. Must be positive. |
| `txid` | `string` | `"***"` | Reference `[A-Za-z0-9]{1,25}`. `"***"` = reusable QR. |
| `description` | `string` | — | Free text some wallets show. |
| `postalCode` | `string` | — | CEP, digits only. |
| `oneTime` | `boolean` | `false` | Single-use QR. |
| `kind` | `'static'` | `'static'` | Discriminates from the dynamic form. |

Accents are stripped (`"São Paulo"` becomes `"Sao Paulo"`): the BR Code only carries
printable ASCII. A character that does not reduce to ASCII throws `PixError`.

### Static vs dynamic

```tsx
import { Text } from 'react-native';

import { pixPayload } from 'tempest-react-native-sdk/br';

export function DynamicPixText() {
  const payload = pixPayload({
    kind: 'dynamic',
    url: 'pix.example.com/qr/v2/9d36b84f',
    merchantName: 'Loja Tempest',
    merchantCity: 'Teresina',
  });
  return <Text selectable>{payload}</Text>;
}
```

- **Static**: the key goes in the QR. Printable. Settles whatever the payer typed.
- **Dynamic** (`kind: 'dynamic'`): the QR only carries the URL (without `https://`) and
  the wallet fetches amount and payee from the PSP. Use it when the amount is per order.
  `oneTime` defaults to `true`.

!!! warning "A charge that must reconcile to the cent is dynamic"
    In practice an order's QR comes ready from the backend (the charge's `br_code`). For
    the payer's screen, use `PixCheckout` from [/payments](payments.md).

### Keys: the 11-digit trap

```tsx
import { Text } from 'react-native';

import { normalizePixKey, pixKeyType } from 'tempest-react-native-sdk/br';

export function PixKeyPreview({ raw }: { raw: string }) {
  const type = pixKeyType(raw);
  if (type === null) return <Text>Chave Pix inválida</Text>;
  const { value } = normalizePixKey(raw);
  return (
    <Text>
      {type}: {value}
    </Text>
  );
}
```

- `pixKeyType(key)` → `PixKeyType | null` (`'cpf' | 'cnpj' | 'email' | 'phone' | 'evp'`). Never throws.
- `normalizePixKey(key)` → `{ type, value }`: strips the CPF/CNPJ mask, turns a phone into
  E.164 (`+55...`) and lower-cases e-mail and EVP. Throws `PixError` on an invalid key.

!!! info "Alphanumeric CNPJ key"
    `pixKeyType` and `normalizePixKey` recognize the alphanumeric CNPJ (IN RFB 2.229/2024)
    with the same rules as `validateCNPJ` from `/forms`: `pixKeyType('12.abc.345/01de-35')`
    is `'cnpj'`, and `normalizePixKey` returns `{ type: 'cnpj', value: '12ABC34501DE35' }`,
    unmasked and upper-cased.

!!! warning "A CPF and a mobile number both have 11 digits"
    `"11987654321"` may be a mobile number or a CPF. The check digit breaks the tie: if
    the CPF check digit holds, it is a CPF; otherwise a phone. To remove the guess, ask for
    phone keys as `+5511987654321`.

### Reading a copy-and-paste code

```tsx
import { Text } from 'react-native';

import { parsePixPayload, PixError } from 'tempest-react-native-sdk/br';

export function PastedPixPreview({ pasted }: { pasted: string }) {
  try {
    const data = parsePixPayload(pasted);
    return (
      <Text>
        {data.merchantName} ({data.merchantCity}) —{' '}
        {data.amount === undefined ? 'valor livre' : `R$ ${data.amount.toFixed(2)}`}
        {data.kind === 'dynamic' ? ` · ${data.url}` : ` · chave ${data.key}`}
      </Text>
    );
  } catch (error) {
    if (error instanceof PixError) return <Text>Código Pix inválido: {error.message}</Text>;
    throw error;
  }
}
```

`parsePixPayload(payload, { requireCrc? })` returns `PixData` (`kind`, `key`/`keyType` or
`url`, `merchantName`, `merchantCity`, `amount`, `txid`, `description`, `postalCode`,
`oneTime`, `crc`, `crcValid` and `fields` with every TLV, unknown ones included). It
tolerates extra PSP tags, but throws `PixError` on a broken frame, a repeated tag, a tag 63
that is not last, an amount outside the EMV format or a CRC mismatch.

!!! danger "A valid CRC is not authorship"
    The CRC detects corruption, not who published the account: whoever forges a payload
    recomputes the CRC. Only turn `requireCrc` off to inspect a payload you already know
    is broken.

`pixCrc16(input)` exposes the CRC-16/CCITT-FALSE checksum alone (`pixCrc16("123456789")`
→ `"29B1"`).

## Part 5 — Boleto

Two layouts share the same 44-digit barcode:

- **`"banco"`** (*cobrança*, the bank slip): 47-digit typed line.
- **`"arrecadacao"`** (utilities, taxes, fines): starts with `8`, 48-digit typed line.

### Reading what the scanner returned

```tsx
import { Text } from 'react-native';

import {
  BoletoError,
  formatLinhaDigitavel,
  parseCodigoBarras,
  parseLinhaDigitavel,
} from 'tempest-react-native-sdk/br';

export function BoletoSummary({ input }: { input: string }) {
  const digits = input.replace(/\D/g, '');
  try {
    const boleto = digits.length === 44 ? parseCodigoBarras(digits) : parseLinhaDigitavel(digits);
    if (boleto.kind === 'banco') {
      return (
        <Text>
          Banco {boleto.banco} · R$ {boleto.valor.toFixed(2)} · vence{' '}
          {boleto.vencimento?.toLocaleDateString('pt-BR') ?? 'sem data'}
          {'\n'}
          {formatLinhaDigitavel(boleto.linhaDigitavel)}
        </Text>
      );
    }
    return (
      <Text>
        {boleto.segmentoLabel ?? 'Arrecadação'} · {boleto.valor === null ? 'valor de referência' : `R$ ${boleto.valor.toFixed(2)}`}
      </Text>
    );
  } catch (error) {
    if (error instanceof BoletoError) return <Text>{error.message}</Text>;
    throw error;
  }
}
```

Always narrow on `kind` before reading fields: the two layouts share no field besides
`codigoBarras`, `linhaDigitavel` and `dv`.

| Function | What it does |
| --- | --- |
| `parseCodigoBarras(value, options?)` | Reads 44 digits → `Boleto`. Throws `BoletoError` on a wrong length or a check digit that does not hold. |
| `parseLinhaDigitavel(value, options?)` | Reads 47/48 digits, verifying every check digit. |
| `validateBoleto(value)` | `boolean`; accepts 44, 47 or 48 digits, masked or not. Never throws. |
| `boletoKind(value)` | `'banco' \| 'arrecadacao' \| null`, without throwing. |
| `linhaDigitavelToCodigoBarras(value)` / `codigoBarrasToLinhaDigitavel(value)` | Convert between the two forms. |
| `formatLinhaDigitavel(value)` | Groups the line as printed; invalid input comes back unchanged. |
| `mod10Dac`, `mod11DacCobranca`, `mod11DacArrecadacao` | FEBRABAN's three check digits. |

### The due-date factor rollover (Feb 2025)

The *fator de vencimento* is 4 digits of days since a base date, and there have been
**two**: 1997-10-07 until 2025-02-21, and 2022-05-29 from 2025-02-22. Every factor from
1000 to 9999 has a reading under each.

```tsx
import { Text } from 'react-native';

import { boletoDueDate, fatorVencimento } from 'tempest-react-native-sdk/br';

export function DueDateDemo() {
  const auto = boletoDueDate(1000);
  const legacy = boletoDueDate(1000, { epoch: 'legacy' });
  const fator = fatorVencimento(new Date(2025, 1, 22));
  return (
    <Text>
      {auto?.date.toDateString()} ({auto?.epoch}) · legado {legacy?.date.toDateString()} · fator {fator}
    </Text>
  );
}
```

`BoletoOptions` (accepted by `boletoDueDate`, `parseCodigoBarras` and
`parseLinhaDigitavel`):

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `epoch` | `'auto' \| 'legacy' \| 'current'` | `'auto'` | `'auto'` picks the reading nearest `reference`. |
| `reference` | `Date` | `new Date()` | Date `'auto'` measures proximity against. |

!!! warning "`'auto'` is right for today's slip, not for an archive"
    To sweep old boletos, pass `epoch: 'legacy'` or `'current'` explicitly.
    `fatorVencimento(date, epoch?)` defaults to `'current'` and throws `BoletoError` when
    the date does not fit the 1000–9999 window.

`validateBoleto` only says the digits add up. Whether the boleto exists or is still
payable, only the bank can answer.

## Part 6 — NF-e access key

The 44-digit key is the same for NF-e, NFC-e, CT-e and MDF-e; `modelo` says which one.

```tsx
import { Text } from 'react-native';

import { ChaveNFeError, formatChaveNFe, parseChaveNFe } from 'tempest-react-native-sdk/br';

export function NFeKeyPreview({ scanned }: { scanned: string }) {
  try {
    const key = parseChaveNFe(scanned);
    return (
      <Text>
        {key.modeloLabel ?? `Modelo ${key.modelo}`} nº {key.numero} · {key.uf} · CNPJ {key.cnpj} ·{' '}
        {key.mes}/{key.ano}
        {'\n'}
        {formatChaveNFe(scanned)}
      </Text>
    );
  } catch (error) {
    if (error instanceof ChaveNFeError) return <Text>{error.message}</Text>;
    throw error;
  }
}
```

| Function | What it does |
| --- | --- |
| `parseChaveNFe(chave)` | → `ChaveNFe` (`uf`, `cUF`, `ano`, `mes`, `cnpj`, `modelo`, `modeloLabel`, `serie`, `numero`, `tipoEmissao`, `codigoNumerico`, `dv`...). Throws `ChaveNFeError` on a wrong length, unknown `cUF`, month outside 1–12 or a wrong check digit. |
| `validateChaveNFe(chave)` | `boolean`: 44 digits, a real `cUF` and a check digit that holds. |
| `chaveNFeCheckDigit(body)` | Check digit (fiscal modulo 11) of the first 43 digits. Throws `ChaveNFeError` if they are not 43. |
| `formatChaveNFe(chave)` | 11 groups of 4, as on the DANFE. |

!!! tip "Barcode scanner"
    To read the DANFE key or a boleto with the camera, use `BarcodeScanner` from
    [/camera](camera.md).

## Part 7 — Holidays and business days

```tsx
import { Text } from 'react-native';

import {
  addBusinessDays,
  holidaysFor,
  isBusinessDay,
  isHoliday,
  nextBusinessDay,
} from 'tempest-react-native-sdk/br';

export function DeadlineDemo() {
  const deadline = addBusinessDays('2026-04-01', 2);
  const afterXmas = nextBusinessDay('2026-12-24');
  const labourOnly = isHoliday('2026-02-17', { kinds: ['national'] });
  const withCityHoliday = isBusinessDay('2026-08-15', { extra: ['2026-08-15'] });

  return (
    <Text>
      Prazo: {deadline.toDateString()} · depois do Natal: {afterXmas.toDateString()} ·
      Carnaval é feriado trabalhista? {String(labourOnly)} · 15/08 útil? {String(withCityHoliday)} ·
      {' '}{holidaysFor(2026).length} dias sem expediente bancário
    </Text>
  );
}
```

| Function | Returns | What it does |
| --- | --- | --- |
| `holidaysFor(year)` | `Holiday[]` | National holidays + bank-closed days, in date order. |
| `isHoliday(date, options?)` | `boolean` | Ignores `weekend`: a Sunday is not a holiday, it is a Sunday. |
| `isBusinessDay(date, options?)` | `boolean` | Neither weekend nor holiday. |
| `nextBusinessDay(date, options?)` | `Date` | First business day **strictly after**. |
| `addBusinessDays(date, days, options?)` | `Date` | Walks `days` business days (negative goes back). `0` returns the same day, even if it is not a business day. |
| `easterSunday(year)` | `Date` | Easter Sunday (base of the movable holidays). |

`DateInput` is `Date | string` (`YYYY-MM-DD`); a malformed string or an `Invalid Date`
throws `RangeError`. Options (`BusinessDayOptions`):

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `kinds` | `readonly HolidayKind[]` | `['national', 'banking']` | `'banking'` covers Carnaval, Good Friday and Corpus Christi. Use `['national']` for a labor-law calendar. |
| `extra` | `readonly DateInput[]` | `[]` | State and municipal holidays: they are **not** in the table and never will be. |
| `weekend` | `readonly number[]` | `[0, 6]` | Weekdays off (`0` = Sunday). |

## Part 8 — WhatsApp

A deep link, never a send: it opens the chat with the text ready and the person presses
send. No Cloud API, approved template or business verification needed.

```tsx
import { Linking } from 'react-native';

import { openWhatsApp, toWhatsAppNumber, whatsAppShareUrl } from 'tempest-react-native-sdk/br';
import { Button } from 'tempest-react-native-sdk/ui';

export function ContactButtons({ phone }: { phone: string }) {
  const valid = toWhatsAppNumber(phone) !== '';
  return (
    <>
      <Button
        label="Falar no WhatsApp"
        disabled={!valid}
        onPress={() => openWhatsApp(phone, 'Olá! Vi seu anúncio no app.')}
      />
      <Button
        label="Divulgar"
        variant="secondary"
        onPress={() => void Linking.openURL(whatsAppShareUrl('Carona Picos → Teresina: https://app.example/s/42'))}
      />
    </>
  );
}
```

| Function | What it does |
| --- | --- |
| `toWhatsAppNumber(phone)` | Digits only, with `55` in front for a national number (10/11 digits). A number already carrying a country code (12–15 digits, no leading `0`) passes untouched. Anything else → `""`. |
| `whatsAppUrl(phone, text?)` | `https://wa.me/<number>?text=...`, or `""` when the number is unusable. |
| `whatsAppShareUrl(text)` | `https://wa.me/?text=...`: WhatsApp asks which chat gets it. |
| `openWhatsApp(phone, text?)` | Opens via `Linking.openURL`. Returns `false` when the number is unusable; an OS failure becomes a `console.warn`, not an exception. |

!!! info "Difference from web"
    On Android/iOS the link opens the WhatsApp app when installed (the browser otherwise).
    On web, react-native-web opens it in a new tab.

!!! warning "No area code, nothing to dial"
    `toWhatsAppNumber("99999-8888")` returns `""` on purpose: a link to a number nobody
    owns becomes a dead chat. Disable the button in that case, as in the example.

## Errors

| Class | Thrown by | How to handle |
| --- | --- | --- |
| `PixError` | `pixPayload`, `normalizePixKey`, `parsePixPayload` | Show `error.message` as a form error. |
| `BoletoError` | `parseCodigoBarras`, `parseLinhaDigitavel`, conversions, `fatorVencimento`, `mod*Dac` | Same; the message is readable by the operator. |
| `ChaveNFeError` | `parseChaveNFe`, `chaveNFeCheckDigit` | Same. |
| `RangeError` | Calendar functions | Malformed date or a calendar with no business day. |

All extend `Error` and set their own `name`, so `instanceof` works:

```tsx
import { BoletoError, ChaveNFeError, PixError } from 'tempest-react-native-sdk/br';

export function describeBrError(error: unknown): string {
  if (error instanceof PixError) return `Pix: ${error.message}`;
  if (error instanceof BoletoError) return `Boleto: ${error.message}`;
  if (error instanceof ChaveNFeError) return `NF-e: ${error.message}`;
  return 'Erro inesperado';
}
```

When you would rather not throw, use the validators: `validateBoleto`,
`validateChaveNFe`, `pixKeyType`, `boletoKind`.

## Recap

- `/br` is plain TypeScript with bundled IBGE data: no peer, works in Expo Go.
- Store the **IBGE code**; `resolveMunicipality` finds the municipality even by a former
  name.
- `reverseGeocode` and `nearestMunicipality` answer "where am I?" offline.
- `pixPayload` + `QRCode` from `/ui` generate a static Pix; `parsePixPayload` reads a
  pasted one.
- Boleto: narrow on `kind`, and mind the due-date factor epoch.
- Business days count banking holidays by default; municipal ones go in `extra`.
- WhatsApp is a deep link, never a send.
- The web's `BrazilMap`/`BrazilStateMap` do not exist on native yet.
- CPF/CNPJ/CEP: `/forms` and `/utils`. Pix charge screen: [/payments](payments.md).
