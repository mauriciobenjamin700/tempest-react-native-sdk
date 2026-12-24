# Checagem do erro de ONNX no Hermes — plano de implementação

**Goal:** confirmar num celular que `instanceof OrtRuntimeUnavailableError` funciona no Hermes, inclusive com o erro embrulhado em `ModelLoadError`.

**Architecture:** um demo novo no showcase roda as checagens no motor do aparelho e mostra o resultado. As checagens puras ficam numa função separada, testável no Jest. O carregamento real do ONNX tem um botão próprio.

**Tech Stack:** Expo SDK 58, React Native 0.88, Hermes, Jest.

**Spec:** issue #108, item "Confirmar num build Hermes que `instanceof OrtRuntimeUnavailableError` casa com o `ModelLoadError` embrulhado".

## Global Constraints

- Branch `test/hermes-ort-instanceof`, já criada de `dev`. **Não commitar, não dar push, não trocar de branch, não instalar pacotes.**
- **Não alterar o SDK** (`packages/`). Só `apps/showcase`.
- Textos de UI em PT-BR, JSDoc em inglês, `index.tsx` com no máximo 150 linhas.
- TDD. Testes só dos arquivos alterados, com `--maxWorkers=2`; nada pesado em paralelo. Comandos curtos, um por vez.
- `CHANGELOG.md` não muda: é só o showcase.

## Risco a observar no aparelho

`onnxruntime-react-native` está instalado, mas o Expo Go não tem o módulo nativo. O pacote chama `NativeModules.Onnxruntime.install()` ao ser avaliado e quebra. O `require` do Metro (`metro-runtime/src/polyfills/require.js`, `guardedLoadModule`), quando chamado fora de outro carregamento, captura essa exceção e chama `ErrorUtils.reportFatalError` antes de devolver `undefined`. Hipótese: tela vermelha em dev, e app fechado em produção, apesar do `try/catch` do SDK. **Não corrigir agora**: primeiro confirmar no celular. Por isso o carregamento real não roda junto com as checagens puras.

## Tarefa 1: demo "Checagem do runtime"

Caminhos em `apps/showcase/src/features/showcase/`.

**Criar**
- `components/demos/RuntimeCheckDemo/index.tsx`, `styles.module.ts`, `runtimeChecks.ts`
- `__tests__/RuntimeCheckDemo.test.tsx`

**Modificar**
- `types/index.ts`: slug `'runtime-check'`
- `data/registry.ts`: item logo **antes** de `live-route-map`; categoria `Utils`; nome `Runtime Check`; `importPath` `tempest-react-native-sdk/vision`; o snippet mostra `OrtSession.create` num `try/catch` com `instanceof OrtRuntimeUnavailableError`
- `components/DemoRenderer/index.tsx`: registrar o demo
- `apps/showcase/.maestro/catalog.yaml`: passo do slug novo, na mesma ordem do registry

**Interfaces**

```ts
// runtimeChecks.ts
export type CheckResult = { id: string; label: string; passed: boolean; detail: string };
export type EngineName = 'Hermes' | 'outro';
export function detectEngine(): EngineName;          // 'HermesInternal' em globalThis
export function runInstanceofChecks(): CheckResult[]; // síncrona, não carrega o ONNX
export function checkRealLoad(): Promise<CheckResult>; // OrtSession.create(new Uint8Array([0]))
```

`runInstanceofChecks` devolve, nesta ordem, usando só as classes de `/vision` e `/tabular`:

| id | label | passa quando |
|---|---|---|
| `direct` | Erro direto é reconhecido | `new OrtRuntimeUnavailableError('x')` casa |
| `vision` | Embrulhado no ModelLoadError do /vision | `new ModelLoadError('x', { cause })` casa, e continua sendo `ModelLoadError` |
| `tabular` | Embrulhado no ModelLoadError do /tabular | idem, com a classe de `/tabular` |
| `cause` | O cause é preservado | `wrapped.cause` é a mesma instância |
| `other` | Outro erro não é confundido | `ModelLoadError` sem `cause` e com `cause: new Error()` não casam |

`checkRealLoad` (`id: 'real-load'`):
- rejeitou, casa com `ModelLoadError` e com `OrtRuntimeUnavailableError`: passa, `detail` "ONNX ausente, erro reconhecido";
- rejeitou com `ModelLoadError` que não casa: se `isOrtRuntimeAvailable()`, passa com "ONNX presente, modelo inválido recusado"; senão falha com `name: message`;
- qualquer outro erro, ou promessa resolvida: falha com o detalhe.

Nenhuma das duas funções lança. Exceção dentro de uma checagem vira `passed: false`.

**Tela**
- Badge do motor: "Motor: Hermes" (`success`) ou "Motor: outro" (`warning`).
- Botão "Rodar checagens" (puras) e botão "Carregar modelo de teste" (real), com o aviso: "No Expo Go, pode aparecer uma tela vermelha. Se aparecer, tire um print e feche."
- Cada resultado: label, badge "OK" ou "Falhou" e o detalhe. Resumo "N de M passaram".
- O segundo botão mantém os resultados do primeiro na tela, e fica desabilitado enquanto carrega.
- O demo não toca no ONNX ao montar: nem `isOrtRuntimeAvailable()`.

