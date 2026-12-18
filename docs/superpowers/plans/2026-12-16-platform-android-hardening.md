# Platform Android Hardening (PR #30) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Corrigir os componentes de `@/sdk/android` para que valores inválidos não alterem o formulário, o tema do app seja respeitado e o snackbar não fique sob a barra de navegação.

**Architecture:** A validação fica nas funções puras de `dateValue.ts`, e `usePickerSync` compara valores normalizados. O tema entra pela prop `colorScheme` do `Host`, direto em cada componente. O mapa do Material You ganha as cores derivadas que hoje ficam com o azul padrão.

**Tech Stack:** Expo 58, React Native 0.88, `@expo/ui` Jetpack Compose, `react-native-safe-area-context`, Jest 30, Testing Library 14, TypeScript 6.

**Spec:** PR #30 (issue #19) e o código nativo instalado: `node_modules/@expo/ui/android/src/main/java/expo/modules/ui/{DatePickerView,HostView,SnackbarView}.kt`.

## Global Constraints

- Altere só os arquivos listados nas tasks. Nenhuma dependência nova e nenhum arquivo novo em `src/`.
- Sem commit, push, merge, stash ou troca de branch. Deixe tudo sem commit.
- Não altere este plano. Se algo não bater, pare e explique.
- Máquina modesta: um comando por vez, só os testes indicados, sempre com `--maxWorkers=2`. Não rode a suíte completa, build nativo nem emulador.
- Código, TSDoc e nomes de teste em inglês. Textos para o usuário final em português.
- `index.tsx` de componente com no máximo 150 linhas. `MaterialDatePicker/index.tsx` está com 148: não acrescente mais de duas linhas.
- Todo módulo que importa valores de `@expo/ui/jetpack-compose` precisa de variante `.web`; por isso não crie um wrapper de `Host`.

## Defeitos confirmados

| # | Onde | Defeito | Causa |
| --- | --- | --- | --- |
| 1 | `MaterialDatePicker` | `value="2026-02-31"` ou `"25:99"` chama `onChange` ao montar; se o pai mantém o valor, entra em loop infinito de renderização (reproduzido) | `new Date` rola os campos, o picker nativo informa outra data ao montar e o `accept` a trata como escolha |
| 2 | `MaterialDatePicker` | `value="08:30:00"` aparece como campo vazio | `TIME_PATTERN` só aceita `HH:mm`; o `DatePicker` do iOS aceita segundos |
| 3 | `MaterialDatePicker`, `MaterialChipGroup`, `MaterialSnackbarProvider` | Com tema do app diferente do sistema, os controles usam o modo errado | `Host` sem `colorScheme` segue o sistema |
| 4 | `MaterialSnackbarProvider` | Com o provider envolvendo o app, o snackbar fica sob a barra de navegação | `bottom` fixo em 16; o Android desenha de borda a borda |
| 5 | `materialColorsToThemeOverrides` | `primaryOnSoft`, `focusRingColor`, `primaryHover` e outros seguem no azul Tempest | `createTheme` só sincroniza apelidos diretos, não cores derivadas |
| 6 | `MaterialFloatingActionButton` | `icon="+"` derruba a tela | Texto direto dentro de `View` |
| 7 | `useAndroidDoubleBackToExit` | Mensagem padrão em inglês | Os outros textos padrão são em português |

## Decisões

| Tema | Decisão |
| --- | --- |
| Valor impossível | Vira vazio: mostra o botão de placeholder e não chama `onChange`. |
| Horário com segundos | Aceitar `HH:mm:ss` na entrada; continuar emitindo `HH:mm`. |
| Espaço do snackbar | `Math.max(insets.bottom, theme.spacing.lg)`, como o `BottomSheet`. Sem `SafeAreaProvider`, usar 0. |
| Hover e pressionado no Material You | Usar a própria `primary`: o Material 3 não tem papel de cor para esses estados. |

## Fora de escopo

- Cores dos chips: continuam na paleta Material do aparelho.
- Validação em aparelho ou emulador Android.

## Review Focus

- `24:00` é rejeitado e `23:59` é aceito. Coberto na Task 1.
- Dia em que a meia-noite não existe (`2018-11-04` em São Paulo) continua válido: valide a hora pela faixa, nunca relendo o `Date`. Coberto na Task 1.
- `min` impossível com campo vazio não pode virar o valor escolhido. Coberto na Task 1.
- App sem `SafeAreaProvider` não pode quebrar. Coberto na Task 2 pelos testes atuais, que não têm provider.

---

### Task 1: MaterialDatePicker

**Files:**
- Modify: `src/android/components/MaterialDatePicker/dateValue.ts`, `src/android/components/MaterialDatePicker/usePickerSync.ts`, `src/android/components/MaterialDatePicker/index.tsx` (só TSDoc de `value`)
- Test: `src/android/__tests__/datePicker.test.tsx`

**Interfaces (produz):** em `dateValue.ts`, `normalizeFieldValue(value: string, mode: MaterialDatePickerMode): string`, que em modo `time` devolve `HH:mm` para um valor válido com segundos e, nos outros casos, devolve `value` sem mudança.

