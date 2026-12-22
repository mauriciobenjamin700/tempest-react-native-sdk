# Brasil (`/br`)

Tudo o que um app brasileiro acaba reescrevendo: estados e municípios do IBGE, geocoding
offline, feriados e dias úteis, Pix copia-e-cola, boleto, chave de acesso da NF-e, links
de WhatsApp e escalas de cor para mapas. 🇧🇷

```tsx
import { pixPayload, listStates, isBusinessDay } from 'tempest-react-native-sdk/br';
```

O `/br` não tem peer dependency opcional: é TypeScript puro mais os dados do IBGE
empacotados. Roda no Expo Go, em development build e na web, sem `npx expo install` extra.

!!! info "Dados dentro do bundle"
    No Android/iOS o Metro não tem *chunks* sob demanda como o Vite da web. Os dados vão
    dentro do app: a lista de municípios (sempre), o GeoJSON dos 27 estados (~100 KB) e o
    GeoJSON municipal por estado (~2,4 MB no total). Os dois GeoJSON só são **avaliados**
    na primeira chamada (`require` preguiçoso), então não custam nada na abertura do app.

!!! tip "CPF, CNPJ e CEP não moram aqui"
    Validação e máscara de documento ficam em `tempest-react-native-sdk/forms`
    (`validateCPF`, `validateCNPJ`, `formatCNPJ`, `formatCEP`, `unmask` e os campos
    `CPFInput`, `CNPJInput`, `CEPInput`, `PhoneInput`, além de `formatCPF` e
    `formatPhone`, também exportados por `tempest-react-native-sdk/utils`). O CNPJ pode ser
    numérico ou alfanumérico. Veja o
    [tutorial de formulários](../tutorial/forms.md).

## Quando usar

- Seletor Estado → Cidade num cadastro ou endereço.
- Guardar o **código IBGE** do município em vez do nome digitado.
- "Onde estou?": coordenada do GPS → município, sem chamar API nenhuma.
- Gerar o QR de um Pix estático (cartaz, balcão) ou ler um copia-e-cola colado.
- Ler o boleto que o leitor de código de barras entregou e mostrar valor e vencimento.
- Calcular prazo em dias úteis ("D+2 úteis") respeitando os feriados bancários.

## Parte 1 — Estados e municípios

### Listas e validação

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

| Função | Retorno | O que faz |
| --- | --- | --- |
| `listStates()` | `readonly BrazilState[]` | As 27 UFs, em ordem de nome. |
| `getState(uf)` | `BrazilState \| null` | Uma UF pela sigla, sem diferenciar maiúsculas. |
| `statesByRegion(region)` | `readonly BrazilState[]` | UFs de uma macrorregião (`BrRegion`). |
| `citiesByUf(uf)` | `string[]` | Nomes dos municípios da UF. `[]` para UF desconhecida. |
| `isValidUf(value)` | `boolean` | Se é uma das 27 siglas. |
| `normalizeUf(value)` | `UF \| null` | `" sp "` → `"SP"`; `"xx"` → `null`. |
| `isValidCity(uf, city)` | `boolean` | Se o município existe na UF (sem diferenciar caixa). |

`BrazilState` traz `uf`, `name`, `region`, `cities`, `municipalities` (com código IBGE) e
`administrativeRegions` (só no DF).

### Alimentar um `Select` ou `Combobox`

`ufChoices()` e `cityChoices(uf)` devolvem `{ value, label }`, o formato que o `Select` e o
`Combobox` de `tempest-react-native-sdk/ui` já aceitam:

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

!!! info "Diferença do web"
    O web tem o `BrazilStateCitySelect` pronto, que já emite o `municipalityId`. Ele
    **ainda não existe no nativo**: monte o par com `Select` + `Combobox` como acima e
    resolva o código com `resolveMunicipality(uf, city)` (próxima seção).

### O código IBGE é o que você guarda

Nome de município muda (`Presidente Juscelino` virou `Serra Caiada` em 2013). O código de 7
dígitos não. Guarde o código e mostre o nome:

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

`resolveMunicipality(uf, name)` aceita quatro formas de escrever o mesmo lugar: o nome
atual, um nome antigo, uma grafia sem acento/caixa diferente
(`"sant'ana do livramento"`) e, no DF, uma região administrativa (`"Ceilândia"` →
Brasília). Devolve `null` quando nada na UF responde por aquele nome.

### O Distrito Federal

