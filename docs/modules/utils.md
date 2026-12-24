# Utilitários (`/utils`)

Funções pequenas que todo app acaba escrevendo — formatar dinheiro, data e telefone,
agrupar uma lista, adiar uma busca, exportar um CSV — escritas uma vez, testadas e com as
pegadinhas resolvidas (fuso horário, `null` que vira `R$ 0,00`, fórmula injetada em
planilha).

```tsx
import { formatCurrency, formatDate, groupBy, toCsv } from 'tempest-react-native-sdk/utils';
```

## Instalação

Quase tudo é JavaScript puro. Duas exceções:

- `randomId` usa o `expo-crypto` (**peer opcional**) para gerar UUIDs seguros — o Hermes
  não tem `crypto.randomUUID`. Sem o módulo, cai num id de timestamp + `Math.random()`.
- `storage` e `createJsonStorage` gravam no AsyncStorage
  (`@react-native-async-storage/async-storage`, peer obrigatória do SDK).

```bash
npx expo install expo-crypto
```

## Valor ausente — uma resposta só

Todo formatador de leitura responde a `null`/`undefined` (e a `NaN`/`Infinity`) com
**`—`** (a constante `ABSENT_TEXT`), nunca com `R$ 0,00`, `NaN%` ou uma exceção. Uma
célula em branco diz "não se aplica"; um `—` diz "o valor está faltando". Troque o texto com
`{ fallback }`:

```tsx
import { Text, View } from 'react-native';

import { formatCurrency, formatDate, relativeTime } from 'tempest-react-native-sdk/utils';

type Pedido = { id: string; cliente: string; total: number | null; criadoEm: string };

export function LinhaDePedido({ pedido }: { pedido: Pedido }) {
  return (
    <View>
      <Text>{pedido.cliente}</Text>
      <Text>{formatCurrency(pedido.total)}</Text>
      <Text>{formatDate(pedido.criadoEm)}</Text>
      <Text>{relativeTime(pedido.criadoEm)}</Text>
    </View>
  );
}
```

!!! info "Ausente × inválido"
    Os formatadores de data distinguem os dois: ausente responde o fallback (`—`), mas um
    valor **presente e inválido** (`"banana"`) responde `""`. Num log, "ninguém preencheu" e
    "o que preencheram está quebrado" são achados diferentes.

## Números e dinheiro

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

