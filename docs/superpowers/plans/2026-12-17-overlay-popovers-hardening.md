# Plano de correção do PR #34: Popover, Tooltip, menus, Lightbox, Tour e indicadores de status

> **Para quem executa:** siga tarefa por tarefa, com o teste falhando antes da correção. Passos usam `- [ ]`.

**Objetivo:** corrigir foco, teclado, leitor de tela, área segura e estado dos painéis flutuantes e indicadores, sem quebrar a API pública.

**Referência:** `tempest-react-sdk`; react-native-web 0.21.4 e React Native 0.88.2 em `node_modules`.

## Regras gerais

- Máquina modesta (i3-1215U, 16 GB): **não** rode a suíte completa, build nativo, emulador nem reinstale `node_modules`. Só os testes indicados, com `--maxWorkers=2`, um comando pesado por vez.
- Não faça commit, push, stash, merge nem troca de branch. Não instale dependências. Não altere `package.json`, `jest.config.js` nem este plano.
- Cada tarefa vira um commit separado: ponha os testes novos no arquivo de teste da própria tarefa. Só edite testes existentes quando o comportamento mudou de propósito.
- `index.tsx` de componente tem no máximo 150 linhas. `ContextMenu` tem 148 e `DropdownMenu` 140: extraia para arquivos vizinhos, sem apagar TSDoc útil nem esticar linhas.
- TSDoc e nomes de teste em inglês. Atualize o TSDoc que deixar de ser verdade. Sem `any` e sem novas supressões de lint.
- Na web, o react-native-web descarta `accessibilityState` e `accessibilityHint`: use `aria-*`.
- Os testes rodam no ambiente do React Native, sem DOM. Para a web, troque `Platform.OS` para `'web'`, simule `document` em `globalThis` quando precisar e restaure tudo no fim. O preset não aceita `@jest-environment jsdom`.
- Não use `useSafeAreaInsets`: ele lança erro sem provider, e vários testes renderizam sem ele. Use o `useOverlayInsets` da Tarefa 1.

## Defeitos

| # | Defeito | Onde |
|---|---------|------|
| 1 | Na web, o foco inicial vai para o fundo invisível (`Pressable` com `tabIndex` 0), e `Enter` ali fecha o painel | `FloatingLayer`, `Tour` |
| 2 | Na web, fechar um menu ou o `Tour` não devolve o foco ao botão: a armadilha do react-native-web guarda o foco anterior depois que o menu já focou a si mesmo | `FloatingLayer`, `TourCard` |
| 3 | Na web, `Enter` em `ContextMenu trigger="click"` lança erro: o evento vem cru, sem `nativeEvent`. No nativo, o toque do leitor de tela não traz posição, e o menu abre no canto | `ContextMenu` |
| 4 | Na web, o `DropdownMenu` abre sem item ativo, as setas no gatilho não abrem o menu e `Tab` não fecha, ao contrário do SDK web | `DropdownMenu`, `MenuList` |
| 5 | Menu mais alto que a tela não rola, e painéis podem ficar sob a barra de status ou de navegação | `MenuList`, `FloatingLayer`, `Tour` |
| 6 | Na web há `role="dialog"` aninhados, e o de fora não tem nome | `FloatingLayer`, `Popover`, `Tour`, `Lightbox` |
| 7 | Item marcável é anunciado como item comum na web | `MenuList` |
| 8 | No iOS, o VoiceOver não consegue fechar `Popover` e menus sem escolher um item | `FloatingLayer` |
| 9 | Girar a tela ou redimensionar a janela deixa o painel na posição antiga | `useAnchorRect` |
| 10 | Na web, o texto do `Tooltip` não chega ao leitor de tela, e `Esc` só o fecha se o foco estiver no gatilho | `Tooltip` |
| 11 | `Tour`: alvo fora da tela prende o cartão na borda, embora a documentação prometa centralizar; a troca de passo não é anunciada | `Tour` |
| 12 | `Lightbox` sem `onIndexChange` reabre na última foto vista, e não em `index`; se a lista encolhe, as setas partem de um índice inexistente | `useLightboxNavigation` |
| 13 | `Lightbox` e `OfflineIndicator` ignoram a área segura: o botão de fechar e a barra ficam sob o recorte da câmera | `Lightbox`, `OfflineIndicator` |
| 14 | `OfflineIndicator` cria a região `aria-live` junto com o texto, então a queda pode não ser anunciada; no iOS nunca é | `OfflineIndicator` |
| 15 | `SyncStatusBadge` chama `getState`/`subscribe` soltos: um motor escrito como classe perde o `this` e quebra | `SyncStatusBadge` |

---

### Tarefa 1: painéis ancorados e menus (defeitos 1 a 9)

**Arquivos:** `internal/OverlayBackdrop.tsx`, `internal/useRestoreFocus.ts`, `internal/useOverlayInsets.ts` (novos); `internal/{FloatingLayer,MenuList}.tsx`, `internal/{useAnchorRect,cloneTrigger,menuStyles}.ts`, `Popover/index.tsx`, `DropdownMenu/*`, `ContextMenu/*`; `__tests__/FloatingMenus.test.tsx` (novo), `__tests__/OverlayA11y.test.tsx`.

