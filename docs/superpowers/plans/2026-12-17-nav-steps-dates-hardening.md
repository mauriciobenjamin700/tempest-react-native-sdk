# Plano de correção do PR #36: Stepper, Wizard, Pagination, Carousel e seletores de data/hora

> **Para quem executa:** siga tarefa por tarefa, com o teste falhando antes da correção. Passos usam `- [ ]`.

**Objetivo:** corrigir teclado, leitor de tela, rolagem, telas pequenas e concorrência dos componentes deste PR, sem quebrar a API pública.

**Referência:** `tempest-react-sdk`; react-native-web 0.21.4 e React Native 0.88.2 em `node_modules`.

## Regras gerais

- Máquina modesta (i3-1215U, 16 GB): **não** rode a suíte completa, build nativo, emulador nem reinstale `node_modules`. Só os testes indicados, com `--maxWorkers=2`, um comando pesado por vez.
- Não faça commit, push, stash, merge nem troca de branch. Não instale dependências. Não altere `package.json`, `jest.config.js` nem este plano.
- Cada tarefa vira um commit separado: ponha os testes novos no arquivo de teste da própria tarefa e não misture arquivos entre tarefas. Só edite testes existentes quando o comportamento mudou de propósito.
- `index.tsx` de componente tem no máximo 150 linhas. `Carousel` tem 150 e `Wizard` 145: extraia para arquivos vizinhos, sem apagar TSDoc útil nem esticar linhas.
- TSDoc e nomes de teste em inglês. Atualize o TSDoc que deixar de ser verdade. Sem `any` e sem novas supressões de lint.
- Na web, o react-native-web descarta `accessibilityState`, `accessibilityValue` e `accessibilityHint`: use `aria-*`, **mantendo** os `accessibility*` para o nativo. Props que não existem nos tipos do React Native (`aria-current`, `aria-haspopup`, `aria-describedby`) entram por um objeto espalhado.
- Os testes rodam no ambiente do React Native, sem DOM. Para a web, troque `Platform.OS` para `'web'` com `Object.defineProperty` e restaure no fim. O preset não aceita `@jest-environment jsdom`. Por isso, leia `Platform.OS` durante a renderização, nunca em constante de módulo.
- Nenhum teste pode reproduzir laço de renderização: o Jest estoura a memória.

## Defeitos

| # | Defeito | Onde |
|---|---------|------|
| 1 | Na web, `Enter` em um dia chama `onSelect` duas vezes: no `keydown` do componente e no `keyup` do `Pressable`. No `DateRangePicker`, o intervalo começa e termina no mesmo dia | `MonthGrid` |
| 2 | Na web, o leitor de tela não sabe o que está selecionado ou marcado: só há `accessibilityState` | dias, meses, horas, páginas, tamanhos de página, pontos do `Carousel`, etapa ativa do `Stepper` |
| 3 | Na web, `Espaço` não escolhe um `radio`, setas não funcionam e cada opção é uma parada de `Tab` (mais de 80 no seletor de hora) | `TimeColumn`, `MonthPicker`, tamanhos da `Pagination` |
| 4 | O diálogo não rola: em celular pequeno ou deitado, "Limpar" e "Concluir" ficam fora da tela. Também ignora a área segura e a barra de status do Android | `DatePickerDialog` |
| 5 | Na web, o foco inicial do diálogo cai no fundo invisível, onde `Enter` fecha tudo, e há dois `dialog` aninhados, o de fora sem nome | `DatePickerDialog` |
| 6 | Na web, o `aria-label` do campo esconde a data escolhida, e erro e ajuda nunca são lidos | `DatePicker` |
| 7 | No Android, as colunas não rolam dentro de uma tela que rola (falta `nestedScrollEnabled`) | `TimeColumn` |
| 8 | A rolagem até a hora escolhida usa altura fixa (42): com fonte grande do sistema, erra o alvo | `TimeColumn` |
| 9 | Sem valor e com hoje fora de `[min, max]`, o calendário abre em um mês todo desabilitado; em `datetime-local`, escolher a hora antes do dia emite a data de hoje, fora dos limites | `Calendar`, `DateRangePicker`, `DatePicker` |
| 10 | O título sai "Dezembro De 2026": `capitalize` põe maiúscula em toda palavra | `MonthHeader`, `DateRangePicker` |
| 11 | No `DateRangePicker`, o cabeçalho sem título cria um `heading` vazio | `MonthHeader` |
| 12 | No iOS, trocar de mês não é anunciado: não há região viva, ao contrário do que diz o TSDoc | `MonthHeader`, `DateRangePicker` |
| 13 | Toque duplo em "Concluir" com `onComplete` assíncrono conclui duas vezes | `useWizardControls` |
| 14 | Voltar enquanto `validate` está pendente é desfeito quando ele resolve: o usuário é jogado para a frente | `useWizardControls` |
| 15 | Abaixo de 640 o SDK web põe o `Stepper` horizontal na vertical; aqui ele continua horizontal e os rótulos se espremem em colunas de poucos pontos | `Stepper` |
| 16 | No nativo, a etapa só de leitura não é um elemento acessível: rótulo e estado ativo não são lidos juntos | `Stepper` |
| 17 | Na web móvel, o `Carousel` usa `touch-action: none` (efeito de `scrollEnabled={false}`): deslizar o dedo sobre ele não rola a página | `Carousel` |
| 18 | Na web, `Tab` entra nos slides escondidos; o navegador rola até eles e o slide visível deixa de bater com o índice | `Carousel` |
| 19 | Na web, as setas são capturadas dentro de um campo de texto do slide, e `Alt+←` (voltar do navegador) também | `Carousel`, `MonthGrid` (só modificadores) |
| 20 | `defaultIndex={2}` desliza animado ao montar, e girar a tela também anima | `useCarouselScroll` |
| 21 | Se os slides diminuírem, o índice aponta para um que não existe: tudo fica escondido | `Carousel` |
| 22 | Pontos com alvo de 16 e sem quebra de linha: muitos slides estouram a largura | `Carousel` |
| 23 | Botões de 36 (página, mês, setas) abaixo do alvo mínimo de 44 | `PageButton`, `MonthHeader`, `CarouselArrows` |

