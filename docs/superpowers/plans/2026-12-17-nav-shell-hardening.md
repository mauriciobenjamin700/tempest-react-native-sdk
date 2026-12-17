# Plano de correção do PR #35: AppShell, AppBar, Page, NavigationRail, Sidebar, Tabs e layout

> **Para quem executa:** siga tarefa por tarefa, com o teste falhando antes da correção. Passos usam `- [ ]`.

**Objetivo:** corrigir teclado, leitor de tela, área segura, rolagem e renderização no servidor dos componentes de navegação, sem quebrar a API pública.

**Referência:** `tempest-react-sdk`; react-native-web 0.21.4 e React Native 0.88.2 em `node_modules`.

## Regras gerais

- Máquina modesta (i3-1215U, 16 GB): **não** rode a suíte completa, build nativo, emulador nem reinstale `node_modules`. Só os testes indicados, com `--maxWorkers=2`, um comando pesado por vez.
- Não faça commit, push, stash, merge nem troca de branch. Não instale dependências. Não altere `package.json`, `jest.config.js` nem este plano.
- Cada tarefa vira um commit separado: ponha os testes novos no arquivo de teste da própria tarefa e não misture arquivos entre tarefas. Só edite testes existentes quando o comportamento mudou de propósito.
- `index.tsx` de componente tem no máximo 150 linhas. `AppBar` tem 142 e `Tabs` 137: extraia para arquivos vizinhos, sem apagar TSDoc útil nem esticar linhas.
- TSDoc e nomes de teste em inglês. Atualize o TSDoc que deixar de ser verdade. Sem `any` e sem novas supressões de lint.
- Na web, o react-native-web descarta `accessibilityState`: use `aria-*`. `aria-current` e `aria-controls` não existem nos tipos do React Native: espalhe um objeto, como o `headingProps` do `AppBar`.
- Os testes rodam no ambiente do React Native, sem DOM. Para a web, troque `Platform.OS` para `'web'` com `Object.defineProperty` e restaure no fim. O preset não aceita `@jest-environment jsdom`.

## Defeitos

| # | Defeito | Onde |
|---|---------|------|
| 1 | Na web, o leitor de tela não sabe qual aba está selecionada: só há `accessibilityState` | `Tabs` |
| 2 | Na web, setas, `Home` e `End` não funcionam, cada aba é uma parada de `Tab`, e `activation` não tem efeito | `Tabs` |
| 3 | Duas `Tabs` com os mesmos ids na tela geram `nativeID` repetidos: o painel é rotulado pela aba da outra | `Tabs` |
| 4 | Dois painéis com o mesmo tipo de componente dividem o estado: o texto digitado numa aba aparece na outra | `Tabs` |
| 5 | Na web, o item ativo não é anunciado (falta `aria-current="page"`) | `NavigationRail`, `Sidebar` |
| 6 | O leitor de tela nunca lê o `badge`: o `accessibilityLabel` do item o esconde | `NavigationRail`, `Sidebar` |
| 7 | `badge={null}` ou `false` mostra uma bolinha vermelha vazia; `header`/`footer` nulos criam caixas vazias com margem | `NavigationRail` |
| 8 | A lista do trilho não rola: em janela baixa, os últimos destinos ficam inalcançáveis | `NavigationRail` |
| 9 | Dentro de uma linha (uso sugerido com `<Show above="md">`), `flexGrow: 1` estica a largura além de 240/80 | `Sidebar`, `NavigationRail` |
| 10 | `backIcon` em texto puro derruba o app no Android/iOS | `AppBar` |
| 11 | Com `centered`, um título longo não encolhe: cobre o botão de voltar e as ações | `AppBar` |
| 12 | Em celular deitado, o menu lateral e o botão de voltar ficam sob o recorte da câmera; sem `bottomNav`, o rodapé fica sob a barra de navegação | `AppShell`, `AppBar` |
| 13 | Uma `toolbar` com vários filtros estoura a largura do celular | `Page` |
| 14 | O projeto gera a web com `output: "server"`: o servidor calcula largura 0 e o navegador, a real, no primeiro render. A hidratação diverge, e estilos errados (padding, direção) podem ficar na tela | `internal/breakpoints.ts` |
| 15 | Linhas da `Sidebar` e abas têm cerca de 36dp de altura, abaixo do alvo mínimo de 44 | `Sidebar`, `Tabs` |

---

### Tarefa 1: Tabs (defeitos 1 a 4 e 15)

**Arquivos:** `Tabs/index.tsx`, `Tabs/TabButton.tsx` (novo), `Tabs/useTabKeyboard.ts` (novo), `Tabs/useRevealActiveTab.ts`, `Tabs/styles.module.ts`; `__tests__/tabsA11y.test.tsx` (novo), `__tests__/tabs.test.tsx`.