- [ ] **Step 1: Testes que falham** (importe `defaultPickValue` e `parseDateValue` de `../components/MaterialDatePicker/dateValue`)

```tsx
describe('MaterialDatePicker invalid values', () => {
  test.each([
    ['date', '2026-02-31', 'Selecionar data'],
    ['date', '2026-13-01', 'Selecionar data'],
    ['time', '24:00', 'Selecionar horário'],
    ['time', '25:99', 'Selecionar horário'],
  ] as const)('treats the impossible %s value %s as empty', async (mode, value, placeholder) => {
    const onChange = jest.fn();
    const { getByRole, queryByTestId } = await render(
      <MaterialDatePicker mode={mode} value={value} onChange={onChange} />
    );
    expect(queryByTestId('compose-date-picker')).toBeNull();
    expect(getByRole('button', { name: placeholder })).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });

  test('shows a time that carries seconds without emitting on mount', async () => {
    const onChange = jest.fn();
    const { getByTestId } = await render(
      <MaterialDatePicker mode="time" value="08:30:15" onChange={onChange} />
    );
    expect(new Date(picker(getByTestId).initialDate).getMinutes()).toBe(30);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('accepts the last minute of the day and days whose midnight is skipped', () => {
    expect(parseDateValue('23:59', 'time')?.getHours()).toBe(23);
    expect(parseDateValue('2018-11-04', 'date')?.getDate()).toBe(4);
  });

  test('an impossible bound never becomes the picked value', () => {
    const now = new Date(2026, 0, 10);
    expect(defaultPickValue('date', '2026-02-31', undefined, now)).toBe('2026-01-10');
  });
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest src/android/__tests__/datePicker.test.tsx --maxWorkers=2`
Expected: o processo do Jest termina por falta de memória. O valor impossível entra no loop infinito do defeito 1, então não repita este comando antes do Step 3.

- [ ] **Step 3: Implementar**

`TIME_PATTERN` aceita `(?::(\d{2}))?` no fim. `parseDateValue` devolve `null` quando ano, mês ou dia do `Date` difere do texto, ou quando a hora sai de `00:00:00`–`23:59:59`. `defaultPickValue` só limita por `min`/`max` que `parseDateValue` aceite. Em `usePickerSync`, `accept` compara `next` com `normalizeFieldValue(current.emitted, mode)`. Atualize o TSDoc de `parseDateValue`, `usePickerSync` e da prop `value` (aceita `HH:mm:ss`, emite `HH:mm`).

- [ ] **Step 4: Confirmar que passa**

Run: o comando do Step 2. Expected: PASS em tudo.

### Task 2: Tema e snackbar

**Files:**
- Modify: `src/android/components/MaterialDatePicker/index.tsx`, `src/android/components/MaterialChipGroup/index.tsx`, `src/android/components/MaterialSnackbar/index.tsx`, `src/android/components/MaterialSnackbar/styles.module.ts`, `src/android/__mocks__/jetpackCompose.tsx`
- Test: `src/android/__tests__/components.test.tsx`, `src/android/__tests__/snackbar.test.tsx`

- [ ] **Step 1: Mock**

`Host` no mock repassa as props recebidas para a `View`, mantendo `testID="compose-host"`.

- [ ] **Step 2: Testes que falham**

Em `components.test.tsx` (`ThemeModeContext` de `@/shared/hooks/useTheme`, `themes` de `@/styles`):

```tsx
test.each([
  ['MaterialChipGroup', <MaterialChipGroup key="c" options={[]} />],
  ['MaterialDatePicker', <MaterialDatePicker key="d" value="2026-03-04" onChange={jest.fn()} />],
  ['MaterialSnackbarProvider', <MaterialSnackbarProvider key="s"><Text>x</Text></MaterialSnackbarProvider>],
])('%s follows the app theme, not the system one', async (_name, element) => {
  const value = {
    mode: 'dark' as const,
    preference: 'dark' as const,
    theme: themes.dark,
    setMode: jest.fn(),
    setPreference: jest.fn(),
    toggleMode: jest.fn(),
    toggleTheme: jest.fn(),
  };
  const { getByTestId } = await render(
    <ThemeModeContext.Provider value={value}>{element}</ThemeModeContext.Provider>
  );
  expect(getByTestId('compose-host').props.colorScheme).toBe('dark');
});
```

Em `snackbar.test.tsx` (`SafeAreaInsetsContext` de `react-native-safe-area-context`):

```tsx
test.each([
  [48, 48],
  [0, 16],
])('with a bottom inset of %d the snackbar sits %d above the edge', async (inset, bottom) => {
  const { getByTestId } = await render(
    <SafeAreaInsetsContext.Provider value={{ top: 0, left: 0, right: 0, bottom: inset }}>
      <MaterialSnackbarProvider>
        <Text>App</Text>
      </MaterialSnackbarProvider>
    </SafeAreaInsetsContext.Provider>
  );
  expect(getByTestId('material-snackbar-layer')).toHaveStyle({ bottom });
});
```