---

### Tarefa 1: Pagination e teclado de opções (defeitos 2, 3 e 23)

**Arquivos:** `internal/useRovingOptions.ts` (novo), `Pagination/{index,PageButton}.tsx`, arquivo novo em `Pagination/` para o grupo de tamanhos; `__tests__/paginationA11y.test.tsx` (novo).

**Interface:**
- `useRovingOptions({ count, selectedIndex, isDisabled?, selectOnArrow, onSelect }): (index: number) => RovingOptionProps`. **Só na web**; no nativo devolve `{}`. Na web devolve `ref`, `tabIndex`, `onFocus`, `onBlur` e `onKeyDown`:
  - uma única parada de `Tab`: a opção focada, senão a selecionada, senão a primeira habilitada.
  - `ArrowDown`/`ArrowRight` avançam e `ArrowUp`/`ArrowLeft` voltam, pulando desabilitadas e dando a volta; movem o foco e, com `selectOnArrow`, também escolhem.
  - `Espaço` escolhe (ignora repetição) e chama `preventDefault`. `Enter` fica com o `Pressable`.
  - tecla com `altKey`, `ctrlKey`, `metaKey` ou `shiftKey` é ignorada, sem `preventDefault`.

- [ ] Testes que falham: o contrato acima com `Platform.OS` `'web'`; página ativa com `aria-current="page"` e as outras sem; tamanho ativo com `aria-checked` `true`, outros `false`; no nativo, nenhum `tabIndex`.
- [ ] `Pagination` troca `useWindowDimensions` por `useViewportBreakpoint().below('sm')` (mesmo 640), para herdar a correção de hidratação do #35.
- [ ] `hitSlop={4}` no `PageButton`.

### Tarefa 2: Calendar e DateRangePicker (defeitos 1, 2, 9 a 12, 19 e 23)

**Arquivos:** `internal/{MonthGrid,MonthHeader}.tsx`, `internal/monthGrid.styles.ts`, `internal/dates.ts`, `internal/calendarNames.ts`, `internal/useAnnounceOnIos.ts` (novo), `Calendar/index.tsx`, `DateRangePicker/{index.tsx,styles.module.ts}`; `__tests__/monthGridA11y.test.tsx` (novo), `__tests__/datePickers.test.tsx`.

