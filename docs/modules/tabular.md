# Tabular (scikit-learn no celular)

Modelo de scikit-learn respondendo **no próprio celular**, sem servidor de inferência e sem
mandar os dados do usuário para lugar nenhum, inclusive offline. O subpath
`tempest-react-native-sdk/tabular` roda o modelo que o
[`tempest-fastapi-sdk`](https://mauriciobenjamin700.github.io/tempest-fastapi-sdk/recipes/modelops/)
exporta: o mesmo arquivo e o mesmo contrato do `tempest-react-sdk/tabular` no web.

```tsx
import { loadEdgePackage } from 'tempest-react-native-sdk/tabular';

export async function scoreRisk() {
  const pkg = await loadEdgePackage('https://cdn.exemplo.com/models/risk');
  const { probabilities } = await pkg.predictor.predict([[42, 1, 3200, 0.7]]);
  const ranked = pkg.explain(probabilities[0] ?? []);
  console.log(pkg.runtime, pkg.manifest.version, pkg.featureNames, ranked[0]?.name);
  if (pkg.fallbackReason) console.warn(pkg.fallbackReason);
}
```

O módulo **não treina** nada. Ele executa um modelo treinado em Python e exportado com o
`edge_pipeline` do `tempest-fastapi-sdk`, que escreve uma **pasta**:

```text
risk/
├── risk.onnx          o modelo em ONNX
├── risk.tmc           o mesmo modelo, formato compacto (com compact=True)
├── baseline.json      referência dos dados de treino
└── manifest.json      o contrato: colunas, classes, versão, sha256
```

Publique essa pasta num servidor estático (CDN, bucket) e aponte o `loadEdgePackage` para ela.

## Duas rotas: sem runtime ou com ONNX

| Rota | Classe | Precisa de | Cobre |
| --- | --- | --- | --- |
| **Compacta** | `CompactPredictor` | nada além do SDK, funciona no Expo Go | linear (logística, linear, ridge, SGD, SVC linear), árvore, floresta, extra-trees e regressores dessas famílias, com `StandardScaler`/`MinMaxScaler` no Pipeline |
| **ONNX** | `TabularPredictor`, `useTabularPredictor` | `onnxruntime-react-native` + development build | qualquer grafo `ai.onnx.ml` que o scikit-learn exporte (gradient boosting, MLP…) |

Para a rota ONNX, instale a peer dependency opcional, registre o plugin no `app.json` e gere
um development build:

```bash
npx expo install onnxruntime-react-native
npx expo run:android   # ou: npx expo run:ios / eas build --profile development
```

```json title="app.json"
{
  "expo": {
    "plugins": ["onnxruntime-react-native"]
  }
}
```

Para conferir o `sha256` dos modelos (ligado por padrão no `loadEdgePackage`), instale também
o `expo-crypto`:

```bash
npx expo install expo-crypto
```

!!! tip "Exporte com `compact=True` sempre que o modelo couber"
    A rota compacta é aritmética em JavaScript puro: sem binário nativo, sem development
    build, sem peso no app. O exportador do Python compara o arquivo com as predições do
    scikit-learn e **se recusa a gravar** se discordarem. E o arquivo é dado, nunca código.

`isOrtRuntimeAvailable()`, `ORT_PACKAGE` e `OrtRuntimeUnavailableError` também são exportados
aqui, com o mesmo comportamento descrito em [Vision](vision.md#instalacao).

## Pacote de borda: `loadEdgePackage`

`loadEdgePackage(directoryUrl, options)` lê o `manifest.json`, valida, escolhe o runtime,
baixa o modelo, confere tamanho e `sha256` e devolve um preditor pronto.

```tsx
import { useEffect, useState } from 'react';

import { loadEdgePackage, type LoadedEdgePackage } from 'tempest-react-native-sdk/tabular';

export function useEdgePackage(url: string): LoadedEdgePackage | null {
  const [pkg, setPkg] = useState<LoadedEdgePackage | null>(null);
  useEffect(() => {
    let alive = true;
    let loaded: LoadedEdgePackage | null = null;
    void loadEdgePackage(url, { runtime: 'onnx' }).then((value) => {
      loaded = value;
      if (alive) setPkg(value);
      else void value.predictor.dispose();
    });
    return () => {
      alive = false;
      void loaded?.predictor.dispose();
    };
  }, [url]);
  return pkg;
}
```

`directoryUrl` pode ser a pasta (`.../risk` ou `.../risk/`) ou o próprio
`.../risk/manifest.json` (`MANIFEST_FILENAME`).

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `runtime` | `'auto' \| 'onnx' \| 'compact'` | `'auto'` | `'auto'` usa o compacto quando o pacote tem, senão ONNX. |
| `verifyIntegrity` | `boolean` | `true` | Confere `bytes` e `sha256` declarados no manifesto. |
| `cache` | `boolean \| ModelCacheOptions` | `true` | Guarda os bytes do modelo em memória. |
| `providers` | `readonly string[]` | `['cpu']` | Providers da rota ONNX. |
| `warmup` | `boolean` | `true` | Uma inferência descartável na criação (rota ONNX). |
| `sessionOptions` | `Record<string, unknown>` | — | Repassado ao `InferenceSession.create`. |
| `requestInit` | `RequestInit` | — | Opções do `fetch` (`headers`, `credentials`) enviadas em **toda** requisição do carregamento: manifesto, bytes do modelo e o download do preditor. Um `requestInit` dentro de `cache` vence para os bytes do modelo. |

Um modelo num endpoint autenticado:

```tsx
import { loadEdgePackage } from 'tempest-react-native-sdk/tabular';

export async function loadPrivateModel(token: string) {
  return loadEdgePackage('https://api.exemplo.com/models/risk', {
    requestInit: { headers: { Authorization: `Bearer ${token}` } },
  });
}
```

Uma falha de rede (`TypeError: Network request failed`) em qualquer requisição do
carregamento chega como `ModelFetchError`, com o erro original em `cause`.

O retorno, `LoadedEdgePackage`:

| Campo | Tipo | O que é |
| --- | --- | --- |
| `manifest` | `EdgeManifest` | O manifesto validado. |
| `predictor` | `PredictorLike` | `predict(rows)` e `dispose()`, seja compacto ou ONNX. |
| `runtime` | `'onnx' \| 'compact'` | Qual leitor atendeu. |
| `featureNames` | `readonly string[]` | A ordem das colunas no treino. |
| `classes` | `readonly string[]` | As classes, na ordem das colunas de score. |
| `explain(probabilities)` | `{ name, score }[]` | As probabilidades de uma linha, nomeadas e ordenadas da maior para a menor. |
| `fallbackReason` | `string \| undefined` | Preenchido quando o loader caiu de `onnx` para `compact`. |

!!! warning "A ordem das colunas é o campo que salva você"
    Um modelo alimentado com as features certas **na ordem errada** responde com confiança e
    errado, e nenhuma checagem em runtime pega isso. Monte a linha a partir de
    `pkg.featureNames`, não da ordem dos campos do seu formulário.

!!! info "Fallback para o compacto"
    Com `runtime: 'onnx'`, se o `onnxruntime-react-native` não estiver no binário (Expo Go) e
    o pacote tiver um `.tmc`, o loader usa o compacto, preenche `fallbackReason` e escreve um
    `console.warn`. Sem `.tmc`, a criação falha com `ModelLoadError`. Pedir
    `runtime: 'compact'` num pacote sem `.tmc` lança `ModelFetchError`.

### Integridade: `sha256` e `verifyIntegrity`

O cache é por URL. Sem conferência, um modelo republicado com o mesmo nome continuaria
respondendo com os bytes antigos ao lado de um manifesto novo. Por isso, com
`verifyIntegrity: true` (o padrão), o loader:

1. compara o tamanho com `bytes` do manifesto (quando maior que zero);
2. calcula o SHA-256 dos bytes (quando o manifesto declara `sha256`), com o `expo-crypto` ou,
   na falta dele, com `crypto.subtle`;
3. se não bate, baixa de novo uma vez ignorando o cache; se ainda não bate, lança
   `ModelFetchError`.

Sem `expo-crypto` e sem `crypto.subtle`, a conferência não tem como rodar e lança
`ModelIntegrityUnavailableError`. Instale o `expo-crypto` ou passe `verifyIntegrity: false`
conscientemente.

```tsx
import {
  loadEdgePackage,
  ModelFetchError,
  ModelIntegrityUnavailableError,
} from 'tempest-react-native-sdk/tabular';

export async function loadSafely() {
  try {
    return await loadEdgePackage('https://cdn.exemplo.com/models/risk');
  } catch (error) {
    if (error instanceof ModelIntegrityUnavailableError) {
      console.warn('Instale expo-crypto ou passe verifyIntegrity: false.');
    } else if (error instanceof ModelFetchError) {
      console.warn('Manifesto ou modelo inacessível ou inválido:', error.message);
    } else {
      throw error;
    }
    return null;
  }
}
```

!!! warning "`ModelIntegrityUnavailableError` estende `ModelFetchError`"
    Teste a subclasse **antes**, como no exemplo; na ordem inversa, o ramo de
    `ModelFetchError` engole os dois.

### Checar a versão sem baixar o modelo

`fetchEdgeManifest(directoryUrl, requestInit?)` baixa só o manifesto (algumas centenas de
bytes) e valida. A `version` é derivada do conteúdo: republicar os mesmos bytes não parece
versão nova.

```tsx
import { fetchEdgeManifest, validateEdgeManifest } from 'tempest-react-native-sdk/tabular';

export async function checkForUpdate(installedVersion: string) {
  const manifest = await fetchEdgeManifest('https://cdn.exemplo.com/models/risk');
  if (manifest.version !== installedVersion) {
    console.log(`Nova versão: ${manifest.version}`);
  }
  const bundled = validateEdgeManifest(require('./assets/models/risk/manifest.json'), 'risk (asset)');
  console.log(bundled.input.feature_names);
}
```

`validateEdgeManifest(raw, sourceLabel?)` valida um manifesto que você já tem (de um asset
JSON, por exemplo) e lança `ModelFetchError` quando:

- `schema_version` falta, não é inteiro, é menor que 1 ou maior que
  `SUPPORTED_MANIFEST_SCHEMA` (pacote de um SDK mais novo é **recusado**, com a instrução de
  atualizar);
- o caminho do arquivo do modelo ou de um runtime é absoluto, tem `..` ou `://`;
- `bytes` não é inteiro `>= 0`, ou `sha256` não tem 64 caracteres hexadecimais;
- faltam `input.feature_names` ou `output.classes`.

Campos desconhecidos são ignorados: um acréscimo compatível não quebra nada.

!!! info "Diferença do web"
    O web guarda os modelos no Cache Storage, que persiste entre aberturas. No React Native o
    cache é **só em memória** (o SDK não depende do `expo-file-system`). Para um app que
    precisa funcionar offline desde a primeira abertura, empacote o modelo como asset e use o
    `CompactPredictor` ou o `TabularPredictor` com os bytes ou o caminho local.

## `CompactPredictor`: sem runtime

```tsx
import { CompactPredictor } from 'tempest-react-native-sdk/tabular';

export async function predictCompact() {
  const predictor = await CompactPredictor.create('https://cdn.exemplo.com/models/risk.tmc');
  const { labels, probabilities, ms } = await predictor.predict([[5.1, 3.5, 1.4, 0.2]]);
  console.log(labels[0], probabilities[0], ms, predictor.info.featureNames);
}
```

- `CompactPredictor.create(source, requestInit?)`: `source` é uma URL (baixada com `fetch`)
  ou os bytes (`ArrayBuffer`/`Uint8Array`). Para um `.tmc` empacotado, leia os bytes com o
  `expo-file-system` ou o `expo-asset` e passe-os.
- `predict(rows)`: uma linha por array, na ordem de treino. Uma linha só continua embrulhada:
  `[[...]]`.
- `dispose()`: não libera nada, existe para você trocar de preditor sem `if`.
- `info` (`CompactPredictorInfo`): `kind` (`'linear'` ou `'tree_ensemble'`), `classes`,
  `numFeatures`, `featureNames`, `numTrees`, `isClassifier`, `estimator`.

Lança `ModelFetchError` quando a URL não baixa e `CompactFormatError` quando os bytes não são
um `.tmc` (por exemplo, um `.onnx` passado por engano) ou usam um layout mais novo que
`SUPPORTED_COMPACT_SCHEMA`.

## `TabularPredictor`: ONNX

```tsx
import { TabularPredictor } from 'tempest-react-native-sdk/tabular';

export async function predictOnnx() {
  const predictor = await TabularPredictor.create('https://cdn.exemplo.com/models/risk.onnx', {
    providers: ['cpu'],
    warmup: true,
  });
  const { labels, probabilities } = await predictor.predict([
    [5.1, 3.5, 1.4, 0.2],
    [6.7, 3.0, 5.2, 2.3],
  ]);
  console.log(labels, probabilities, predictor.info.numFeatures, predictor.info.isClassifier);
  await predictor.dispose();
}
```

`TabularPredictor.create(source, options)` aceita uma URL `http(s)` (baixada, **sem** cache;
use `useTabularPredictor` ou `fetchModelBytes` para cachear), um caminho local ou `file://`,
ou os bytes.

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `providers` | `readonly string[]` | `['cpu']` (`DEFAULT_TABULAR_PROVIDERS`) | O provider `cpu` implementa os operadores `ai.onnx.ml` do scikit-learn. |
| `warmup` | `boolean` | `true` | Roda uma linha de zeros na criação; falhas do aquecimento são ignoradas. |
| `sessionOptions` | `Record<string, unknown>` | — | Repassado ao `InferenceSession.create`. |
| `requestInit` | `RequestInit` | — | Opções do `fetch` usadas quando `source` é URL. Ignorado para caminho e bytes. |

O `info` (`TabularPredictorInfo`) descreve o grafo: `inputName`, `numFeatures` (ou `null`
quando o grafo não declara), `outputNames`, `labelOutput`, `probabilityOutput`,
`isClassifier` e `providers`. `warmup()` roda o aquecimento manualmente (a mesma grafia das
tarefas do `/vision` e da opção `warmup`; `warmUp()` continua como alias `@deprecated`) e
`dispose()` libera a sessão nativa.

O que o preditor resolve por você:

- **Rótulos `int64`** chegam do runtime como `bigint` e são convertidos para `number`;
  rótulos de texto continuam texto (`PredictedLabel = number | string`).
- **Qual saída é qual:** classificador devolve `label` e `probabilities`; regressor, uma
  `variable`. As saídas são casadas por nome, não por posição. Num regressor,
  `probabilities` vem vazio.
- **Saída ZipMap** (sequência de mapas) é reportada com a flag de export que a corrige.

!!! warning "Sem runtime, `create()` lança `ModelLoadError`"
    Como no `/vision` e no web, a falta do `onnxruntime-react-native` chega como
    `ModelLoadError`, com o `OrtRuntimeUnavailableError` no `cause` e a sugestão de exportar
    com `compact=True`. `error instanceof OrtRuntimeUnavailableError` também é `true`.

## `useTabularPredictor`: num componente

O hook carrega o modelo, guarda enquanto o componente existe e libera ao desmontar.

```tsx
import { useState } from 'react';
import { Button, Text, View } from 'react-native';

import { useTabularPredictor } from 'tempest-react-native-sdk/tabular';

const RISK_MODEL = 'https://cdn.exemplo.com/models/risk-v3.onnx';

export function RiskWidget() {
  const { predict, isReady, status, error, reload } = useTabularPredictor(RISK_MODEL);
  const [score, setScore] = useState<number | null>(null);

  const onPress = async () => {
    const { probabilities } = await predict([[42, 1, 3200, 0.7]]);
    setScore(probabilities[0]?.[1] ?? null);
  };

  if (status === 'error') {
    return <Button title={`Tentar de novo (${error?.message})`} onPress={reload} />;
  }
  return (
    <View>
      <Button title="Calcular risco" disabled={!isReady} onPress={onPress} />
      {score !== null && <Text>Risco: {(score * 100).toFixed(1)}%</Text>}
    </View>
  );
}
```

| Parâmetro / retorno | Tipo | Descrição |
| --- | --- | --- |
| `source` | `TabularModelSource \| null` | URL, caminho ou bytes. `null` adia o carregamento (`status: 'idle'`). |
| `options` | `UseTabularPredictorOptions` | As do `TabularPredictor`, mais `cache` (`boolean \| ModelCacheOptions`, padrão ligado para URL). |
| `predictor` | `TabularPredictor \| null` | O preditor carregado. |
| `status` | `'idle' \| 'loading' \| 'ready' \| 'error'` | Onde está o carregamento. |
| `error` | `Error \| null` | Por que falhou. |
| `isReady` | `boolean` | Pronto para `predict`. |
| `predict(rows)` | `Promise<TabularPrediction>` | Rejeita com `PredictorNotReadyError` se chamado antes de pronto: use `isReady`. |
| `reload()` | `() => void` | Carrega de novo, por exemplo depois de uma falha. |

!!! tip "Declare a fonte fora do render"
    O hook recarrega quando `source` muda de identidade. Uma URL constante (como `RISK_MODEL`)
    é estável; bytes (`Uint8Array`) criados no corpo do componente recarregariam o modelo a
    cada render. Guarde-os num `useMemo` ou num estado.

## O resultado: `TabularPrediction`

| Campo | Tipo | O que é |
| --- | --- | --- |
| `labels` | `readonly (number \| string)[]` | Classe prevista ou valor regredido, por linha. |
| `probabilities` | `readonly (readonly number[])[]` | Scores por classe, por linha; vazio num regressor. |
| `numRows` | `number` | Linhas previstas. |
| `ms` | `number` | Duração da inferência em milissegundos. |

## Cache de modelos em memória

```tsx
import {
  cacheModelBytes,
  clearModelCache,
  fetchModelBytes,
  isModelCached,
} from 'tempest-react-native-sdk/tabular';

export async function manageCache(bytes: Uint8Array) {
  const url = 'https://cdn.exemplo.com/models/risk.onnx';
  await cacheModelBytes(url, bytes);
  console.log(await isModelCached(url));
  const fresh = await fetchModelBytes(url, { revalidate: true });
  console.log(fresh.byteLength);
  await clearModelCache(url);
  await clearModelCache();
}
```

| Função | Descrição |
| --- | --- |
| `fetchModelBytes(url, options)` | Do cache quando existe, da rede quando não. Com `revalidate: true`, rede primeiro e cache como reserva. Lança `ModelFetchError` sem rede e sem cache. |
| `isModelCached(url, cacheName?)` | Se os bytes estão no cache. |
| `cacheModelBytes(url, bytes, cacheName?)` | Guarda bytes que você já tem (de um asset) sob a chave `url`. |
| `clearModelCache(url?, cacheName?)` | Remove um modelo, ou o balde inteiro sem `url`. |

`ModelCacheOptions`: `cacheName` (padrão `DEFAULT_MODEL_CACHE`, `'tempest-tabular-models'`),
`revalidate`, `requestInit` e `onProgress(loaded, total)`.

!!! info "Diferença do web"
    O `fetch` do React Native não entrega o corpo em partes, então `onProgress` é chamado uma
    vez só, no fim, com `loaded === total`. E o cache some quando o bundle JS recarrega.
    `configureOrtAssets` e as rotas `.ort` de runtime mínimo do web não existem aqui.

## Erros

Todos estendem `TabularError` e têm `name` literal, que sobrevive à minificação.

| Erro | Quando |
| --- | --- |
| `ModelFetchError` | Manifesto ou modelo não baixa (inclusive falha de rede), manifesto inválido, integridade não bate, pacote sem `.tmc` pedido como compacto. |
| `ModelIntegrityUnavailableError` | Há `sha256` a conferir e nem `expo-crypto` nem `crypto.subtle` estão disponíveis. Estende `ModelFetchError`. |
| `ModelLoadError` | O runtime falta (então também casa com `instanceof OrtRuntimeUnavailableError`) ou rejeitou o modelo. |
| `PredictorNotReadyError` | `predict` do `useTabularPredictor` chamado antes de o modelo carregar. Só no nativo: o web lança `Error`. |
| `UnsupportedGraphError` | O runtime não tem kernels para os operadores do grafo (um build reduzido sem `ai.onnx.ml`). |
| `CompactFormatError` | Os bytes não são um `.tmc` ou usam layout mais novo. |
| `FeatureShapeError` | Lote vazio, linhas de larguras diferentes ou número de colunas errado. |
| `InferenceError` | A sessão rodou mas a saída não pôde ser lida. |

```tsx
import { FeatureShapeError, TabularError, TabularPredictor } from 'tempest-react-native-sdk/tabular';

export async function safePredict(predictor: TabularPredictor) {
  try {
    await predictor.predict([[1, 2]]);
  } catch (error) {
    if (error instanceof FeatureShapeError) {
      console.warn('Linha com o número errado de colunas:', error.message);
    } else if (error instanceof TabularError) {
      console.warn(error.name, error.message);
    } else {
      throw error;
    }
  }
}
```

## Recapitulando

- Exporte com `edge_pipeline(..., compact=True)` e carregue com `loadEdgePackage(url)`: a
  rota compacta não precisa de runtime nem de development build.
- Para grafos que o compacto não cobre, instale `onnxruntime-react-native` e use
  `TabularPredictor` ou `useTabularPredictor`.
- Monte as linhas na ordem de `pkg.featureNames`.
- O `sha256` do manifesto é conferido por padrão; instale o `expo-crypto`.
- O cache é só em memória; para offline desde a primeira abertura, empacote o modelo.