- [ ] **Step 3: Confirmar a falha**

Run: `npx jest src/android/__tests__/components.test.tsx src/android/__tests__/snackbar.test.tsx --maxWorkers=2`
Expected: FAIL nos testes novos.

- [ ] **Step 4: Implementar**

Passe `colorScheme={theme.mode}` para o `Host` dos três componentes. No `SnackbarLayer`, leia `useContext(SafeAreaInsetsContext)?.bottom ?? 0`, aplique `bottom: Math.max(bottomInset, theme.spacing.lg)` na `View` que envolve o `Host` e dê a ela `testID="material-snackbar-layer"`. Remova o `bottom` fixo de `styles.host` e explique o espaço no TSDoc do provider.

- [ ] **Step 5: Confirmar que passa**

Run: o comando do Step 3. Expected: PASS em tudo.

### Task 3: Material You, FAB e botão voltar

**Files:**
- Modify: `src/android/hooks/materialYouTheme.ts`, `src/android/hooks/useAndroidBackHandler.ts`, `src/android/components/MaterialFloatingActionButton/index.tsx`, `src/android/__mocks__/jetpackCompose.tsx`
- Test: `src/android/__tests__/hooks.test.tsx`, `src/android/__tests__/components.test.tsx`

- [ ] **Step 1: Mock**

Acrescente à `palette`: `onPrimaryContainer: '#21005DFF'`, `surfaceContainerHighest: '#E6E0E9FF'`, `onError: '#FFFFFFFE'`, `onErrorContainer: '#410E0BFF'`. O `FE` no fim de `onError` é proposital, para o teste distingui-lo do branco de `onPrimary`.

- [ ] **Step 2: Testes que falham**

Em `hooks.test.tsx` (`createTheme` de `@/styles`):

```tsx
test('no primary or danger token keeps the Tempest color under Material You', () => {
  const { colors } = createTheme('light', materialColorsToThemeOverrides(palette as never));
  expect(colors).toMatchObject({
    primary: palette.primary,
    primaryHover: palette.primary,
    primaryActive: palette.primary,
    primarySoft: palette.primaryContainer,
    primarySoftHover: palette.primaryContainer,
    primaryOnSoft: palette.onPrimaryContainer,
    focusRingColor: palette.primary,
    selectedIndicator: palette.primary,
    surface3: palette.surfaceContainerHighest,
    borderStrong: palette.outline,
    dangerFg: palette.onErrorContainer,
    dangerBorder: palette.error,
    dangerSolid: palette.error,
    dangerOnSolid: palette.onError,
    dangerHover: palette.error,
  });
});

test('the default exit hint is in Portuguese', async () => {
  const toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => undefined);
  await renderHook(() => useAndroidDoubleBackToExit());
  backListeners[0]();
  expect(toast).toHaveBeenCalledWith('Toque em voltar de novo para sair', ToastAndroid.SHORT);
});
```

Em `components.test.tsx`, dentro do `describe` do FAB:

```tsx
test('a text icon is wrapped in Text with the foreground of the variant', async () => {
  const theme = createTheme('light');
  const { getByText } = await render(
    <MaterialFloatingActionButton icon="+" accessibilityLabel="Adicionar" />
  );
  expect(getByText('+', { includeHiddenElements: true })).toHaveStyle({ color: theme.colors.accentText });
});
```

- [ ] **Step 3: Confirmar a falha**

Run: `npx jest src/android/__tests__/hooks.test.tsx src/android/__tests__/components.test.tsx --maxWorkers=2`
Expected: FAIL nos testes novos.

- [ ] **Step 4: Implementar**

Complete `MATERIAL_ROLE_BY_TOKEN` com os papéis que o teste lista e ajuste o TSDoc. Troque a mensagem padrão e o TSDoc de `message`. No FAB, renderize o `icon` com `renderTextChildren`, usando os mesmos estilos do `label`, e diga no TSDoc que só ícones de texto recebem a cor.

- [ ] **Step 5: Confirmar que passa**

Run: o comando do Step 3. Expected: PASS em tudo.

### Task 4: Verificação

Um comando por vez:

- [ ] `npx jest src/android src/sdk/__tests__/androidApi.test.ts src/features/showcase/components/demos/AndroidPlatformDemo src/features/showcase/__tests__/AndroidPlatformDemo.test.tsx --maxWorkers=2`: tudo passa
- [ ] `npm run typecheck`: sem erros
- [ ] `npx eslint src/android`: sem erros
- [ ] `npm run check:platform`, `npm run check:sdk-boundary` e `npm run check:component-size`: passam
- [ ] `git status --short`: só os arquivos listados e este plano

## Mensagem sugerida

`fix: keep the Android controls faithful to their value, theme and insets`

## Integração com a stack

As correções do #29 ainda não estão nesta branch. O merge simulado não tem conflito; depois dele, rode `npm run check:platform`.