**Interfaces:**
- `targetTabIndex(items: readonly { disabled?: boolean }[], from: number, key: string): number` em `useTabKeyboard.ts`: mesmas regras do SDK web. `ArrowLeft`/`ArrowRight` pulam abas desabilitadas e dão a volta; `Home`/`End` vão para a primeira/última habilitada; `-1` se nenhuma estiver habilitada ou a tecla for outra.
- `useTabKeyboard(...)`: guarda o id focado e as refs das abas, e devolve por aba as props `ref`, `tabIndex`, `onFocus`, `onBlur` e `onKeyDown`. **Só na web**; no nativo devolve `{}`, porque `tabIndex: -1` no Android tiraria a aba do alcance de um teclado físico.
- `useRevealActiveTab` passa a expor `reveal(id: string | undefined): void`.

- [ ] Testes que falham:
  - `aria-selected` é `true` na aba ativa e `false` nas outras (o `toBeSelected` dos testes atuais continua passando).
  - web: só a aba ativa tem `tabIndex` 0; as demais, -1. Se a ativa estiver desabilitada, o 0 vai para a primeira habilitada. Nativo: nenhuma aba recebe `tabIndex`.
  - web: `ArrowRight` na última habilitada vai para a primeira, pulando a desabilitada, chama `preventDefault` e `onChange` com o novo id. Com `activation="manual"`, move o foco e o `tabIndex` 0, mas não chama `onChange`. Ao sair o foco, o `tabIndex` 0 volta para a aba ativa.
  - web: tecla com `altKey`, `ctrlKey`, `metaKey` ou `shiftKey` é ignorada, sem `preventDefault`.
  - duas `Tabs` com os mesmos ids têm `nativeID` diferentes, e cada painel aponta para a aba da própria instância.
  - web: só a aba ativa tem `aria-controls`, igual ao `nativeID` do painel (os outros painéis não existem).
  - trocar de aba entre dois conteúdos do mesmo componente com `useState` não leva o estado junto.
- [ ] Ids com `useId()` como prefixo. Painel com `key={active.id}`.
- [ ] O foco usa `focus({ preventScroll: true })` na ref, seguido de `reveal(id)`, para a página não pular.
- [ ] A tecla vem de `event.nativeEvent.key`, como em `internal/spaceKeyProps.ts`.
- [ ] Aba com `minHeight: 44` e conteúdo centralizado na vertical.
- [ ] No TSDoc, `activation` passa a ter efeito na web e nenhum no toque.

### Tarefa 2: NavigationRail e Sidebar (defeitos 5 a 9 e 15)

**Arquivos:** `NavigationRail/*`, `Sidebar/{index,SidebarEntry}.tsx`, `Sidebar/styles.module.ts`, `internal/navItemLabel.ts` (novo); `__tests__/sideNavigationA11y.test.tsx` (novo), `__tests__/sideNavigation.test.tsx`.

**Interfaces:**
- `navItemLabel(label: ReactNode, badge?: ReactNode): string | undefined`: `textOf(label)`; se houver texto no `badge`, `"Caixa, 3"`. Sem texto no `label`, devolve `undefined`, para o nome vir do conteúdo.

- [ ] Testes que falham:
  - web e nativo: o item ativo tem `aria-current="page"`, os outros não; `accessibilityState.selected` continua para o nativo.
  - o nome é `"Início, 3"` com `badge: 3`, e `"Início, 0"` com `badge: 0`. Na `Sidebar` recolhida, o nome também inclui o `badge`, embora ele não apareça.
  - `badge` `null`, `false` ou `''` não cria a bolinha no trilho; `0` cria. `header={null}` e `footer={false}` não criam caixas.
  - a lista do trilho fica em um `ScrollView`; `header` e `footer` ficam fora dele.
  - as raízes de `Sidebar` e `NavigationRail` não têm `flexGrow` e têm `height: '100%'`.
- [ ] Decida se o slot aparece pelo resultado de `renderTextChildren` (`!= null`), que já trata `null`, booleano e texto vazio. Vale também para `header`, `footer` e `badge` da `Sidebar`.
- [ ] `ScrollView` do trilho: `flexGrow: 0`, `flexShrink: 1`, `width: '100%'`, sem indicador vertical. O rodapé continua no fundo. O `role="navigation"` continua na raiz.
- [ ] Linha da `Sidebar` com `minHeight: 44`.
- [ ] Ajuste o teste atual que busca `name: 'Início'` no item com `badge`.

