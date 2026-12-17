# Plano de correção do PR #32: Select, MultiSelect, Combobox, ChipInput e SearchBar

> **Para quem executa:** siga tarefa por tarefa, com o teste falhando antes da correção. Passos usam `- [ ]`.

**Objetivo:** corrigir foco, teclado, posição da lista e semântica dos seletores, sem mudar a API pública.

**Arquitetura:** a lógica fica em `src/shared/components/ui/internal/picker/`. Os componentes só ligam as peças.

**Referência:** `tempest-react-sdk` (`MultiSelect`, `Combobox`, `ChipInput`), react-native-web 0.21.4 em `node_modules`.

## Regras gerais

- Máquina modesta (i3-1215U, 16 GB): **não** rode a suíte completa, build nativo, emulador nem reinstale `node_modules`. Só os testes dos arquivos alterados, com `--maxWorkers=2`, um comando pesado por vez.
- Não faça commit, push nem troca de branch. Não instale dependências.
- `index.tsx` de componente tem no máximo 150 linhas. Se faltar espaço, extraia para um arquivo vizinho; não apague TSDoc útil.
- TSDoc e nomes de teste em inglês, como no resto do repositório. Sem `any`.
- react-native-web descarta `accessibilityState` e `accessibilityHint`: na web use `aria-*`.
- Nos testes, o ambiente é o React Native com `Platform.OS` trocado para `'web'`: não há DOM. Todo acesso a `document`, `window` e nós precisa de guarda.

## Defeitos

| # | Defeito | Onde |
|---|---------|------|
| 1 | Na web, `Tab` e `Shift+Tab` são sempre bloqueados no `ChipInput`, mesmo vazio: o foco não sai do campo | `ChipInput/index.tsx` |
| 2 | O `Enter` que confirma uma composição (IME) escolhe opção ou cria chip | `PickerInput`, `ChipInput` |
| 3 | Sair e voltar ao campo em menos de 150 ms fecha a lista com o campo focado (`openList` retorna sem cancelar o fechamento) | `usePickerState.ts` |
| 4 | Com a lista fechada e o campo ainda focado (após escolher ou `Escape`), clicar no campo não reabre. Clicar no chevron ou na área vazia também não faz nada. No nativo, a área vazia do `MultiSelect` e do `ChipInput` não responde | componentes |
| 5 | A opção ativa pelo teclado sai da área visível da lista (280 px) e nada rola | `PickerOverlay` |
| 6 | `Home`/`End` são tomados do cursor de texto no `Combobox` e no `MultiSelect` | `PickerInput` |
| 7 | `Escape` fecha a lista e também o `Modal` em volta, que ouve `keyup` no `document` | web |
| 8 | A lista de um `Select` `chip` fica com a largura do chip e quebra os textos | `webDropdownPlacement.ts` |
| 9 | `Select` não controlado com `withAllOption(withEmptyOption(...))`: escolher a opção `''` volta a mostrar a primeira | `useSelectValue.ts` |
| 10 | No limite `maxItems`, `Enter` em opção não selecionada apaga a busca | `MultiSelect` |
| 11 | Na web, erro/ajuda não são ligados ao campo, `required` e desabilitado não são anunciados | vários |
| 12 | `SearchBar` com `editable={false}` ainda mostra o botão que limpa | `SearchBar` |
| 13 | `Select` aberto sem opções aponta `aria-activedescendant` para um item que não existe | `Select` |

---

### Tarefa 1: estado e teclado (defeitos 2, 3, 6, 7, 10)

**Arquivos:** `internal/picker/{usePickerState.ts,PickerInput.tsx,useTriggerKeys.ts,webKeys.ts (novo)}`, `MultiSelect/index.tsx`, testes em `__tests__/formCombobox.test.tsx` e `formPickerWeb.test.tsx`.

**Interfaces:**
- `webKeys.ts`: `isComposingKey(event: { nativeEvent: object }): boolean` (`isComposing === true` ou `keyCode === 229`) e `swallowEscapeKeyUp(): void`.
- `UsePickerStateOptions` ganha `isDisabled?: (option: O) => boolean` (padrão `Boolean(option.disabled)`), usado em `commit`.
- `PickerState` ganha `activateByHover: (index: number) => void`.