export function numeros(): string[] {
  return [
    formatCurrency(1234.56), // "R$ 1.234,56"
    formatCurrency(null, { fallback: 'sem valor' }), // "sem valor"
    formatCents(1234), // "R$ 12,34"
    formatCents(500, { currency: 'USD', locale: 'en-US' }), // "$5.00"
    formatPercent(0.9874), // "98,7%"
    formatPercent(0.99996, { decimals: 2, mode: 'truncate' }), // "99,99%"
    formatPercent(percentOf(3, 4) / 100), // "75,0%"
    formatCompactNumber(1234), // "1.2K"
    formatCompactNumber(1234, 'pt-BR'), // "1,2 mil"
    formatBytes(1536), // "1.5 KB"
    formatBytes(1536, 2), // "1.5 KB" (zeros à direita caem)
    String(clamp(120, 0, 100)), // "100"
    ABSENT_TEXT, // "—"
  ];
}
```

| Função | Assinatura | O que faz |
| --- | --- | --- |
| `formatCurrency` | `(value, options?: FormatFallbackOptions) => string` | Real brasileiro (`pt-BR`, BRL), a partir da unidade (reais). |
| `formatCents` | `(cents, options?: FormatCentsOptions) => string` | Moeda a partir de **centavos inteiros**, sem passar por float. `currency` padrão `'BRL'`, `locale` padrão `'pt-BR'`. |
| `formatPercent` | `(fraction, options?: FormatPercentOptions) => string` | Fração `0…1` como percentual. `decimals` padrão `1`, `mode` `'round'` ou `'truncate'`, `locale` padrão `'pt-BR'`. |
| `percentOf` | `(part, total) => number` | Percentual `0…100`; base zero ou não finita dá `0`. Não limita a 100. |
| `formatCompactNumber` | `(value, locale = 'en-US', options?) => string` | Notação compacta (`1.2K`, `1,2 mil`). |
| `formatBytes` | `(bytes, decimals = 1, options?) => string` | Base 1024 (B, KB, MB, GB, TB). Zeros à direita são removidos. |
| `clamp` | `(value, min, max) => number` | Limita a `[min, max]`; aceita `min > max`. |

!!! tip "Dinheiro que viaja em centavos usa `formatCents`"
    Gateways de pagamento e o `MoneyInput` trabalham em centavos. Dividir por 100 antes de
    formatar é float, e no topo da faixa de inteiros seguros perde o último centavo.
    `formatCents` formata a partir dos dígitos.

!!! tip "`mode: 'truncate'` para confiança de modelo"
    Arredondado, `0.99996` com duas casas vira `"100,00%"` — certeza que o modelo nunca
    afirmou. Truncado, `"99,99%"`.

## Datas e horas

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

export function datas(): string[] {
  const agora = new Date(2026, 4, 16, 12);
  return [
    formatDate('2026-11-16'), // "16/11/2026" em qualquer fuso
    formatDateTime('2026-05-16T12:00:00Z'), // "16/05/2026, 09:00" em São Paulo
    formatTime('08:05:00'), // "08:05"
    formatDateForInput(new Date()), // "2026-12-22"
    formatDateTimeForInput('2026-05-16T22:00:00-03:00'), // "2026-05-16T22:00" em São Paulo
    relativeTime(new Date(Date.now() - 90_000)), // "2 min atrás"
    relativeTime('2026-05-17T10:00:00Z', { locale: 'en', now: agora }), // "in 19h" em São Paulo
    relativeDayLabel('2026-05-15', { now: agora }), // "Ontem"
    relativeDayLabel(new Date(), { locale: 'en', labels: { today: 'Now' } }), // "Now"
  ];
}
```

| Função | Saída | Ausente | Observação |
| --- | --- | --- | --- |
| `formatDate` | `dd/MM/yyyy` | `—` | Um `yyyy-MM-dd` puro mostra o dia que ele nomeia em qualquer fuso. |
| `formatDateTime` | `dd/MM/yyyy HH:mm` | `—` | Mesmo contrato; `yyyy-MM-dd` aparece às `00:00`. |
| `formatTime` | `HH:mm` | `—` | Aceita instante, `Date` ou hora do dia (`"14:30:00"`, o `time` do FastAPI). Data sem hora dá `""`. |
| `formatDateForInput` | `yyyy-MM-dd` | `""` | Partes do calendário **local**, não `toISOString()`. |
| `formatDateTimeForInput` | `yyyy-MM-ddTHH:mm` | `""` | Idem, sem segundos. |
| `relativeTime` | `"2 horas atrás"`, `"em 3 dias"` | — | `locale` `'pt-BR'` (padrão) ou `'en'`; `now` opcional. |
| `relativeDayLabel` | `"Hoje"`, `"Ontem"` ou a data | `—` | Para cabeçalhos de lista agrupada por dia; compara dias do calendário local. |

!!! warning "`relativeTime` não trata ausente"
    Diferente dos outros, `relativeTime` não aceita `null` e não tem `fallback`: uma string
    que não é data produz `"em NaN anos"`. Valide antes de chamar.

!!! info "Diferença do web"
    No web `formatDateForInput` e `formatDateTimeForInput` alimentam `<input type="date">` e
    `<input type="datetime-local">`. No React Native não há esses inputs: use os valores
    para pré-preencher um `TextInput`, um campo de formulário ou a serialização que o seu
    `DatePicker` espera. O formato e a regra do fuso local são os mesmos.