O DF tem **um** município (Brasília) e 35 regiões administrativas. Ninguém escreve
"Brasília" no endereço, então `administrativeRegionsByUf('DF')` lista as regiões
(`BrazilAdministrativeRegion`, com `id`, `name` e `municipalityId`). Fora do DF devolve
`[]`, que é resultado válido, não erro.

### De qual safra do IBGE são os dados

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

`pendingGeometryIds()` lista municípios que já existem na lista mas ainda não têm malha no
IBGE (hoje, Boa Esperança do Norte/MT). São selecionáveis, mas o geocoding não consegue
posicioná-los.

## Parte 2 — Geocoding offline

Tudo aqui é `async` (o índice é avaliado na primeira chamada) e roda sem rede.

### Sede ou centroide

Cada município tem dois pontos úteis:

- **`"seat"`** (padrão): a sede, onde ficam a prefeitura e as pessoas. Use para
  marcador, distância e "mais perto de mim".
- **`"centroid"`**: o meio do território. Use para enquadrar o mapa e posicionar rótulo.

O resultado (`MunicipalityPoint`) diz qual ponto veio em `point`: a busca por sede devolve
`"centroid"` nos poucos municípios cuja sede fica fora do próprio contorno.

### "Onde estou?" (GPS → município)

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

| Função | Retorno | O que faz |
| --- | --- | --- |
| `reverseGeocode(coord, { uf? })` | `Promise<ReverseGeocodeResult \| null>` | Município cujo contorno (~2 km de simplificação) contém o ponto. Fora de qualquer polígono, cai no centroide mais próximo. Passe `uf` para pular a escolha do estado; aí o fallback é o município mais próximo **daquela** `uf`, nunca um de outro estado. |
| `nearestMunicipality(coord, { point? })` | `Promise<NearestMunicipality \| null>` | Município mais próximo, com `distanceKm`. Rápido, sem geometria. |
| `geocodeMunicipality(name, uf?, { point? })` | `Promise<MunicipalityPoint[]>` | Nome exato (sem acento). Vários estados têm "Bonito", por isso é lista. |
| `searchMunicipalities(query, { uf?, limit?, point? })` | `Promise<MunicipalityPoint[]>` | Busca por trecho para autocomplete; prefixo primeiro. `limit` padrão `20`. |
| `municipalitySeat(id)` / `municipalityCentroid(id)` | `Promise<MunicipalityPoint \| null>` | Ponto pelo código IBGE. |
| `stateCentroid(uf)` | `Promise<{ latitude, longitude } \| null>` | Centroide da UF. |

!!! tip "Junte com o GPS"
    A coordenada costuma vir de `useGeolocation` ou `createPositionTracker`, de
    `tempest-react-native-sdk/geo` (peer `expo-location`). Veja a página do
    [/geo](geo.md).

`MunicipalityCentroid` é um alias depreciado de `MunicipalityPoint`, mantido pela paridade
com o web.

### Geometria (GeoJSON)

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

- `loadBrUfGeoJson()` → `BrUfFeatureCollection`: os 27 contornos, cada um com `uf`, `name`,
  `region` e `centroid` (`[longitude, latitude]`).
- `loadStateMunicipalities(uf)` → `StateMunicipalities | null`: os municípios de uma UF
  (`MunicipalityFeature`, com `id`, `name`, `centroid`).

Os anéis (`Ring`) são pares `[longitude, latitude]`, como em todo GeoJSON. Para desenhar,
projete com `fitProjection`/`projectMercator` do [/geo](geo.md) e desenhe com
`react-native-svg`.

!!! info "Diferença do web"
    O web tem os componentes `BrazilMap` e `BrazilStateMap` (SVG clicável, choropleth,
    pan e zoom). Eles **ainda não existem no nativo**: o `/br` entrega os dados, as escalas
    de cor e a legenda; o desenho fica com o app.

## Parte 3 — Escalas de cor e legenda

Para pintar um mapa ou uma tabela por métrica:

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

| Símbolo | O que é |
| --- | --- |
| `sequentialScale(min, max, palette?)` | Contínua: interpola a paleta entre `min` e `max`. Paleta padrão `SEQUENTIAL_BLUES`. Devolve `rgb(...)`. |
| `quantizeScale(min, max, palette?)` | Discreta: `palette.length` faixas iguais. Lança `Error` com paleta vazia. |
| `thresholdScale(thresholds, palette)` | Por limiar: `palette[i]` vale em `[thresholds[i-1], thresholds[i])`; a paleta precisa de `thresholds.length + 1` cores. Lança `Error` com paleta vazia. |
| `SEQUENTIAL_BLUES`, `SEQUENTIAL_GREENS`, `SEQUENTIAL_VIRIDIS` | Paletas sequenciais seguras para daltonismo, do claro ao escuro. |
| `DIVERGING_RDBU` | Divergente (vermelho ↔ azul) para métrica com sinal. |
| `REGION_COLORS` | Uma cor por macrorregião. |
| `regionLegendItems()` | `LegendItem[]` (`{ color, label }`) para a legenda por região. |