- [ ] Testes que falham (web):
  - `focus`, `blur`, `focus` e 200 ms depois: a lista do `Combobox` continua aberta.
  - `keyPress` com `{ key: 'Enter', isComposing: true }` no `Combobox` aberto: `onChange` não é chamado e o evento não sofre `preventDefault`.
  - `Home` e `End` no `Combobox` aberto: sem `preventDefault`, e `aria-activedescendant` não muda.
  - `MultiSelect maxItems={1}` com um valor: digitar `sao` e `Enter` mantém `value` do campo em `sao`.
  - `ArrowDown` seguido de `hoverIn` em outra opção antes de 200 ms não muda a opção ativa; depois de 200 ms muda.
- [ ] `openList`: com `disabled`, retorna; senão chama `cancelClose()` antes de conferir `open`.
- [ ] `PickerInput`: ignora teclas em composição antes de tudo (inclusive `onKey`); não repassa `Home`/`End` ao `handleKey`.
- [ ] `activateByHover`: ignora o hover até 200 ms (`PICKER_HOVER_GUARD`) depois de uma seta, `Home` ou `End`, porque a rolagem da tarefa 2 move opções sob o ponteiro parado. `OptionList.onActivate` passa a receber `picker.activateByHover` nos três componentes.
- [ ] `MultiSelect` passa `isDisabled: selection.isDisabled` ao `usePickerState`.
- [ ] `swallowEscapeKeyUp`: registra em `window` um ouvinte de `keyup` em captura que, no primeiro `Escape`, chama `stopPropagation()` e se remove. Sem `window.addEventListener`, não faz nada. Só um ouvinte por vez. `PickerInput` (`combobox`) e `useTriggerKeys` chamam essa função, e `event.stopPropagation?.()`, só quando o `Escape` fechou uma lista aberta. Teste no ambiente padrão (o preset `jest-expo` não aceita `jsdom`), com `window.addEventListener`/`removeEventListener` simulados e restaurados no fim: registra em captura; outra tecla não chama `stopPropagation` nem remove o ouvinte; o primeiro `Escape` chama `stopPropagation` e remove; duas chamadas seguidas deixam um só ouvinte.

### Tarefa 2: lista na web (defeitos 5, 8, 13)

**Arquivos:** `internal/picker/{PickerOverlay.tsx,webDropdownPlacement.ts,useRevealActiveOption.ts (novo)}`, `Select/index.tsx`, `internal/picker/__tests__/webDropdownPlacement.test.tsx`.

**Interfaces:**
- `placeWebDropdown(rect, viewportHeight, viewportWidth)` e `PICKER_DROPDOWN_MIN_WIDTH = 200`.
- `revealDelta(item: { top: number; bottom: number }, box: { top: number; bottom: number }): number`: `0` se visível, negativo se o item está acima, positivo se abaixo.
- `useRevealActiveOption(scrollRef, activeIndex, ready: boolean)`.

- [ ] Testes que falham:
  - campo `{ x: 300, width: 80 }` em tela de 390: largura `200`, `left` `182`.
  - campo `{ x: 0, width: 390 }` em tela de 390: largura `390`, `left` `0` (campo largo não muda).
  - `revealDelta` nos três casos.
  - `Select` web com `options={[]}` aberto: `aria-activedescendant` é `undefined`.
- [ ] Largura: `max(rect.width, min(200, viewportWidth - 16))`. `left` só é ajustado quando a lista é mais larga que o campo, preso entre `8` e `viewportWidth - 8 - largura`.
- [ ] `useRevealActiveOption`: em um efeito, pega o nó rolável do `ScrollView` (`getScrollableNode`), o item `[role="option"]` de índice `activeIndex` e soma `revealDelta` ao `scrollTop`. **Não use `scrollIntoView`**: rolaria a página. `ready` é falso até o portal ter posição medida. Sem DOM, não faz nada. `PickerOverlay` recebe `activeIndex` pelo `picker`. Se `PickerOverlay.tsx` ficar grande, extraia a parte web para `PickerWebList.tsx`.

