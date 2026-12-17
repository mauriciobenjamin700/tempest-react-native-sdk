# Plano de correção do PR #33: Modal, Drawer, ConfirmDialog, ModalsManager, Toast e NotificationCenter

> **Para quem executa:** siga tarefa por tarefa, com o teste falhando antes da correção. Passos usam `- [ ]`.

**Objetivo:** corrigir foco, teclado, semântica e estado dos diálogos e avisos, sem mudar a API pública.

**Arquitetura:** as peças comuns ficam em `src/shared/components/ui/internal/`. `Modal` e `Drawer` usam a mesma janela (`OverlayWindow`) e passam a usar o mesmo fundo (`OverlayBackdrop`).

**Referência:** `tempest-react-sdk`; react-native-web 0.21.4 e React Native 0.88.2 em `node_modules`.

## Regras gerais

- Máquina modesta (i3-1215U, 16 GB): **não** rode a suíte completa, build nativo, emulador nem reinstale `node_modules`. Só os testes dos arquivos alterados, com `--maxWorkers=2`, um comando pesado por vez.
- Não faça commit, push, stash, merge nem troca de branch. Não instale dependências. Não altere `package.json`, `jest.config.js` nem este plano.
- `index.tsx` de componente tem no máximo 150 linhas, e `Modal/index.tsx` já está em 150. Se faltar espaço, extraia para um arquivo vizinho. Não apague TSDoc útil nem esprema código em linhas longas.
- TSDoc e nomes de teste em inglês, como no resto do repositório. Sem `any` e sem novas supressões de lint.
- Na web, o react-native-web descarta `accessibilityState` e `accessibilityHint`: use `aria-*`.
- Os testes rodam no ambiente do React Native, sem DOM. Para a web, troque `Platform.OS` para `'web'` e restaure no fim. O preset não aceita `@jest-environment jsdom`.

## Defeitos

| # | Defeito | Onde |
|---|---------|------|
| 1 | Na web, ao abrir `Modal` ou `Drawer`, o foco vai para o fundo invisível (`Pressable` com `tabIndex` 0), e `Enter` ali fecha o diálogo | `Modal`, `Drawer` |
| 2 | Na web há dois `role="dialog"` aninhados: o do `Modal` do react-native-web, sem nome, e o nosso | `OverlayWindow`, `Modal`, `Drawer` |
| 3 | No Android, o teclado cobre o conteúdo: com edge-to-edge obrigatório, `adjustResize` não encolhe a janela, e o ajuste só existe no iOS | `OverlayWindow` |
| 4 | Na web, avisos (`Toast`) aparecem atrás de um `Modal` aberto (`z-index: 9999`). No SDK web ficam por cima | `Toast` |
| 5 | `modals.confirm` em andamento perde a trava se um modal abaixo dele fecha: o botão volta a ficar ativo e a ação pode rodar duas vezes | `ModalsManager` |
| 6 | `onChange` do `useNotificationInbox` roda dentro do atualizador do `setState`: pode rodar duas vezes e alterar outro componente durante a renderização. Também avisa quando nada mudou | `useNotificationInbox` |
| 7 | Na web, `ConfirmDialog` carregando não informa que está ocupado | `ConfirmDialog` |
| 8 | No iOS, repetir um aviso com o mesmo `id` e o mesmo texto não é anunciado | `ToastItem` |
| 9 | `renderIcon` que devolve `null` deixa um espaço vazio na linha | `NotificationRow` |

---

### Tarefa 1: fundo e janela (defeitos 1, 2, 3)

**Arquivos:** `internal/OverlayBackdrop.tsx` (novo), `internal/OverlayWindow.tsx`, `Modal/index.tsx`, `Drawer/index.tsx`, `__tests__/Modal.test.tsx`, `__tests__/Drawer.test.tsx`.

**Interfaces:**
- `OverlayBackdrop({ onPress?: () => void; style?: StyleProp<ViewStyle>; testID?: string })`.
- `OverlayWindowProps` ganha `label?: string`.

- [ ] Testes que falham, em `Modal` e em `Drawer`:
  - web: o fundo não tem `tabIndex` nem `focusable`, tem `aria-hidden`, e `onClick` chama `onClose`. Com `closeOnBackdrop={false}`, `onClick` é `undefined`.
  - web: o host `Modal` recebe `aria-label` igual ao título, e o cartão (`testID`) não tem `role` nem `aria-modal`.
  - web, `Modal` sem título e com `aria-label="Aviso"`: o host `Modal` recebe `Aviso`.
  - Android (`Platform.OS = 'android'`): com o teclado aberto, o conteúdo ganha `paddingBottom`. No Android o evento é `keyboardDidShow`: estenda `expectAvoidsKeyboard(testID, event = 'keyboardWillShow')` em `__testUtils__/overlay.ts`.