`ColorScale` é o tipo `(value: number) => string`.

## Parte 4 — Pix

### Gerar o copia-e-cola

`pixPayload` monta a string do BR Code (EMV MPM com CRC16). Desenhe o QR com o `QRCode`
de `tempest-react-native-sdk/ui`, que codifica no aparelho, sem rede:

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

Campos de `PixStaticInput`:

| Campo | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `key` | `string` | — | CPF, CNPJ, e-mail, telefone ou EVP. Validada e normalizada. |
| `merchantName` | `string` | — | Nome do recebedor, até 25 caracteres (mais que isso lança). |
| `merchantCity` | `string` | — | Cidade, até 15 caracteres. |
| `amount` | `number` | — | Valor em reais. Omita para o pagador digitar. Precisa ser positivo. |
| `txid` | `string` | `"***"` | Referência `[A-Za-z0-9]{1,25}`. `"***"` = QR reutilizável. |
| `description` | `string` | — | Texto livre que algumas carteiras mostram. |
| `postalCode` | `string` | — | CEP, só dígitos. |
| `oneTime` | `boolean` | `false` | QR de uso único. |
| `kind` | `'static'` | `'static'` | Discrimina do dinâmico. |

Acentos são removidos (`"São Paulo"` vira `"Sao Paulo"`): o BR Code só carrega ASCII
imprimível. Um caractere que não vira ASCII lança `PixError`.

### Estático × dinâmico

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

- **Estático**: a chave vai no QR. Dá para imprimir. Liquida o que o pagador digitou.
- **Dinâmico** (`kind: 'dynamic'`): o QR leva só a URL (sem `https://`) e a carteira busca
  valor e recebedor no PSP. Use quando o valor é por pedido. `oneTime` padrão `true`.

!!! warning "Cobrança que precisa bater no centavo é dinâmica"
    Na prática, o QR de um pedido vem pronto do backend (`br_code` da cobrança). Para a tela
    do pagador, use o `PixCheckout` de [/payments](payments.md).

### Chaves: a armadilha dos 11 dígitos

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

- `pixKeyType(key)` → `PixKeyType | null` (`'cpf' | 'cnpj' | 'email' | 'phone' | 'evp'`). Nunca lança.
- `normalizePixKey(key)` → `{ type, value }`: tira a máscara de CPF/CNPJ, põe telefone em
  E.164 (`+55...`) e deixa e-mail e EVP em minúsculas. Lança `PixError` para chave inválida.

!!! info "Chave CNPJ alfanumérica"
    `pixKeyType` e `normalizePixKey` reconhecem o CNPJ alfanumérico (IN RFB 2.229/2024)
    com as mesmas regras do `validateCNPJ` de `/forms`: `pixKeyType('12.abc.345/01de-35')`
    é `'cnpj'`, e `normalizePixKey` devolve `{ type: 'cnpj', value: '12ABC34501DE35' }`,
    sem máscara e em maiúscula.

!!! warning "CPF e celular têm 11 dígitos"
    `"11987654321"` pode ser um celular ou um CPF. O dígito verificador desempata: se o DV
    de CPF fecha, é CPF; senão, telefone. Para não haver chute, peça a chave de telefone
    como `+5511987654321`.

### Ler um copia-e-cola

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

`parsePixPayload(payload, { requireCrc? })` devolve `PixData` (`kind`, `key`/`keyType` ou
`url`, `merchantName`, `merchantCity`, `amount`, `txid`, `description`, `postalCode`,
`oneTime`, `crc`, `crcValid` e `fields` com todo TLV, inclusive desconhecidos). É tolerante
com tags extras de PSP, mas lança `PixError` em moldura quebrada, tag repetida, tag 63 fora
do fim, valor fora do formato EMV ou CRC que não confere.

!!! danger "CRC válido não é autoria"
    O CRC detecta corrupção, não quem publicou a conta: quem forja um payload recalcula o
    CRC. Só desligue `requireCrc` para inspecionar um payload que você já sabe que está
    quebrado.