**Interfaces:**
- `OverlayBackdrop`: **cópia idêntica, byte a byte**, da versão do PR #33. Já está em `src/shared/components/ui/internal/OverlayBackdrop.tsx`; não a edite, senão o merge da pilha conflita.
- `useRestoreFocus(): void` — na web, guarda `document.activeElement` em `useLayoutEffect` (antes dos efeitos que focam o painel; só na primeira vez, por causa do `StrictMode`) e o foca de novo na limpeza de um `useEffect`, se ainda estiver no documento. A devolução precisa ser em `useEffect`: em `useLayoutEffect` a armadilha de foco ainda está ativa e puxa o foco de volta.
- `useOverlayInsets(): EdgeInsets` — `useContext(SafeAreaInsetsContext)`, ou zeros sem provider.
- `FloatingLayerProps` ganha `label?: string`.
- `MenuListProps` ganha `onDismiss: () => void`.
- `cloneTrigger` ganha um último parâmetro opcional `onKeyDown?: (event: KeyDownEvent) => void`, chamado depois do `onKeyDown` do próprio gatilho.
- `triggerLabel(trigger): string | undefined` em `cloneTrigger.ts` — `aria-label` do gatilho ou `textOf` do seu `label`.

- [ ] Testes que falham:
  - web: o fundo de `Popover` e de `DropdownMenu` não tem `tabIndex`, e `onClick` fecha.
  - web: com um `document` simulado cujo `activeElement` é o gatilho, fechar o menu chama `focus` nesse elemento uma vez. Se o elemento saiu do documento, não chama.
  - web: `onPress` do `ContextMenu trigger="click"` com um evento cru (`{ key: 'Enter' }`, sem `nativeEvent`) abre o menu no retângulo medido do gatilho. Nativo: o mesmo com `{ nativeEvent: {} }`. Com `pageX/pageY` ou `clientX/clientY`, continua abrindo no ponto, inclusive em `0,0`.
  - web: segurar o botão do mouse (`nativeEvent.type === 'mousedown'`) não abre o menu com `trigger="contextmenu"`; um toque longo (`'touchstart'`) abre.
  - web: `DropdownMenu` abre com o primeiro item selecionável ativo; `ArrowDown` no gatilho também; `ArrowUp` ativa o último; `Tab` fecha com `preventDefault`. Nativo: abre sem item ativo.
  - o menu tem `ScrollView`, e o painel tem `maxHeight` igual à altura da janela menos insets e margens. Com insets `{ top: 40, bottom: 48 }`, um painel junto à borda de baixo termina acima de `altura - 48 - margem`, e um junto ao topo começa em pelo menos `40 + margem`.
  - web: o host `Modal` recebe `aria-label` (`Popover` e `DropdownMenu`: o nome do gatilho; `ContextMenu`: `'Menu de contexto'`), e o painel do `Popover` não tem `role`. Nativo: o painel continua `role="dialog"`.
  - web: item marcável tem `role="menuitemcheckbox"`; nativo: `menuitem`.
  - `accessibilityEscape` no painel fecha; com `closeOnEsc={false}` no `Popover`, não.
  - mudar as dimensões da janela com o painel aberto mede a âncora de novo.
- [ ] Área segura em `FloatingLayer`: não altere `computeAnchorPosition`. Desloque a âncora por `-insets.left/-insets.top`, reduza a janela pelos insets, calcule e some os insets ao resultado.
- [ ] `MenuList`: a `View` `testID="menu-list"` fica por fora com `flexShrink: 1`, e as linhas vão em um `ScrollView` dentro dela. O foco e as teclas continuam iguais.
- [ ] `pointOf` devolve `null` quando o evento não traz coordenadas, e o `ContextMenu` mede o gatilho. Na web, um ponto vindo de `pageX/pageY` desconta `window.scrollX/scrollY`.

### Tarefa 2: Tooltip (defeito 10)

**Arquivos:** `Tooltip/index.tsx`, `Tooltip/useTooltipVisibility.ts`, `__tests__/TooltipWeb.test.tsx` (novo).

- [ ] Testes que falham:
  - web: aberto, o gatilho tem `aria-describedby` igual ao `nativeID` do balão; fechado, volta ao valor do próprio gatilho. Nativo: nunca recebe.
  - web: com o balão aberto só por `hoverIn`, `keydown` de `Escape` no `document` fecha, e o ouvinte é removido ao fechar.
  - `disabled` passando a `true` com o balão aberto esconde o balão, e ele não reaparece quando volta a `false`.
- [ ] O ouvinte do `document` substitui a checagem de `Escape` no `onKeyDown` injetado. Não injete mais `onKeyDown` no gatilho.

### Tarefa 3: Tour e Lightbox (defeitos 1, 2, 5, 6, 11, 12, 13)

