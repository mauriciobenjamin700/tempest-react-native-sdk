# Desempenho (`/perf`)

Quanto custou rodar aquele modelo no aparelho do usuário? Quanto tempo a finalização da
compra levou, etapa por etapa, e quanto disso foi a interface travada? O `/perf` responde
com dois instrumentos e um formatador:

- **`createInferenceProfiler`** — cronometra um pipeline (carregar modelo, pré-processar,
  inferir) e monta um relatório com tempos, perfil do aparelho e tamanho dos modelos.
- **`createPerfMonitor`** — monitor de sessão: mede interações etapa por etapa, com o custo
  na thread de JS, e expõe um snapshot para um painel de desenvolvimento ou para telemetria.
- **`formatDurationMs`** — transforma milissegundos em texto legível, com locale.

```tsx
import { createInferenceProfiler, createPerfMonitor, formatDurationMs } from 'tempest-react-native-sdk/perf';
```

## Instalação

Nada é obrigatório. O `expo-device` é **peer opcional**: com ele, `deviceMemoryGb` passa a
trazer a RAM total do aparelho no Android e no iOS; sem ele, o campo fica `null`.

```bash
npx expo install expo-device
```

!!! info "Nada é inventado"
    Todo número que a plataforma não expõe volta como `null`, nunca como um palpite ou um
    zero. Um painel pode mostrar `—` e uma média pode pular a amostra, em vez de somar um
    zero fabricado.

## Cronometrando um pipeline — `createInferenceProfiler`

Crie um profiler por execução, envolva cada etapa em `stage` e peça o relatório no fim:

```tsx
import { createInferenceProfiler, type InferenceReport } from 'tempest-react-native-sdk/perf';

type Detector = { predict: (uri: string) => Promise<{ speed: { inference: number } }[]> };
declare function loadDetector(): Promise<Detector>;

export async function detectarComPerfil(uri: string): Promise<InferenceReport> {
  const profiler = createInferenceProfiler();
  const detector = await profiler.stage('load-model', () => loadDetector());
  const results = await profiler.stage('detect', () => detector.predict(uri));
  profiler.mark('forward-pass', results[0]?.speed.inference ?? 0);
  const pares = profiler.stageSync('post-process', () => results.length * 2);
  void pares;
  return profiler.report();
}
```

| Método | Descrição |
| --- | --- |
| `stage(name, run)` | Roda uma etapa assíncrona, registra a duração e devolve o que `run` resolveu. A duração é registrada mesmo se `run` rejeitar. |
| `stageSync(name, run)` | O mesmo, para uma etapa síncrona. |
| `mark(name, durationMs)` | Registra uma duração medida em outro lugar — o `speed` de uma predição do `/vision`, por exemplo. Nomes repetidos **acumulam**. |
| `report(options?)` | Monta o `InferenceReport` com tudo o que foi registrado até agora. |

O `InferenceReport`:

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `timings` | `Record<string, number>` | Milissegundos por etapa, na ordem em que apareceram. |
| `totalMs` | `number` | Do `createInferenceProfiler()` até o `report()`. |
| `device` | `DeviceProfile` | Perfil do aparelho (veja abaixo). |
| `models` | `ProfiledModelSize[]` | Tamanho de cada modelo pedido em `options.models`. |
| `measuredAt` | `number` | Epoch em ms de quando o relatório foi montado. |

!!! warning "Etapas concorrentes não fatiam o total"
    Cada etapa é medida de forma **independente**. Duas etapas que rodam ao mesmo tempo são
    cobradas, cada uma, pelo seu tempo de relógio inteiro — então a soma de `timings` pode
    passar de `totalMs`. Ao mostrar o detalhamento, não desenhe as etapas como fatias de um
    total.

!!! info "Diferença do web: tamanho dos modelos"
    `report({ models })` mede o tamanho de cada modelo no **Cache Storage** do navegador
    (`cachedResponseBytes(cacheName, url)`). Android e iOS não têm Cache Storage, então lá
    `bytes` vem sempre `null`. No nativo, informe o tamanho que você já conhece (por
    exemplo, o do arquivo baixado) por fora do relatório.

## O perfil do aparelho — `readDeviceProfile`

```tsx
import { Text } from 'react-native';

import { readDeviceProfile } from 'tempest-react-native-sdk/perf';

export function PerfilDoAparelho() {
  const device = readDeviceProfile();
  return (
    <Text>
      RAM: {device.deviceMemoryGb ?? '—'} GB · núcleos: {device.hardwareConcurrency ?? '—'}
    </Text>
  );
}
```