!!! tip "As datas saem em `pt-BR`"
    `formatDate`, `formatDateTime` e `formatTime` usam sempre o padrão `pt-BR`. Para outro
    locale, use um `Intl.DateTimeFormat` declarado no nível do módulo.

## Documentos brasileiros e telefone

```tsx
import { formatCPF, formatPhone, formatPhoneBR, onlyDigits } from 'tempest-react-native-sdk/utils';

export function mascaras(): string[] {
  return [
    formatCPF('12345678909'), // "123.456.789-09"
    formatCPF('1234567'), // "123.456.7"
    formatPhone('1191234', { mobile: true }), // "(11) 91234"
    formatPhoneBR('11912345678'), // "(11) 91234-5678"
    onlyDigits('(11) 91234-5678'), // "11912345678"
  ];
}
```

| Função | O que faz |
| --- | --- |
| `formatCPF` | Máscara `XXX.XXX.XXX-XX` aplicada a dígitos parciais. |
| `formatCpf` | **Obsoleto**: alias de `formatCPF` (mesma saída), mantido por compatibilidade. Use `formatCPF`. |
| `formatPhone(value, { mobile? })` | `(XX) XXXX-XXXX` ou `(XX) XXXXX-XXXX` pelo tamanho; com `mobile: true`, agrupa `5+4` desde o primeiro dígito e insere o `9` que falta. |
| `formatPhoneBR` | Máscara pelo tamanho, sem a opção `mobile`. |
| `onlyDigits` | Remove tudo que não é dígito. |

!!! tip "Campo só de celular: `formatPhone(v, { mobile: true })`"
    Sem `mobile`, um celular digitado pela metade aparece como fixo (`(11) 9123-4`) e o
    hífen "pula" quando chega o 11º dígito. Com `mobile`, ele fica parado.

Validação (`validateCPF`, `validateCNPJ`), máscara de CNPJ (numérico ou alfanumérico) e CEP (`formatCNPJ`, `formatCEP`) e os campos prontos (`CPFInput`, `CNPJInput`, `CEPInput`) ficam no `/forms`, que também reexporta `formatCPF`, `formatPhone` e `FormatPhoneOptions`.

## Strings

```tsx
import { camelCase, capitalize, foldText, kebabCase, pluralize, slugify, truncate } from 'tempest-react-native-sdk/utils';

export function textos(): string[] {
  return [
    slugify('São Paulo / Centro'), // "sao-paulo-centro"
    truncate('The quick brown fox', 12), // "The quick b…"
    capitalize('hello world'), // "Hello world"
    camelCase('foo-bar_baz'), // "fooBarBaz"
    kebabCase('APIResponse'), // "api-response"
    pluralize(2, 'pessoa', 'pessoas'), // "pessoas"
    foldText('Usuários'), // "usuarios"
  ];
}
```

`truncate(input, max, suffix = '…')` conta o sufixo dentro de `max`. `pluralize` sem o
plural acrescenta `s`. `foldText` remove acentos e baixa a caixa — é a normalização que as
buscas do SDK usam, para que "joao" encontre "João".

## Arrays, objetos e ordenação

```tsx
import { chunk, compareValues, deepMerge, groupBy, omit, pick, range, uniqueBy } from 'tempest-react-native-sdk/utils';

type Usuario = { id: number; nome: string; cidade: string; senha?: string };

export function colecoes(usuarios: Usuario[]) {
  const porCidade = groupBy(usuarios, (u) => u.cidade);
  const unicos = uniqueBy(usuarios, (u) => u.id);
  const paginas = chunk(unicos, 20);
  const indices = range(0, 5);
  const ordenados = [...usuarios].sort((a, b) => compareValues(a.nome, b.nome));
  const publico = omit(usuarios[0] as Usuario, ['senha']);
  const resumo = pick(usuarios[0] as Usuario, ['id', 'nome']);
  return { porCidade, paginas, indices, ordenados, publico, resumo };
}

type Config = { api: { url: string; timeoutMs: number }; tags: string[] };

export function configuracao(): Config {
  const base: Config = { api: { url: 'https://api.exemplo.com', timeoutMs: 5000 }, tags: ['a'] };
  return deepMerge(base, { api: { timeoutMs: 10_000 } });
}
```