**Interfaces:**
- `clampDate(date: Date, minDate?: Date, maxDate?: Date): Date` em `dates.ts`.
- `capitalizeFirst(text: string): string` em `calendarNames.ts`: só a primeira letra. `monthTitle` não muda.
- `useAnnounceOnIos(message: string | undefined): void`: no iOS, chama `AccessibilityInfo.announceForAccessibility` quando a mensagem muda, nunca na montagem.

- [ ] Testes que falham:
  - web: `keydown` de `Enter` em um dia **não** chama `onSelect` (o `Pressable` cuida disso); `Espaço` chama uma vez e ignora repetição; seta com modificador é ignorada.
  - web: dias com `role` `gridcell` e `aria-selected` `true`/`false`. Nativo: `role` `button`.
  - sem valor, `maxDate` em 2008 abre em dezembro de 2008; `minDate` futura abre no mês dela. `value`, `defaultValue`, `month` e `defaultMonth` têm prioridade e não são limitados.
  - o título visível é "Dezembro de 2026".
  - `MonthHeader` sem título não tem `heading`: só um espaço com `aria-hidden`.
  - iOS: trocar de mês anuncia o novo título uma vez; a montagem não anuncia. No `DateRangePicker`, anuncia os meses visíveis em uma só mensagem.
- [ ] `hitSlop={4}` nos botões do `MonthHeader`.
- [ ] TSDoc: teclado do `MonthGrid` e anúncio do `MonthHeader`.

### Tarefa 3: DatePicker e TimePicker (defeitos 2 a 9)

**Arquivos:** `DatePicker/{index,DatePickerDialog,DatePickerPanel,MonthPicker}.tsx`, `DatePicker/styles.module.ts`, `TimePicker/TimeColumn.tsx`, `internal/OverlayBackdrop.tsx` e `internal/useOverlayInsets.ts` (novos); `__tests__/datePickerA11y.test.tsx` (novo), `__tests__/{datePickerDialog,timeDatePicker}.test.tsx`.

- [ ] Crie os dois arquivos de `internal` como cópias **idênticas byte a byte** das do #34, para o merge não conflitar: `git show feat/overlay-popovers:src/shared/components/ui/internal/<arquivo> > <destino>`. Não os edite.
- [ ] Testes que falham:
  - colunas com `nestedScrollEnabled`; a rolagem até a opção escolhida usa a posição medida por `onLayout` (siga o padrão de `PageNumbers`: sem animação, na montagem e quando a escolha muda) e `CELL_HEIGHT` some.
  - web: `aria-checked` em horas, minutos, período e meses; `useRovingOptions` nos dois. No `TimeColumn`, `selectOnArrow: true`; no `MonthPicker`, `false`, porque escolher fecha o diálogo.
  - o conteúdo do diálogo fica em um `ScrollView`; "Limpar" e "Concluir" ficam fora dele.
  - o espaço em volta do painel soma os recuos de `useOverlayInsets` ao espaçamento atual.
  - `Modal` com `statusBarTranslucent` e, na web, `aria-label` com o nome do campo. O painel só tem `role="dialog"` e `accessibilityLabel` no nativo, e fecha em `onAccessibilityEscape`.
  - o fundo é o `OverlayBackdrop`, sem botão "Fechar" para o leitor de tela; tocar nele continua fechando.
  - web: o nome do campo é `"Data, 10/12/2026"`, ou `"Data, Selecionar"` sem valor; tem `aria-expanded`, `aria-haspopup="dialog"` e `aria-describedby` apontando para o texto de erro ou ajuda. Nativo: nome e `accessibilityValue` como hoje, e `accessibilityHint` com `error ?? helperText`.
  - `datetime-local` sem valor e com `max` no passado: escolher a hora emite a data limitada, não hoje. `MonthPicker` sem valor abre no ano limitado por `min`/`max`.
- [ ] Painel com `flexShrink: 1`; `ScrollView` com `flexGrow: 0` e `flexShrink: 1`.
- [ ] Se `labels.close` ficar sem uso, remova-o das mensagens e dos tipos.

### Tarefa 4: Stepper e Wizard (defeitos 2, 13 a 16)

**Arquivos:** `Stepper/{index.tsx,styles.module.ts}`, `Wizard/{index.tsx,types.ts,useWizardControls.ts}`; `__tests__/wizardFlow.test.tsx` (novo), `__tests__/navSteps.test.tsx`.