### Tarefa 3: AppBar, AppShell e Page (defeitos 10 a 13)

**Arquivos:** `AppBar/index.tsx`, `AppBar/AppBarLeading.tsx` (novo), `AppBar/useSideBalance.ts` (novo), `AppBar/styles.module.ts`, `AppShell/{index.tsx,styles.module.ts}`, `Page/styles.module.ts`; `__tests__/appShellInsets.test.tsx` (novo), `__tests__/appShell.test.tsx`.

**Interfaces:**
- `useSideBalance(): { leadingPad: number; actionsPad: number; onLeadingLayout; onActionsLayout }`: mede a largura natural dos dois lados. O menor recebe a diferença como espaço, e o maior recebe 0.

- [ ] Testes que falham:
  - `backIcon="←"` sai dentro de um `Text` com a cor do tom da barra.
  - `centered`: o título tem `flexShrink: 1` e `flexGrow: 0`; os lados têm `flexGrow: 1`, `flexShrink: 0` e `flexBasis: 'auto'`. Com `onLayout` de 40 no lado esquerdo e 120 nas ações, o esquerdo recebe `paddingEnd: 80` e o direito, `paddingStart: 0`.
  - sem `centered`, ou sem título, o leiaute atual não muda. Sem título, a marca pode encolher (`flexShrink: 1`); com título, continua `0`.
  - `AppBar` usa `edges` `['top', 'left', 'right']`; dentro do conteúdo de um `AppShell` (`MainLandmarkContext`), só `['top']`, porque a lateral já foi descontada.
  - `AppShell`, janela de 1024: o menu lateral fica em `SafeAreaView` com `left`, mais `top` se não houver `navbar` e `bottom` se não houver `footer`.
  - `AppShell`: o rodapé desconta `left` e `right`, e também `bottom` quando o `bottomNav` não está na tela. O `bottomNav` desconta `bottom`, `left` e `right`.
  - a `toolbar` da `Page` tem `flexWrap: 'wrap'`.
- [ ] Em `useSideBalance`, o `onLayout` fica em uma `View` interna, e o espaço extra, na externa. Se medir a própria caixa que recebe o espaço, o valor se realimenta.
- [ ] Fundo `theme.colors.surface` no invólucro do menu lateral, para a faixa sob o recorte não mudar de cor.
- [ ] Quebre em várias linhas a linha de mais de 100 colunas do `sidebar` em `AppShell/index.tsx`.
- [ ] TSDoc: no `AppBar`, as bordas descontadas, e que o anúncio da troca de título vale para Android e web (o iOS não tem região viva). No `AppShell`, quais slots já descontam a área segura.

### Tarefa 4: breakpoints no servidor (defeito 14)

**Arquivos:** `internal/breakpoints.ts`, `Responsive/index.tsx` (TSDoc), `Layout/Grid.tsx` (TSDoc); `__tests__/breakpointsSsr.test.tsx` (novo).

- [ ] Teste que falha: com `renderToString` de `react-dom/server`, um componente que usa `useViewportBreakpoint` devolve largura `0` e `xs`, mesmo com a janela simulada em 1024. No `render` normal, a primeira renderização já traz 1024, sem passar por 0.
- [ ] `useViewportBreakpoint`: use `useSyncExternalStore` com `subscribe` vazio, `getSnapshot` `true` e `getServerSnapshot` `false`; enquanto for `false`, a largura é `0`. Assim o servidor e a hidratação veem o mesmo valor, e o React atualiza logo depois. No nativo nada muda.
- [ ] TSDoc de `Show`: troque a frase que diz não haver primeira passada no servidor.
- [ ] TSDoc de `Grid`: registre que mudar o número de colunas (girar a tela) remonta as células, então o estado de um campo deve ficar fora dela.

---

## Verificação

```bash
npx jest src/shared/components/ui/__tests__/{appShell,appShellInsets,layout,logicHelpers,sideNavigation,sideNavigationA11y,tabs,tabsA11y,breakpointsSsr}.test.tsx src/shared/components/Reveal src/features/showcase/__tests__/NavigationDemos.test.tsx src/sdk/__tests__/publicApi.test.ts --maxWorkers=2
npx tsc --noEmit
npx eslint <arquivos alterados>
npm run check:component-size && npm run check:sdk-boundary && npm run check:platform && npm run check:parity
```

No fim, informe os resultados e o que não foi verificado. Não faça commit.

## Fora do escopo

- `href` da `Sidebar` como link real na web: divergência documentada, fica para decisão dos mantenedores.
- Esmaecimento nas pontas das `Tabs`, `Reveal` ao rolar (`once`, `threshold`) e `Grid` que preserva o estado ao mudar de colunas.