### Tarefa 3: toque e clique no campo (defeito 4)

**Arquivos:** `internal/picker/useFieldPress.ts` (novo), `Combobox`, `MultiSelect`, `ChipInput`; testes em `formPickerWeb.test.tsx` e `formChipSearch.test.tsx`.

**Interface:** `useFieldPress(onPress: () => void, disabled: boolean): ViewProps`.

- [ ] Web: `onMouseDown`. Alvo dentro de `[role="button"]` ou `button`: só `preventDefault` (o campo mantém o foco e o botão continua funcionando). Alvo `INPUT`: chama `onPress` sem `preventDefault`. Qualquer outro: `preventDefault` e `onPress`.
- [ ] Nativo: `onStartShouldSetResponder: () => true` e `onResponderRelease: onPress`. Desabilitado: objeto vazio.
- [ ] `Combobox` (web) e `MultiSelect` (web): `onPress` foca o input e chama `picker.openList()`. `MultiSelect` nativo: só `picker.openList()`. `ChipInput`: foca o input.
- [ ] Testes que falham: `Combobox` web, escolher uma opção e disparar `mouseDown` no campo reabre a lista; `mouseDown` com alvo em botão não abre; `MultiSelect` nativo, `responderRelease` no campo abre a folha; `ChipInput` nativo, `responderRelease` foca o input.

### Tarefa 4: ChipInput, Select e SearchBar (defeitos 1, 2, 9, 12)

**Arquivos:** `ChipInput/index.tsx`, `ChipInput/useChipDraft.ts` (novo, com o rascunho e as teclas), `Select/useSelectValue.ts`, `SearchBar/index.tsx`.

- [ ] Testes que falham:
  - `ChipInput` web com rascunho vazio: `Tab` não sofre `preventDefault`. Com `Deno` digitado e `shiftKey: true`: também não (o `blur` grava o chip). O teste atual de `Tab` com texto continua valendo.
  - `Enter` em composição não cria chip.
  - `Select` não controlado com `withAllOption(withEmptyOption([{ value: 'a', label: 'Alfa' }]))`: escolher `— Não definido —` mostra esse texto.
  - Opções que chegam depois da montagem ainda mostram a primeira (teste que já existe).
  - `SearchBar value="x" editable={false}`: sem botão `Limpar busca`.
- [ ] `useSelectValue`: um estado `touched`, ligado em `choose`, desativa o retorno à primeira opção.

### Tarefa 5: semântica na web (defeito 11)

**Arquivos:** `internal/picker/{FieldFrame.tsx,comboboxAria.ts,PickerInput.tsx}` e os quatro componentes.

- [ ] `FieldFrame` recebe `messageID?: string` e o usa como `nativeID` do erro ou da ajuda.
- [ ] Os controles recebem, só na web, `aria-describedby` com esse id quando há erro ou ajuda. Fora da variante `field` do `Select`, não há mensagem, então não há atributo.
- [ ] `Select` na web: `aria-required` quando `required`. `PickerInput` e o input do `ChipInput`: `aria-disabled` quando desabilitado.
- [ ] Testes (web): o `aria-describedby` de cada campo é igual ao `nativeID` do texto de ajuda e, com erro, do texto de erro; sem mensagem é `undefined`.

### Tarefa 6: verificação

- [ ] `npx jest src/shared/components/ui/__tests__/form src/shared/components/ui/internal/picker src/features/showcase/__tests__/Showcase.test.tsx src/sdk/__tests__/publicApi.test.ts --maxWorkers=2`
- [ ] `npm run typecheck`, depois `npx eslint src/shared/components/ui`
- [ ] `npm run check:component-size`, `npm run check:sdk-boundary`, `npm run check:platform`
- [ ] Relate: quais testes falharam antes da correção, o que passou e o que ficou sem verificar.

## Fora do escopo

Busca por letra no `Select` (type-ahead), virtualização de listas longas, i18n e duplicatas em `value` do `ChipInput`.