`pixCrc16(input)` expõe o checksum CRC-16/CCITT-FALSE sozinho (`pixCrc16("123456789")` →
`"29B1"`).

## Parte 5 — Boleto

Dois layouts com o mesmo código de barras de 44 dígitos:

- **`"banco"`** (cobrança): linha digitável de 47 dígitos.
- **`"arrecadacao"`** (concessionária, tributo, multa): começa com `8`, linha de 48 dígitos.

### Ler o que o scanner entregou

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

Sempre estreite por `kind` antes de ler os campos: os dois layouts não compartilham campo
nenhum além de `codigoBarras`, `linhaDigitavel` e `dv`.

| Função | O que faz |
| --- | --- |
| `parseCodigoBarras(value, options?)` | Lê 44 dígitos → `Boleto`. Lança `BoletoError` em tamanho errado ou DV que não fecha. |
| `parseLinhaDigitavel(value, options?)` | Lê 47/48 dígitos, verifica todos os DVs. |
| `validateBoleto(value)` | `boolean`; aceita 44, 47 ou 48 dígitos, com ou sem máscara. Nunca lança. |
| `boletoKind(value)` | `'banco' \| 'arrecadacao' \| null`, sem lançar. |
| `linhaDigitavelToCodigoBarras(value)` / `codigoBarrasToLinhaDigitavel(value)` | Convertem entre as formas. |
| `formatLinhaDigitavel(value)` | Agrupa como se imprime; entrada inválida volta sem mudança. |
| `mod10Dac`, `mod11DacCobranca`, `mod11DacArrecadacao` | Os três dígitos verificadores da FEBRABAN. |

### A virada do fator de vencimento (fev/2025)

O fator de vencimento são 4 dígitos de dias desde uma data-base, e houve **duas**: 1997-10-07
até 2025-02-21, e 2022-05-29 a partir de 2025-02-22. Todo fator de 1000 a 9999 tem leitura
nas duas.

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

`BoletoOptions` (aceito por `boletoDueDate`, `parseCodigoBarras` e `parseLinhaDigitavel`):

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `epoch` | `'auto' \| 'legacy' \| 'current'` | `'auto'` | `'auto'` escolhe a leitura mais próxima de `reference`. |
| `reference` | `Date` | `new Date()` | Data contra a qual `'auto'` mede a proximidade. |

!!! warning "`'auto'` acerta o boleto de hoje, não o arquivo"
    Para varrer boletos antigos, passe `epoch: 'legacy'` ou `'current'` explicitamente.
    `fatorVencimento(date, epoch?)` usa `'current'` por padrão e lança `BoletoError` quando a
    data não cabe na janela 1000–9999.

`validateBoleto` só diz que os dígitos fecham. Se o boleto existe ou ainda pode ser pago,
só o banco responde.

## Parte 6 — Chave de acesso da NF-e

A chave de 44 dígitos é a mesma para NF-e, NFC-e, CT-e e MDF-e; `modelo` diz qual é.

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

| Função | O que faz |
| --- | --- |
| `parseChaveNFe(chave)` | → `ChaveNFe` (`uf`, `cUF`, `ano`, `mes`, `cnpj`, `modelo`, `modeloLabel`, `serie`, `numero`, `tipoEmissao`, `codigoNumerico`, `dv`...). Lança `ChaveNFeError` em tamanho errado, `cUF` desconhecido, mês fora de 1–12 ou DV errado. |
| `validateChaveNFe(chave)` | `boolean`: 44 dígitos, `cUF` real e DV que fecha. |
| `chaveNFeCheckDigit(body)` | DV (módulo 11 fiscal) dos 43 primeiros dígitos. Lança `ChaveNFeError` se não forem 43. |
| `formatChaveNFe(chave)` | 11 grupos de 4, como no DANFE. |

!!! tip "Scanner de código de barras"
    Para ler a chave do DANFE ou o boleto com a câmera, use o `BarcodeScanner` de
    [/camera](camera.md).

## Parte 7 — Feriados e dias úteis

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

| Função | Retorno | O que faz |
| --- | --- | --- |
| `holidaysFor(year)` | `Holiday[]` | Feriados nacionais + dias sem expediente bancário, em ordem. |
| `isHoliday(date, options?)` | `boolean` | Ignora `weekend`: domingo não é feriado, é domingo. |
| `isBusinessDay(date, options?)` | `boolean` | Nem fim de semana, nem feriado. |
| `nextBusinessDay(date, options?)` | `Date` | Primeiro dia útil **estritamente depois**. |
| `addBusinessDays(date, days, options?)` | `Date` | Anda `days` dias úteis (negativo volta). `0` devolve o mesmo dia, mesmo que não seja útil. |
| `easterSunday(year)` | `Date` | Domingo de Páscoa (base dos feriados móveis). |