- [ ] `OverlayBackdrop`: na web, uma `View` com `onClick`, porque `Pressable` sempre recebe `tabIndex` e até `-1` aceita o foco programático da armadilha de foco. No nativo, o `Pressable` de hoje (`accessible={false}`, `aria-hidden`).
- [ ] `OverlayWindow`: `behavior` é `'padding'` no iOS e no Android e `undefined` na web. Atualize o TSDoc, que hoje afirma que o Android já redimensiona. Na web, repassa `aria-label={label}` ao `Modal` nativo.
- [ ] `Modal` e `Drawer`: `role="dialog"`, `aria-modal` só fora da web; o nome vai por `label`.

### Tarefa 2: avisos (defeitos 4, 8)

**Arquivos:** `Toast/index.tsx`, `Toast/ToastStack.tsx` (novo), `Toast/ToastItem.tsx`, `Toast/styles.module.ts`, `__tests__/Toast.test.tsx`.

**Interface:** `ToastStack({ toasts, position, onDismiss })`, com a `View` `aria-live` e os `ToastItem`.

- [ ] Testes que falham:
  - web, com `../internal/picker/PickerPortal` simulado como em `__tests__/formPickerWeb.test.tsx`: a pilha fica dentro do portal, com `position: 'fixed'` e `zIndex` maior que 10000.
  - nativo: a pilha não usa `position: 'fixed'` e o aviso continua aparecendo.
  - iOS: mostrar duas vezes `{ id: 'x', title: 'Pronto' }` anuncia duas vezes.
- [ ] Reaproveite `PickerPortal` (`internal/picker/PickerPortal`), que já tem versão web e nativa. A região `aria-live` fica montada mesmo sem avisos, senão o primeiro não é anunciado.
- [ ] O provider fica na raiz, e o app web é renderizado no servidor (`web.output: "server"`): só renderize o portal depois da hidratação, com `useSyncExternalStore` (`true` no cliente, `false` no servidor). Não use `setState` em efeito.
- [ ] `ToastItem`: o efeito do anúncio também depende de `revision`.
- [ ] TSDoc: a limitação de ficar atrás de um `Modal` vale só para Android e iOS.

### Tarefa 3: ModalsManager e ConfirmDialog (defeitos 5, 7)

**Arquivos:** `ModalsManager/{index.tsx,StackedModals.tsx}`, `ConfirmDialog/index.tsx`, testes dos dois.

**Interfaces:** a entrada `confirm` de `StackEntry` ganha `loading: boolean`; `StackedConfirmModal` recebe `setLoading: (id: string, loading: boolean) => void`.

- [ ] Testes que falham:
  - abre um modal base e um `confirm` com promessa pendente, confirma, fecha o base por `api.close`: o botão continua `disabled` e `busy`, `onConfirm` foi chamado uma vez, e resolver a promessa fecha o diálogo.
  - `ConfirmDialog loading`: o botão de confirmar tem `aria-busy` `true`; sem `loading`, não é `true`.
- [ ] A trava passa a viver na pilha do provider. Atualize o TSDoc que cita a perda da trava: o estado local do conteúdo ainda reinicia, a trava não.

### Tarefa 4: notificações (defeitos 6, 9)

**Arquivos:** `src/shared/hooks/useNotificationInbox.ts`, `NotificationCenter/NotificationRow.tsx`, testes dos dois.

- [ ] Testes que falham:
  - dentro de `StrictMode`, um `add` chama `onChange` uma vez.
  - dois `add` no mesmo `act` chamam `onChange` duas vezes, a segunda com os dois itens.
  - `markRead` de id inexistente ou de item já lido, `remove` de id inexistente, `markAllRead` com tudo lido e `clear` com a lista vazia: `onChange` não é chamado e `items` mantém a mesma referência.
  - `renderIcon={() => null}`: a linha não tem o contêiner do ícone.
- [ ] Guarde a lista atual em um `ref`, calcule a próxima fora do `setState`, atualize `ref` e estado e só então chame `onChange`. Os transformadores devolvem a mesma referência quando nada muda.

### Tarefa 5: verificação

- [ ] `npx jest src/shared/components/ui/__tests__/Modal.test.tsx src/shared/components/ui/__tests__/ModalsManager.test.tsx src/shared/components/ui/__tests__/ConfirmDialog.test.tsx src/shared/components/ui/__tests__/Toast.test.tsx src/shared/components/ui/__tests__/Drawer.test.tsx src/shared/components/ui/__tests__/NotificationCenter.test.tsx src/shared/hooks/__tests__/useNotificationInbox.test.ts src/core/providers src/features/showcase/__tests__/OverlayDemos.test.tsx src/sdk/__tests__/publicApi.test.ts --maxWorkers=2`
- [ ] `npm run typecheck`, depois `npx eslint src/shared/components/ui src/shared/hooks`
- [ ] `npm run check:component-size`, `npm run check:sdk-boundary`, `npm run check:platform`
- [ ] Relate: quais testes falharam antes da correção, o que passou e o que ficou sem verificar.

## Fora do escopo

Avisos por cima de um `Modal` no Android e no iOS, trava de rolagem da página na web, animação de saída, foco inicial de `hideCancel` e i18n.