| Função | O que faz |
| --- | --- |
| `groupBy(items, key)` | `Record<chave, T[]>`. |
| `uniqueBy(items, key)` | Mantém a primeira ocorrência de cada chave. |
| `chunk(items, size)` | Fatias de `size`; lança `RangeError` com `size < 1`. |
| `range(start, end, step = 1)` | `end` exclusivo; passo na direção errada dá `[]`. |
| `compareValues(a, b)` | Comparador ciente de tipo: números como números, datas por instante, strings com ordem natural (`"item 2"` antes de `"item 10"`); `null`/`undefined` primeiro. |
| `pick(obj, keys)` / `omit(obj, keys)` | Cópia rasa com/sem as chaves. |
| `deepMerge(target, source)` | Mescla objetos simples recursivamente; **arrays são substituídos**, não mesclados. Recebe `DeepPartial<T>`. |
| `isEmpty(value)` | `true` para `null`, `undefined`, `''`, `[]`, `{}`, `Map`/`Set` vazios; `false` para números, booleanos e datas. |

## Type guards

```tsx
import { assertNever, isDefined, isEmpty, isNumber, isPlainObject, isString } from 'tempest-react-native-sdk/utils';

type Forma = { kind: 'circulo'; r: number } | { kind: 'quadrado'; lado: number };

export function area(forma: Forma): number {
  switch (forma.kind) {
    case 'circulo':
      return Math.PI * forma.r ** 2;
    case 'quadrado':
      return forma.lado ** 2;
    default:
      return assertNever(forma);
  }
}

export function guardas(valores: unknown[]): number {
  const presentes = valores.filter(isDefined);
  return (
    presentes.filter(isString).length +
    presentes.filter(isNumber).length +
    presentes.filter(isPlainObject).length +
    (isEmpty(presentes) ? 1 : 0)
  );
}
```

`assertNever` falha a compilação quando um caso de união fica sem tratamento e lança em
tempo de execução se um valor inesperado chegar.

## Funções e promises

```tsx
import { useEffect, useState } from 'react';
import { ScrollView, Text } from 'react-native';

import { debounce, memoizeOne, once, sleep, throttle, withTimeout } from 'tempest-react-native-sdk/utils';

declare function buscar(q: string): void;
declare function carregarConfig(): { versao: string };

export function BuscaComDebounce() {
  const [q, setQ] = useState('');
  useEffect(() => {
    const buscarDepois = debounce((texto: string) => buscar(texto), 300);
    buscarDepois(q);
    return () => buscarDepois.cancel();
  }, [q]);
  const onScroll = throttle(() => console.log('scroll'), 200);
  return (
    <ScrollView onScroll={onScroll} scrollEventThrottle={16}>
      <Text onPress={() => setQ(`${q}a`)}>{q}</Text>
    </ScrollView>
  );
}

export const config = once(() => carregarConfig());
export const soma = memoizeOne((a: number, b: number) => a + b);

export async function comPrazo(): Promise<Response | null> {
  await sleep(500);
  try {
    return await withTimeout(fetch('https://api.exemplo.com/lento'), 3000, 'API lenta');
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') return null;
    throw error;
  }
}
```

| Função | O que faz |
| --- | --- |
| `debounce(fn, wait)` | Executa na borda final, com os últimos argumentos; `.cancel()` descarta o pendente. |
| `throttle(fn, wait)` | Executa na hora (borda inicial) e depois no máximo uma vez por janela, com uma chamada final na borda de saída; `.cancel()` descarta a pendente. |
| `once(fn)` | Executa uma vez e devolve o mesmo resultado depois. |
| `memoizeOne(fn)` | Memoriza só a última chamada (argumentos comparados com `Object.is`). |
| `sleep(ms)` | Promise que resolve depois de `ms`. |
| `withTimeout(promise, ms, message?)` | Rejeita com um `Error` de `name === 'TimeoutError'` se `ms` passar antes. **Não cancela** a promise original. |