`DateInput` é `Date | string` (`YYYY-MM-DD`); string malformada ou `Invalid Date` lança
`RangeError`. Opções (`BusinessDayOptions`):

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `kinds` | `readonly HolidayKind[]` | `['national', 'banking']` | `'banking'` cobre Carnaval, Paixão e Corpus Christi. Use `['national']` para calendário trabalhista. |
| `extra` | `readonly DateInput[]` | `[]` | Feriados estaduais e municipais: **não estão** na tabela e nunca vão estar. |
| `weekend` | `readonly number[]` | `[0, 6]` | Dias da semana sem expediente (`0` = domingo). |

## Parte 8 — WhatsApp

Deep link, nunca envio: abre a conversa com o texto pronto e a pessoa aperta enviar. Não
precisa de Cloud API, template aprovado nem verificação de empresa.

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

| Função | O que faz |
| --- | --- |
| `toWhatsAppNumber(phone)` | Só dígitos com `55` na frente para número nacional (10/11 dígitos). Número já com DDI (12–15 dígitos, sem `0` inicial) passa intacto. Qualquer outra coisa → `""`. |
| `whatsAppUrl(phone, text?)` | `https://wa.me/<número>?text=...`, ou `""` se o número não serve. |
| `whatsAppShareUrl(text)` | `https://wa.me/?text=...`: o WhatsApp pergunta para qual conversa enviar. |
| `openWhatsApp(phone, text?)` | Abre via `Linking.openURL`. Devolve `false` se o número não serve; falha do sistema vira `console.warn`, não exceção. |

!!! info "Diferença do web"
    No Android/iOS o link abre o app do WhatsApp quando instalado (o navegador, se não). Na
    web, o react-native-web abre numa aba nova.

!!! warning "Sem DDD não dá para discar"
    `toWhatsAppNumber("99999-8888")` devolve `""` de propósito: um link para um número que
    ninguém tem vira uma conversa morta. Desabilite o botão nesse caso, como no exemplo.

## Erros

| Classe | Lançada por | Como tratar |
| --- | --- | --- |
| `PixError` | `pixPayload`, `normalizePixKey`, `parsePixPayload` | Mostre `error.message` como erro de formulário. |
| `BoletoError` | `parseCodigoBarras`, `parseLinhaDigitavel`, conversões, `fatorVencimento`, `mod*Dac` | Idem; a mensagem é legível para o operador. |
| `ChaveNFeError` | `parseChaveNFe`, `chaveNFeCheckDigit` | Idem. |
| `RangeError` | Funções de calendário | Data malformada ou calendário sem dia útil. |

Todas estendem `Error` e têm `name` próprio, então `instanceof` funciona:

```tsx
import { BoletoError, ChaveNFeError, PixError } from 'tempest-react-native-sdk/br';

export function describeBrError(error: unknown): string {
  if (error instanceof PixError) return `Pix: ${error.message}`;
  if (error instanceof BoletoError) return `Boleto: ${error.message}`;
  if (error instanceof ChaveNFeError) return `NF-e: ${error.message}`;
  return 'Erro inesperado';
}
```

Quando preferir não lançar, use os validadores: `validateBoleto`, `validateChaveNFe`,
`pixKeyType`, `boletoKind`.

## Recapitulando

- `/br` é TypeScript puro com dados do IBGE embutidos: sem peer, funciona no Expo Go.
- Guarde o **código IBGE**; `resolveMunicipality` acha o município mesmo por nome antigo.
- `reverseGeocode` e `nearestMunicipality` respondem "onde estou?" offline.
- `pixPayload` + `QRCode` de `/ui` geram um Pix estático; `parsePixPayload` lê um colado.
- Boleto: estreite por `kind`, e cuidado com a época do fator de vencimento.
- Dias úteis contam feriados bancários por padrão; municipais vão em `extra`.
- WhatsApp é deep link, nunca envio.
- `BrazilMap`/`BrazilStateMap` do web ainda não existem no nativo.
- CPF/CNPJ/CEP: `/forms` e `/utils`. Tela de cobrança Pix: [/payments](payments.md).