- [ ] Testes que falham:
  - `Stepper` horizontal com janela de 390 fica em coluna; com 1024, em linha. Use `useViewportBreakpoint().below('sm')`. `orientation="vertical"` não muda.
  - etapa ativa com `aria-current="step"`, no item só de leitura e no botão; as outras sem.
  - etapa só de leitura com `accessible` quando há rótulo em texto.
  - `onComplete` assíncrono: dois toques em "Concluir" chamam uma vez; o botão fica desabilitado até resolver, e volta se a promessa rejeitar.
  - dois `next()` seguidos rodam `validate` uma vez.
  - `back()` e `goTo` para trás durante um `validate` pendente cancelam o avanço: quando ele resolve, a etapa não muda. Desmontar também cancela, sem chamar `onStepChange`.
- [ ] Em `useWizardControls`, um contador em ref identifica a execução atual: avançar com uma execução pendente é ignorado; voltar, pular para trás ou desmontar a invalida. Depois de cada `await`, confira se a execução ainda é a atual.
- [ ] `validating` passa a cobrir também `onComplete`: atualize o TSDoc em `types.ts`. Uma rejeição de `onComplete` continua chegando a quem chamou `next()`.
- [ ] Botão de avançar com `aria-busy` na web.
- [ ] `hitSlop` vertical de 8 na etapa clicável. TSDoc do `Stepper` com a regra dos 640.

### Tarefa 5: Carousel (defeitos 2 e 17 a 23)

**Arquivos:** `Carousel/{index,CarouselControls}.tsx`, `Carousel/CarouselSlide.tsx` e `Carousel/useCarouselKeyboard.ts` (novos), `Carousel/useCarouselScroll.ts`, `Carousel/styles.module.ts`; `__tests__/carouselA11y.test.tsx` (novo), `__tests__/carouselScroll.test.tsx`.

- [ ] Testes que falham:
  - web: a trilha **não** recebe `scrollEnabled={false}` e tem `overflowX: 'hidden'` no estilo. Assim o dedo rola a página na vertical e o usuário continua sem rolar a trilha. Nativo: sem `overflowX`.
  - web: seta com modificador, com `defaultPrevented` ou vinda de `input`, `textarea`, `select` ou elemento `isContentEditable` é ignorada.
  - índice acima do número de slides usa o último; a seta anterior parte dele.
  - o primeiro `scrollTo` e o de mudança de largura têm `animated: false`; o de mudança de índice, `true`.
  - ponto ativo com `aria-selected` `true`, outros `false`.
- [ ] `CarouselSlide`: na web, um efeito aplica o atributo `inert` ao nó quando o slide está escondido e o remove quando aparece (o `View` do react-native-web descarta a prop `inert`). Se o foco estiver dentro do slide que vai sumir, leve-o antes para a região do `Carousel`, com `preventScroll: true`. Verifique se o nó tem os métodos do DOM antes de usá-los.
- [ ] Pontos: alvo mínimo de 24 por 24, `hitSlop` vertical de 10, sem `gap` entre alvos e com `flexWrap: 'wrap'`. O desenho do ponto não muda.
- [ ] `hitSlop={4}` nas setas.

---

## Verificação

```bash
npx jest src/shared/components/ui/__tests__/{paginationA11y,paginationScroll,pagingControls,monthGridA11y,datePickers,datePickerA11y,datePickerDialog,timeDatePicker,wizardFlow,navSteps,carouselA11y,carouselScroll}.test.tsx src/features/showcase/__tests__/Showcase.test.tsx src/sdk/__tests__/publicApi.test.ts --maxWorkers=2
npx tsc --noEmit
npx eslint <arquivos alterados>
npm run check:component-size && npm run check:sdk-boundary && npm run check:platform && npm run check:parity
```

No fim, informe os resultados e o que não foi verificado. Não faça commit.

## Fora do escopo

- Pular direto para um ano no `DatePicker`: hoje uma data de nascimento exige centenas de toques. É recurso novo, fica para decisão dos mantenedores.
- Página atual na `Pagination` compacta com `totalItems`: o resumo mostra só o total, como no SDK web.
- Anunciar a troca de etapa do `Wizard` e de slide do `Carousel`.