| Campo | Android / iOS | Web |
| --- | --- | --- |
| `deviceMemoryGb` | RAM total do `expo-device` (`Device.totalMemory`), em GiB com uma casa; `null` sem o módulo | `navigator.deviceMemory` (só Chromium, arredondado) |
| `hardwareConcurrency` | sempre `null` | `navigator.hardwareConcurrency` |
| `jsHeapUsedMb` | sempre `null` | `performance.memory` (só Chromium) |

## Mostrando durações — `formatDurationMs`

```tsx
import { formatDurationMs } from 'tempest-react-native-sdk/perf';

export function duracoes(): string[] {
  return [
    formatDurationMs(0.04), // "<1 ms"
    formatDurationMs(142.6), // "143 ms"
    formatDurationMs(4321), // "4.32 s"
    formatDurationMs(4321, { locale: 'pt-BR' }), // "4,32 s"
    formatDurationMs(180_000, { maxUnit: 'min' }), // "3 min"
    formatDurationMs(5_400_000, { maxUnit: 'h', locale: 'pt-BR' }), // "1,5 h"
    formatDurationMs(4321, { decimals: 1 }), // "4.3 s"
    formatDurationMs(null, { fallback: 'n/d' }), // "n/d"
  ];
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `locale` | `string` | `'en'` | Locale BCP 47 do separador decimal. Use `'pt-BR'` para `"4,32 s"`. |
| `maxUnit` | `'s' \| 'min' \| 'h'` | `'s'` | Maior unidade permitida. Com o padrão, três minutos viram `"180.00 s"`. |
| `decimals` | `number` | 2 em segundos; até 1 em min/h | Casas decimais fixas para unidades acima de ms. |
| `fallback` | `string` | `'—'` | Texto para valor ausente, não finito ou negativo. |

Abaixo de 1 ms o resultado é `"<1 ms"` (e não `"0 ms"`, que leria como "não medido"). A
troca de unidade acontece pelo valor **impresso**: `999.6` arredonda para `1000` e sai
`"1.00 s"`, não `"1000 ms"`.

!!! tip "Passe `locale: 'pt-BR'` em app brasileiro"
    O padrão `'en'` existe por compatibilidade com a versão sem opções. Num app em
    português, passe o locale em toda chamada — ou embrulhe a função num helper do app.

## Monitor de interações — `createPerfMonitor`

### 1. Crie um monitor, uma vez

Crie o monitor **no início do app, fora do React**. Os observadores só veem o que acontece
depois de existirem, e um monitor recriado a cada render perde o histórico.

```tsx
import { createPerfMonitor, perfReportToEvent } from 'tempest-react-native-sdk/perf';

declare const telemetry: { track: (event: { name: string; properties?: Record<string, unknown> }) => void };

export const perf = createPerfMonitor({
  sampleRate: __DEV__ ? 1 : 0.1,
  historySize: 20,
  onReport: (report) => telemetry.track(perfReportToEvent(report)),
});
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `onReport` | `(report: InteractionReport) => void` | — | Recebe cada relatório sorteado por `sampleRate`. |
| `sampleRate` | `number` | `1` | Fração (`0…1`) dos relatórios entregues a `onReport`. Reduza em produção. |
| `devtools` | `boolean` | `true` | Grava cada etapa como `performance.measure()` numa trilha "Tempest" do painel Performance; se o runtime não suportar User Timing, é ignorado sem erro. |
| `historySize` | `number` | `20` | Quantos relatórios e gestos o snapshot guarda. |
| `pressureIntervalMs` | `number` | `1000` | Período de amostragem da Compute Pressure (só web). |

### 2. Meça uma interação, etapa por etapa

```tsx
import { createPerfMonitor } from 'tempest-react-native-sdk/perf';

const perf = createPerfMonitor();

export async function finalizarCompra(): Promise<void> {
  const trace = perf.trace('checkout');
  await trace.span('validar', async () => true);
  await trace.span('pagar', async (step) => {
    await step.span('tokenizar', async () => 'tok');
    await step.span('cobrar', async () => 'ok');
  });
  trace.mark('servidor', 84);
  const report = await trace.end();
  console.log(report.totalMs, report.spans, report.cpu.longFrameMs);
}
```