!!! tip "Para hooks, prefira `/hooks`"
    Em componente, `useDebounce` e afins do `/hooks` cuidam do ciclo de vida. As funções
    daqui servem para código fora do React ou para quando você controla o `cancel()`.

## IDs e URLs de terceiros

```tsx
import { Text } from 'react-native';

import { randomId, safeAttachmentUrl, safeImageUrl, safeLinkUrl } from 'tempest-react-native-sdk/utils';

export function novoRascunho() {
  return { id: randomId('rascunho'), criadoEm: new Date().toISOString() };
}

export function Link({ url }: { url: string }) {
  const href = safeLinkUrl(url);
  const img = safeImageUrl(url);
  const anexo = safeAttachmentUrl(url);
  return <Text>{href ?? img ?? anexo ?? 'link bloqueado'}</Text>;
}
```

- `randomId(prefix?)` — UUID do `expo-crypto`; com `prefix`, `"rascunho-<uuid>"`.
- `safeLinkUrl(raw)` — aceita `http:`, `https:`, `mailto:`, `tel:`, `sms:` e URLs relativas;
  `null` para o resto (inclusive `java\tscript:`).
- `safeImageUrl(raw)` — o mesmo, mais `data:image/...;base64` raster (SVG fica de fora).
- `safeAttachmentUrl(raw)` — `http:`, `https:`, `blob:`, relativas e `data:image` raster;
  devolve a URL **como veio** (preserva espaços).

!!! warning "Antes de `Linking.openURL` com dado de outra pessoa"
    Texto vindo de usuário (comentário, chat, ticket) pode trazer um esquema perigoso.
    Passe por `safeLinkUrl` e só abra se não for `null`.

## Exportar: CSV, XLSX e ZIP

```tsx
import { createZip, toCsv, writeXlsx, type CsvColumn } from 'tempest-react-native-sdk/utils';

type Usuario = { id: number; nome: string; cidade: string };

const colunas: CsvColumn<Usuario>[] = [
  { key: 'nome', header: 'Nome' },
  { key: 'cidade', header: 'Cidade', csv: (u) => u.cidade.toUpperCase() },
];

export async function exportar(usuarios: Usuario[]) {
  const csv = toCsv(usuarios, colunas, { delimiter: ';' });
  const planilha = writeXlsx(['Nome', 'Nota'], [['Ada', 99], ['Alan', null]]);
  const zip = await createZip(
    [
      { path: 'usuarios.csv', data: csv },
      { path: 'notas.xlsx', data: planilha },
    ],
    { onProgress: ({ loaded, total }) => console.log(`${loaded}/${total}`) },
  );
  return zip;
}
```

`toCsv(rows, columns, options?)`:

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `delimiter` | `',' \| ';'` | `','` | Use `';'` para o Excel em português, senão abre tudo numa coluna. |
| `bom` | `boolean` | `true` | Prefixa o BOM UTF-8, para o Excel não estragar os acentos. |
| `neutralizeFormulas` | `boolean` | `true` | Prefixa `'` em texto que começa com `=`, `+`, `-`, `@`, TAB ou CR (injeção de CSV, OWASP). Números nunca são prefixados. |

`writeXlsx(headers, rows)` gera uma planilha `.xlsx` de uma aba e devolve os **bytes**
(`Uint8Array`); `null` vira célula vazia, números são células numéricas.

