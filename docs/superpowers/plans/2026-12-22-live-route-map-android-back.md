# Plano: voltar do Android fecha o painel do marcador no `LiveRouteMap`

> **Para quem executa:** teste falhando primeiro, depois a correção. Passos usam `- [ ]`.

**Branch:** `fix/live-route-map-android-back` (já criada a partir da `dev` atualizada, com o #90). Não troque de branch.

**Defeito:** no Android, com o painel de um marcador aberto, o botão/gesto voltar sai da tela (vai para o navegador) em vez de fechar o painel. O painel só fecha pelo botão "Fechar" (`MapOverlays.tsx`, `onClosePanel`). Um painel aberto sobre o mapa é um estado temporário, como um sheet: o voltar deve fechá-lo primeiro.

**Pacote:** `packages/tempest-react-native-sdk/`. Arquivos: `src/services/geo/LiveRouteMap/index.tsx` (141 linhas, limite 150) e um teste novo em `src/services/geo/LiveRouteMap/__tests__/`.

## Regras

- Máquina modesta: **não** rode a suíte completa, `make check`, build nativo nem emulador. Só os comandos abaixo, `--maxWorkers=2`, um por vez.
- Não faça commit, push, stash, merge nem troca de branch. Não instale nada. Não altere `package.json`, `tsconfig.json` nem este plano.
- Leia pelo graphify (`graphify def`, `graphify callers`) e só os trechos necessários.
- **Não use** `useAndroidBackHandler` de `src/android`: ele lança erro em desenvolvimento fora do Android e `/geo` não deve depender de `/android`. Use `BackHandler` do `react-native` direto, registrado só quando `Platform.OS === 'android'` (lido na renderização) **e** há um painel aberto (marcador com `content`, a mesma regra de `openMarker` em `MapOverlays.tsx`).
- O handler fecha pelo mesmo caminho do botão (`setOpen(null)`, que chama `onMarkerOpenChange(null)`) e retorna `true`. Sem painel aberto, nada registrado: o voltar segue para o navegador.
- Se `index.tsx` passar de 150 linhas, extraia para um hook vizinho (ex.: `useCloseOnAndroidBack.ts`) com TSDoc em inglês.
- TSDoc e nomes de teste em inglês; sem `any`; sem novas supressões de lint. `unmount()` do RNTL é assíncrono: use `await`.

## Tarefas

- [ ] Teste `__tests__/LiveRouteMap.androidBack.test.tsx` (mock de `BackHandler.addEventListener` capturando o handler, `Platform.OS` trocado com `Object.defineProperty` e restaurado no fim):
  - Android, painel aberto: o voltar fecha o painel, chama `onMarkerOpenChange(null)` e retorna `true`.
  - Android, painel fechado (ou marcador sem `content`): nenhum listener registrado.
  - Fechar pelo botão remove o listener; desmontar com painel aberto remove o listener.
  - iOS: nenhum listener registrado.
  Rode e veja falhar.
- [ ] Implementar em `index.tsx` (ou hook vizinho).
- [ ] Atualizar o TSDoc de `LiveRouteMapProps`/do componente com uma linha sobre o voltar do Android, e o TSDoc de `closeLabel` se fizer sentido.
- [ ] `CHANGELOG.md` da raiz, `## [Unreleased]`: seção `### Fixed` (crie se não existir, depois de `### Added`/`### Changed`) com uma linha em inglês, no estilo das existentes.
- [ ] Se `docs/` descrever o painel do `LiveRouteMap` (procure por `LiveRouteMap` em `docs/*.md` e `docs/tutorial/`), acrescente uma frase PT e EN.

## Verificação

Dentro de `packages/tempest-react-native-sdk`:

- [ ] `npx jest src/services/geo/LiveRouteMap --maxWorkers=2`
- [ ] `npx tsc --noEmit` (só erros novos importam; os de `onnxruntime-react-native` e `react-native-webrtc` já existiam)
- [ ] `npx eslint src/services/geo/LiveRouteMap`

Na raiz: `npm run check:component-size`.

No fim, liste os arquivos alterados e sugira uma mensagem de commit em inglês (`fix(geo): ...`), sem atribuição.