**Arquivos:** `Tour/{index,TourCard}.tsx`, `Tour/useTourLayout.ts`, `Lightbox/index.tsx`, `Lightbox/useLightboxNavigation.ts`, `__tests__/TourLightbox.test.tsx` (novo), `__tests__/OverlayA11y.test.tsx`.

- [ ] Testes que falham:
  - web: os fundos do `Tour` (`OverlayBackdrop`, `testID="tour-backdrop"`) não têm `tabIndex`, e `onClick` chama `onClose`.
  - web: fechar o `Tour` devolve o foco (`useRestoreFocus` em `TourCard`).
  - web: o host `Modal` do `Tour` recebe como nome o texto do título, inclusive `title={<Text>Um</Text>}`, ou `Passo 1 de 2` sem título. O cartão tem `role="group"` com o mesmo nome e sem `aria-modal`. Nativo: `role="dialog"` e `aria-modal`.
  - título e corpo do passo ficam em uma `View` com `aria-live="polite"`.
  - alvo medido inteiramente fora da janela: sem destaque (`tour-spotlight`), com o cartão centralizado. Alvo parcialmente visível: destaque normal.
  - com insets `{ top: 40, bottom: 48 }`, o cartão não invade essas faixas.
  - web: o host `Modal` do `Lightbox` recebe o `alt` da foto atual, e a `View` interna não tem `role` nem `aria-modal`.
  - `Lightbox index={1}` não controlado: avançar, fechar e reabrir mostra `2 / 3`. A mudança de `index` continua respeitada.
  - lista de 3 encolhe para 2 com a terceira aberta: a próxima foto, com `loop`, é a primeira.
  - com insets `{ top: 59, bottom: 34, left: 10, right: 12 }`, o `Lightbox` tem `paddingTop` 59, `paddingBottom` 34, `paddingLeft` 10 e `paddingRight` 12. Sem insets, mantém o espaçamento atual.
- [ ] `useTourLayout`: mesma técnica de deslocamento da Tarefa 1 ao chamar `placeCard`, que não muda. O destaque e os fundos continuam em coordenadas da janela.

### Tarefa 4: indicadores de status (defeitos 13, 14, 15)

**Arquivos:** `OfflineIndicator/{index.tsx,styles.module.ts}`, `SyncStatusBadge/index.tsx`, `__tests__/OverlayStatusLive.test.tsx` (novo).

- [ ] Testes que falham:
  - online, existe uma `View` `aria-live="polite"` vazia; offline, a barra aparece dentro dela. As props do usuário (`testID`, `style`) continuam na barra.
  - iOS: `AccessibilityInfo.announceForAccessibility` recebe o texto ao cair e ao voltar, e nada na primeira renderização online. Android e web: não é chamado.
  - com inset superior 59, `position="top"` usa `top` de pelo menos 59; com inset inferior 34, `bottom` de pelo menos 34. Sem insets, os valores atuais.
  - `SyncStatusBadge sync={new Engine()}`, com `getState` e `subscribe` como métodos que usam `this`, mostra o estado, acompanha a mudança e assina uma única vez entre renderizações.
- [ ] A região preenche o pai (`StyleSheet.absoluteFill`), não recebe toques (`pointerEvents: 'box-none'`) e leva o `zIndex` da barra. Nela, `role="status"`; a barra deixa de ter `role` e `aria-live` próprios.

### Tarefa 5: verificação

- [ ] `npx jest src/shared/components/ui/__tests__/FloatingMenus.test.tsx src/shared/components/ui/__tests__/TooltipWeb.test.tsx src/shared/components/ui/__tests__/TourLightbox.test.tsx src/shared/components/ui/__tests__/OverlayStatusLive.test.tsx src/shared/components/ui/__tests__/OverlayA11y.test.tsx src/shared/components/ui/__tests__/OverlayAnchoring.test.tsx src/shared/components/ui/__tests__/OverlayMediaTour.test.tsx src/shared/components/ui/__tests__/OverlayPopovers.test.tsx src/shared/components/ui/__tests__/OverlayStatus.test.tsx src/shared/components/ui/__tests__/TooltipPlacement.test.tsx src/shared/components/ui/__tests__/TourTargetLayout.test.tsx src/features/showcase/__tests__/OverlayPopoverDemos.test.tsx src/sdk/__tests__/publicApi.test.ts --maxWorkers=2`
- [ ] `npm run typecheck`, depois `npx eslint src/shared/components/ui src/features/showcase`
- [ ] `npm run check:component-size`, `npm run check:sdk-boundary`, `npm run check:platform`
- [ ] Relate: quais testes falharam antes da correção, o que passou e o que ficou sem verificar.

## Fora do escopo

Elemento destacado pelo `Tour` continuar clicável, rolar até o alvo, botões dentro de `ContextMenu` no leitor de tela, abrir um `Modal` a partir de um item de menu no iOS, `Esc` do `Tooltip` dentro de um `Modal` e i18n.