**Passos**
- [ ] Testes: `runInstanceofChecks()` devolve os 5 ids na ordem, todos `passed`; `detectEngine()` com e sem `globalThis.HermesInternal`; `checkRealLoad()` com `onnxruntime-react-native` mockado para lançar (ver `packages/tempest-react-native-sdk/src/services/onnx/__tests__/missingRuntime.test.ts`), com runtime presente cujo `InferenceSession.create` rejeita, e com um que resolve; a tela mostra "5 de 5 passaram"; o módulo do ONNX não é carregado ao montar nem em "Rodar checagens"; o segundo botão mantém os resultados anteriores.
- [ ] Ver falhar, implementar, ver passar: `cd apps/showcase && npx jest RuntimeCheckDemo --maxWorkers=2`
- [ ] `cd apps/showcase && npx jest registryImports maestroFlows Showcase.test --maxWorkers=2`
- [ ] `npx eslint` nos arquivos alterados, `npm run typecheck`, `npm run check:component-size`
- [ ] `git status --short` e um resumo do que fez, do que não rodou e de desvios.

## Tarefa 2: teste no celular (feito em 2026-12-24)

- [x] "Rodar checagens" no Expo Go: 5 de 5, sem tela vermelha. O `instanceof` funciona no Hermes.
- [x] "Carregar modelo de teste": aparece tela vermelha. **Hipótese do risco confirmada.**

## Tarefa 3: não carregar o ONNX sem o módulo nativo

Nesta tarefa o SDK muda. As outras Global Constraints continuam valendo.

**Causa:** o `require` do Metro reporta como fatal o erro do módulo ao ser avaliado, antes do `try/catch` do SDK. A saída é não avaliar o pacote quando o nativo não está no binário.

**Arquivos** (em `packages/tempest-react-native-sdk/src/services/onnx/`)
- Modificar: `runtime.ts`, `__tests__/runtime.test.ts`
- Modificar também: `CHANGELOG.md`; no showcase, o aviso do `RuntimeCheckDemo` e seu teste

**Interface** (interna a `runtime.ts`, sem exportar)

```ts
function isNativeBindingMissing(): boolean;
```

`true` só quando as três condições valem:
1. `typeof globalThis.__r === 'function'`: o carregador é o Metro, o único que transforma o erro em fatal. Fora dele (Jest), o `try/catch` já basta, e quem simula o pacote com `jest.mock` não precisa simular o nativo.
2. `typeof globalThis.OrtApi === 'undefined'`: a mesma condição que o pacote usa antes de chamar `install()`.
3. `NativeModules.Onnxruntime == null` (de `react-native`).

Em `requireRuntime`, antes do `try` com o `require`: se faltar, lançar o mesmo `OrtRuntimeUnavailableError` de hoje, com a mesma mensagem e `cause: new Error('Native module Onnxruntime is not in this binary.')`. Extrair a montagem da mensagem para uma função usada nos dois casos. **O `require` continua diretamente dentro do `try`**, sem `if` em volta (ver o comentário no topo do arquivo). Explicar no JSDoc o porquê da checagem.

- [ ] Testes em `runtime.test.ts`, definindo e restaurando `globalThis.__r`, `globalThis.OrtApi` e `NativeModules.Onnxruntime`:
  - Metro, sem nativo: lança `OrtRuntimeUnavailableError`, a mensagem cita Expo Go, `isOrtRuntimeAvailable()` é `false`, e a factory do pacote **não é chamada**;
  - Metro, com `NativeModules.Onnxruntime`: carrega o pacote;
  - Metro, sem `NativeModules.Onnxruntime` mas com `OrtApi` já instalado: carrega o pacote;
  - sem Metro e sem nativo: carrega o pacote simulado (comportamento de hoje);
  - Metro, sem nativo: `OrtSession.create` e `TabularPredictor.create` rejeitam com o `ModelLoadError` do módulo, que casa com `OrtRuntimeUnavailableError`.
- [ ] Ver falhar, implementar, ver passar: `cd packages/tempest-react-native-sdk && npx jest services/onnx services/vision services/tabular --maxWorkers=2`
- [ ] Showcase: trocar o aviso por "No Expo Go, o ONNX não existe: o esperado é \"ONNX ausente, erro reconhecido\"." e ajustar o teste.
- [ ] CHANGELOG, em `[Unreleased]` / `### Fixed`, em inglês, citando `(#108)`: carregar um modelo ou chamar `isOrtRuntimeAvailable()` com o pacote instalado mas sem o módulo nativo não dispara mais o erro fatal do React Native.
- [ ] `npx eslint` nos arquivos alterados, `npm run typecheck`, `npm run check:sdk-boundary`, `node scripts/gen-subpath-reference.mjs --check`.
- [ ] Resumo com o que fez, o que não rodou e desvios.

Fora do escopo: outros peers opcionais carregados do mesmo jeito, como o `react-native-webrtc`.

**Reteste no Expo Go (2026-12-24):** 6 de 6, sem tela vermelha.