`createZip(entries, options?)` monta um `.zip` e devolve um `Promise<Uint8Array>`. Cada
`ZipEntry` tem `path` (relativo, com `/`) e `data` (bytes, texto UTF-8 ou algo com
`arrayBuffer()`). As opções são `onProgress`, `signal` (`AbortSignal`) e `level`. Caminhos
vazios, repetidos ou que escapariam da pasta (`..`, absolutos, `\`) lançam `TypeError`.

!!! info "Diferença do web"
    - O `downloadCsv` do web **não existe** no nativo: gere a string com `toCsv`, grave com
      um módulo de arquivos e compartilhe com o `/share`.
    - `createZip` e `writeXlsx` **não comprimem** (as entradas são STORED): o web usa o
      `fflate`, que não é dependência do pacote nativo. O arquivo abre em qualquer lugar,
      mas não fica menor. `level` é aceito e ignorado.
    - Os dois devolvem `Uint8Array` em vez de `Blob`, porque o React Native não monta um
      `Blob` a partir de bytes.

## Storage em JSON

```tsx
import { createJsonStorage, storage } from 'tempest-react-native-sdk/utils';

const rascunhos = createJsonStorage();

export async function preferencias() {
  await storage.set('tema', { modo: 'escuro' });
  const tema = await storage.get('tema', { modo: 'claro' });
  await rascunhos.set('rascunho', { titulo: 'Sem título' });
  const cru = await rascunhos.getRaw('rascunho');
  await rascunhos.remove('rascunho');
  return { tema, cru };
}
```

`storage` é o store JSON padrão sobre o AsyncStorage. `createJsonStorage(codec?, adapter?)`
cria outro, com um `StorageCodec` (`serialize`/`deserialize`) e um `StorageAdapter`
próprios. `get(key, fallback)` devolve `fallback` quando a chave falta ou não decodifica;
escritas que falham são descartadas em silêncio. `getRaw`/`setRaw` pulam o codec.

!!! info "Diferença do web"
    No web os métodos são síncronos (`localStorage`). No nativo **todos devolvem
    `Promise`**, porque o AsyncStorage é assíncrono. O `compressedStorage` do web não foi
    portado.

Para preferências do usuário com tema e idioma, veja o
[tutorial de preferências](../tutorial/preferences.md).

## Validação com schema

`validateWithSchema(schema, value)` aceita um schema
[Standard Schema](https://standardschema.dev) (zod ≥ 3.24, valibot, arktype) ou qualquer
objeto com `.safeParse`, e devolve `{ ok: true, data }` ou `{ ok: false, issues }`, com cada
issue em `{ path, message }`:

```tsx
import { validateWithSchema, type SchemaLike } from 'tempest-react-native-sdk/utils';

declare const pedidoSchema: SchemaLike<{ id: string }>;

export function validar(payload: unknown) {
  const result = validateWithSchema(pedidoSchema, payload);
  if (!result.ok) {
    return result.issues.map((issue) => `${issue.path}: ${issue.message}`);
  }
  return result.data.id;
}
```

Um schema assíncrono é recusado como falha de validação, não lançado.

## Diagnósticos do SDK — `setDevBuild`

O SDK imprime `console.warn` de diagnóstico (credencial retida, token CSRF ausente) só em
desenvolvimento, detectado por `__DEV__`. `setDevBuild(true | false)` força o modo;
`setDevBuild(undefined)` volta à detecção.

## Cliente HTTP

O `/utils` reexporta `createHttpClient`, `HttpClient`, `createInMemoryCsrfAdapter` e os tipos
do cliente (`HttpClientConfig`, `RequestOptions`, `RetryOptions`…, também como
`HttpRequestOptions`/`HttpRetryOptions`). O uso está no
[tutorial de dados](../tutorial/data.md).

## Recapitulando

- Formatadores de leitura respondem `—` (ou `fallback`) a ausente; os "para input", `""`.
- `formatCurrency` (reais) × `formatCents` (centavos); `formatPercent` recebe fração.
- Datas respeitam o dia local: `formatDate('2026-11-16')` é 16/11 em qualquer fuso.
- `toCsv` protege contra injeção de fórmula; `writeXlsx` e `createZip` devolvem
  `Uint8Array` sem compressão.
- `storage`/`createJsonStorage` são assíncronos no nativo.
- `safeLinkUrl` antes de abrir qualquer URL vinda de outra pessoa.