- `trace(name)` abre uma interação; `end()` fecha e devolve o `InteractionReport` (chamar
  duas vezes devolve o mesmo relatório).
- `span(name, run)` / `spanSync(name, run)` medem uma etapa; o `run` recebe um escopo para
  etapas aninhadas, que viram caminhos como `pagar/cobrar`. O nome não pode conter `/`.
- `mark(name, durationMs)` registra uma etapa medida em outro lugar (o `Server-Timing` de um
  servidor, o `speed` de uma predição), terminando agora.

Cada `TraceSpan` traz `name`, `path`, `depth`, `startMs`, `durationMs`, `longFrameMs` e
`failed`. O relatório traz ainda `cpu` (`longFrameMs`, `longFrames`, `peakPressure`),
`battery`, `input`, `device` e `failed`.

### 3. O que é medido em cada plataforma

| Medida | Android / iOS | Web |
| --- | --- | --- |
| Tempo por etapa | exato (`performance.now()`) | exato |
| Frames longos (≥ 50 ms) | amostrador de intervalos do `requestAnimationFrame` na thread de JS (`support.longFrames === 'animation-frame'`) | Long Animation Frames ou Long Tasks |
| Pressão de CPU | `null` | Compute Pressure (Chromium) |
| Latência de entrada | `null` | Event Timing |
| Bateria | `null` | Battery Status API (Chromium) |

!!! info "Diferença do web"
    No Android e no iOS não existem PerformanceObserver, Battery Status nem Compute
    Pressure. O custo de CPU vem de intervalos de 50 ms ou mais entre dois frames na thread
    de JS; intervalos que atravessam o app em segundo plano são descartados. Trabalho na
    thread de UI nativa ou em worklets não aparece nessa medida.

### 4. Em desenvolvimento: um painel com `usePerfMonitor`

O web tem um `<PerfHud>` pronto; no nativo ele **não se aplica** (veja a
[paridade](../parity.md)). Monte o seu painel com `usePerfMonitor`, que assina o monitor e
re-renderiza a cada mudança:

```tsx
import { Text, View } from 'react-native';

import { createPerfMonitor, formatDurationMs, usePerfMonitor } from 'tempest-react-native-sdk/perf';

const perf = createPerfMonitor();

export function PainelDePerf() {
  const snapshot = usePerfMonitor(perf);
  const ultimo = snapshot.reports[0];
  return (
    <View>
      <Text>Última interação: {ultimo ? ultimo.name : '—'}</Text>
      <Text>Duração: {formatDurationMs(ultimo?.totalMs, { locale: 'pt-BR' })}</Text>
      <Text>
        Frames longos: {ultimo?.cpu.longFrames ?? '—'} ({formatDurationMs(ultimo?.cpu.longFrameMs, { locale: 'pt-BR' })})
      </Text>
      <Text>Fonte: {snapshot.support.longFrames ?? 'indisponível'}</Text>
    </View>
  );
}
```

O `PerfSnapshot` traz `battery`, `pressure`, `inputs` (gestos recentes), `reports`
(relatórios recentes, mais novo primeiro) e `support` (quais fontes a plataforma expõe). Ele
é estável entre mudanças, seguro para `useSyncExternalStore`. Para desligar os observadores,
chame `perf.stop()`; os traces continuam funcionando, sem dados novos de CPU.

### 5. Em produção: amostragem e telemetria

`perfReportToEvent(report, eventName?)` achata o relatório num `TelemetryEvent` (nome
padrão `'perf.interaction'`): cada etapa vira uma propriedade `span.<caminho>.ms` e os
escalares sobem para o topo. Valores ausentes continuam `null`, que os backends de analytics
tratam como "não definido". Combine com `sampleRate` baixo: cada relatório é um evento.

## Recapitulando

- `createInferenceProfiler` cronometra um pipeline com `stage`/`stageSync`/`mark` e
  `report()`; etapas concorrentes podem somar mais que o total.
- `readDeviceProfile` traz a RAM pelo `expo-device` no nativo; o resto fica `null`.
- `formatDurationMs` formata com `locale`, `maxUnit`, `decimals` e `fallback`.
- `createPerfMonitor` (uma vez, fora do React) + `trace`/`span`/`end` medem interações; no
  nativo o custo de CPU vem de frames longos na thread de JS.
- `usePerfMonitor` alimenta um painel; `perfReportToEvent` alimenta a telemetria.
