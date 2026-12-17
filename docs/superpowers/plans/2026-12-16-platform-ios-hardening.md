# Platform iOS Hardening (PR #29) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fazer os componentes de `@/sdk/ios` cumprirem o que a própria documentação promete (valor vazio nunca vira hoje, tema do app respeitado, cores do símbolo preservadas) e fechar a brecha do `check:platform`.

**Architecture:** As correções ficam nos wrappers de `src/ios`. As regras de data são funções puras em `dateValue.ts`; o tema entra por um único `ThemedHost` interno, usado pelos quatro controles SwiftUI. A regra nova do contrato fica em `scripts/platform-lib.cjs`.

**Tech Stack:** Expo 58, React Native 0.88, `@expo/ui` SwiftUI, `expo-symbols`, `expo-glass-effect`, Jest 30, Testing Library 14, TypeScript 6.

**Spec:** PR #29 (issues #6 e #18), a seção "Platform Contract" do `README.md` e o código nativo instalado: `node_modules/@expo/ui/ios/{DatePickerView,HostView}.swift`, `node_modules/@expo/ui/ios/Picker/PickerView.swift`, `node_modules/expo-symbols/ios/SymbolView.swift`.

## Global Constraints

- Altere só os arquivos listados nas tasks. Nenhuma dependência nova.
- Sem commit, push, merge, stash ou troca de branch. Deixe tudo sem commit.
- Não altere este plano. Se algo não bater, pare e explique.
- Máquina modesta: um comando por vez, só os testes indicados, sempre com `--maxWorkers=2`. Não rode a suíte completa, build nativo nem emulador.
- Código, TSDoc e nomes de teste em inglês. Todo export novo tem TSDoc.
- `index.tsx` de componente com no máximo 150 linhas.
- Hooks sempre antes do `assertIOS`, que pode retornar cedo.
- Não altere em `platform-lib.cjs` o bloco TSDoc de `checkFile` nem a linha `const allowed = ...`: o PR #30 mexe neles.

## Defeitos confirmados na leitura do código

| # | Onde | Defeito | Causa |
| --- | --- | --- | --- |
| 1 | `DatePicker` | Com `value=""`, abrir a tela (ou limpar o campo) chama `onChange` com a data de hoje | `DatePickerView.swift` faz `date = props.selection ?? Date()`; sem `selection`, o `onChange(of: date)` emite |
| 2 | `DatePicker` | `min` maior que `max` derruba o app | O Swift monta `start...end`, que aborta quando `start > end` |
| 3 | `DatePicker` | `2026-02-31` vira 3 de março; `25:99` vira outro horário | `new Date(...)` rola os campos fora da faixa |
| 4 | `DatePicker`, `Select`, `Switch`, `ContextMenu` | App em tema escuro com iPhone em claro mostra controles claros (e vice-versa) | `Host` sem `colorScheme` segue o sistema |
| 5 | `SFSymbol` | `palette` e `multicolor` saem de uma cor só | O nativo aplica `withTintColor(..., .alwaysOriginal)` sempre que há tint, menos em `hierarchical` |
| 6 | `SFSymbol` | A doc de `fallback` promete cobrir símbolo inexistente no iOS em uso | O lado JS só usa `fallback` quando o nome é vazio |
| 7 | `Select` | Opção desabilitada pode ser escolhida | Só há o modifier `disabled`; o wrapper aceita qualquer tag que o nativo emitir |
| 8 | `GlassSurface` | A sombra do fallback nunca aparece | `overflow: 'hidden'` recorta `shadow*` no iOS |
| 9 | `Switch` | Sem `label`, não há como dar nome para o VoiceOver | Falta `accessibilityLabel`, que o `Switch` da raiz aceita |
| 10 | `check:platform` | `src/shared` pode importar `@/sdk/ios` e levar o iOS para a entrada raiz | Só o import direto em `src/sdk/index.ts` é checado |

## Decisões

| Tema | Decisão |
| --- | --- |
| Valor vazio no `DatePicker` | Passar sempre uma `selection`: um "hoje" fixado na montagem, normalizado pelo `mode` e limitado a `min`/`max`. O nativo não emite quando a data é igual à `selection`. |
| Limite conhecido | Com valor vazio, tocar na data já mostrada não emite, porque o SwiftUI não vê mudança. Documentar no TSDoc. |
| `min > max` | Ignorar os dois limites. No modo `time`, `22:00`–`06:00` é válido na web e não tem equivalente em SwiftUI. |
| Opção desabilitada | Ignorar a escolha e remontar o picker por `key`, para ele voltar ao valor atual. |
| Sombra do fallback | Remover. O recorte dos cantos importa mais e a borda já delimita a superfície. |
| Quem pode usar a entrada de plataforma | Só `src/features`, `src/app` e testes. |

## Fora de escopo

- `Select`/`DatePicker` controlados cujo pai recusa a mudança: o estado é do `@expo/ui`.
- Validação em iPhone ou simulador: não há macOS nesta máquina.

## Review Focus

- Campo limpo depois de preenchido: volta a mostrar hoje e não emite. Coberto na Task 1 pela `selection` estável.
- `min` no futuro com valor vazio: a data mostrada é `min`. Coberto na Task 1.
- `palette` com uma cor só: o nativo ignora a paleta, então o tint precisa continuar. Coberto na Task 3.
- `Select` com valores numéricos desabilitados: a comparação usa o valor, não o texto. Coberto na Task 2.

---

### Task 1: DatePicker

**Files:**
- Modify: `src/ios/DatePicker/dateValue.ts`, `src/ios/DatePicker/index.tsx`
- Test: `src/ios/__tests__/dateValue.test.ts`, `src/ios/__tests__/nativeControls.test.tsx`

**Interfaces (produz):**
- `resolveDateRange(min: string | undefined, max: string | undefined, mode: DatePickerMode): { start?: Date; end?: Date }`
- `resolveEmptySelection(now: Date, range: { start?: Date; end?: Date }, mode: DatePickerMode): Date`

- [ ] **Step 1: Testes que falham em `dateValue.test.ts`**

```ts
test.each([
  ['2026-02-31', 'date'],
  ['2026-13-01', 'date'],
  ['2026-05-09T24:30', 'datetime-local'],
  ['25:99', 'time'],
] as const)('rejects the impossible value %s', (value, mode) => {
  expect(parseDateValue(value, mode)).toBeUndefined();
});

test('keeps valid bounds and drops both when they are reversed', () => {
  expect(resolveDateRange('2026-01-01', '2026-01-01', 'date')).toEqual({
    start: new Date(2026, 0, 1),
    end: new Date(2026, 0, 1),
  });
  expect(resolveDateRange('2026-01-01', undefined, 'date')).toEqual({ start: new Date(2026, 0, 1) });
  expect(resolveDateRange('2026-02-01', '2026-01-01', 'date')).toEqual({});
  expect(resolveDateRange('22:00', '06:00', 'time')).toEqual({});
});

test('shows today for an empty value, kept inside the bounds', () => {
  const now = new Date(2026, 4, 9, 14, 30, 12);
  expect(resolveEmptySelection(now, {}, 'date')).toEqual(new Date(2026, 4, 9));
  expect(resolveEmptySelection(now, {}, 'datetime-local')).toEqual(new Date(2026, 4, 9, 14, 30));
  expect(resolveEmptySelection(now, { start: new Date(2027, 0, 1) }, 'date')).toEqual(new Date(2027, 0, 1));
  expect(resolveEmptySelection(now, { end: new Date(2025, 0, 1) }, 'date')).toEqual(new Date(2025, 0, 1));
});
```

- [ ] **Step 2: Testes que falham em `nativeControls.test.tsx`**

```tsx
test('DatePicker gives SwiftUI a stable selection while the value is empty', async () => {
  const onChange = jest.fn();
  const element = <DatePicker value="" onChange={onChange} min="2999-01-01" />;
  const { getByTestId, rerender } = await render(element);
  const first = getByTestId('swift-DatePicker').props.selection;

  await rerender(<DatePicker value="" onChange={onChange} min="2999-01-01" helperText="x" />);

  expect(first).toEqual(new Date(2999, 0, 1));
  expect(getByTestId('swift-DatePicker').props.selection).toEqual(first);
  expect(onChange).not.toHaveBeenCalled();
});

test('DatePicker never sends SwiftUI a reversed range', async () => {
  const { getByTestId } = await render(
    <DatePicker value="2026-05-09" min="2026-12-31" max="2026-01-01" onChange={jest.fn()} />
  );

  expect(getByTestId('swift-DatePicker').props.range).toEqual({});
});
```

- [ ] **Step 3: Confirmar a falha**

Run: `npx jest src/ios/__tests__/dateValue.test.ts src/ios/__tests__/nativeControls.test.tsx --maxWorkers=2`
Expected: FAIL nos testes novos.

- [ ] **Step 4: Implementar**

Em `dateValue.ts`, `parseDateValue` devolve `undefined` quando ano, mês ou dia do `Date` montado difere do texto, ou quando a hora está fora de `00:00:00`–`23:59:59`. A hora é checada pela faixa, não pelo `Date`: no início do horário de verão a meia-noite não existe (`2018-11-04` em São Paulo) e o dia continua válido. `resolveDateRange` omite a chave do limite ausente. `resolveEmptySelection` normaliza `now` com `parseDateValue(formatDateValue(now, mode), mode)` e depois aplica os limites.

Em `index.tsx`: `const [now] = useState(() => new Date());` antes do `assertIOS`; `selection={parseDateValue(value, mode) ?? resolveEmptySelection(now, range, mode)}`; `range={range}`. No TSDoc, explique o limite conhecido e que limites invertidos são ignorados.

- [ ] **Step 5: Confirmar que passa**

Run: o comando do Step 3. Expected: PASS em tudo.

### Task 2: Tema, Select e Switch

**Files:**
- Create: `src/ios/internal/ThemedHost.tsx`
- Modify: `src/ios/DatePicker/index.tsx`, `src/ios/Select/index.tsx`, `src/ios/Switch/index.tsx`, `src/ios/ContextMenu/index.tsx`
- Test: `src/ios/__tests__/nativeControls.test.tsx`

**Interfaces (produz):** `ThemedHost(props: ComponentProps<typeof Host>)`, que renderiza `Host` com `colorScheme={theme.mode}`, sendo `theme` de `useTheme()`. `SwitchProps` ganha `accessibilityLabel?: string`.

- [ ] **Step 1: Testes que falham**

Use `ThemeModeContext` (de `@/shared/hooks/useTheme`) e `themes` (de `@/styles`).

```tsx
test.each([
  ['DatePicker', <DatePicker key="d" value="" onChange={jest.fn()} />],
  ['Select', <Select key="s" options={[]} />],
  ['Switch', <Switch key="w" />],
  ['ContextMenu', <ContextMenu key="c" items={[]}><Text>x</Text></ContextMenu>],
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

  expect(getByTestId('swift-Host').props.colorScheme).toBe('dark');
});

test('Select ignores a disabled option and keeps the current value', async () => {
  const onChange = jest.fn();
  const { getByTestId } = await render(
    <Select
      defaultValue={1}
      options={[
        { value: 1, label: 'Um' },
        { value: 2, label: 'Dois', disabled: true },
      ]}
      onChange={onChange}
    />
  );

  await fireEvent(getByTestId('swift-Picker'), 'selectionChange', 2);

  expect(onChange).not.toHaveBeenCalled();
  expect(getByTestId('swift-Picker').props.selection).toBe(1);
});

test('Switch accepts an accessibility label when it has no visible one', async () => {
  const { getByTestId } = await render(<Switch accessibilityLabel="Modo avião" />);

  expect(getByTestId('swift-Toggle').props.modifiers).toContainEqual({
    $type: 'accessibilityLabel',
    value: 'Modo avião',
  });
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest src/ios/__tests__/nativeControls.test.tsx --maxWorkers=2`
Expected: FAIL nos testes novos.

- [ ] **Step 3: Implementar**

Crie `ThemedHost` e troque `Host` por ele nos quatro controles, mantendo `matchContents`. No `Select`, o handler descarta o valor se `options` tiver uma opção com esse `value` e `disabled`, e incrementa um contador usado como `key` do `SwiftPicker`. No `Switch`, acrescente o modifier `accessibilityLabel` só quando a prop existir.

- [ ] **Step 4: Confirmar que passa**

Run: `npx jest src/ios/__tests__/nativeControls.test.tsx src/ios/__tests__/platformGuard.test.tsx --maxWorkers=2`
Expected: PASS em tudo.

### Task 3: SFSymbol e GlassSurface

**Files:**
- Modify: `src/ios/SFSymbol/index.tsx`, `src/ios/GlassSurface/index.tsx`, `src/ios/GlassSurface/styles.module.ts`
- Test: `src/ios/__tests__/visual.test.tsx`

- [ ] **Step 1: Testes que falham**

```tsx
test.each([
  ['multicolor', undefined],
  ['palette', ['accent', 'danger']],
] as const)('does not flatten %s symbols with a tint', async (type, colors) => {
  const { getByTestId } = await render(
    <SFSymbol name="cloud.sun.fill" type={type} paletteColors={colors ? [...colors] : undefined} />
  );

  const symbol = getByTestId('symbol-view', { includeHiddenElements: true });
  expect(symbol.props.tintColor).toBeUndefined();
});

test('keeps the fallback surface clipped and without a shadow iOS would cut off', async () => {
  (isLiquidGlassAvailable as jest.Mock).mockReturnValue(false);

  const { getByTestId } = await render(<GlassSurface testID="surface" />);
  const style = StyleSheet.flatten(getByTestId('surface').props.style);

  expect(style.overflow).toBe('hidden');
  expect(style.shadowOpacity).toBeUndefined();
});
```

O teste existente de `palette` com uma cor (`tintColor` = `danger`) continua igual.

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest src/ios/__tests__/visual.test.tsx --maxWorkers=2`
Expected: FAIL nos três casos novos.

- [ ] **Step 3: Implementar**

`tintColor` é `undefined` quando `type` é `multicolor`, ou `palette` com duas cores ou mais; nos outros casos segue `theme.colors[color]`. No TSDoc, `color` diz quando é ignorada, `paletteColors` diz que precisa de ao menos duas, e `fallback` diz que só aparece quando `expo-symbols` não recebe um nome, e que um símbolo mais novo que o iOS em uso fica em branco. No `GlassSurface`, remova `...theme.shadows.sm` do fallback e a menção a "small shadow".

- [ ] **Step 4: Confirmar que passa**

Run: o comando do Step 2. Expected: PASS em tudo.

### Task 4: check:platform

**Files:**
- Modify: `scripts/platform-lib.cjs`, `README.md`
- Test: `scripts/__tests__/platform-lib.test.js`

- [ ] **Step 1: Teste que falha**, logo depois de `keeps the root entry free of the platform entries`

```js
it('keeps the platform entries out of everything the root entry can reach', () => {
  const source = "import { Switch } from '@/sdk/ios';";

  expect(checkFile('src/shared/components/ui/Card/index.tsx', source)).toHaveLength(1);
  expect(checkFile('src/android/Switch/index.tsx', source)).toHaveLength(1);
  expect(checkFile('src/sdk/index.ts', source)).toHaveLength(1);
  expect(checkFile('src/app/index.tsx', source)).toEqual([]);
  expect(checkFile('src/sdk/__tests__/iosApi.test.ts', source)).toEqual([]);
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest scripts/__tests__/platform-lib.test.js --maxWorkers=2`
Expected: FAIL só no teste novo.

- [ ] **Step 3: Implementar**

Acima de `SOURCE_EXTENSIONS`, crie `ENTRY_CONSUMERS = /^src\/(?:app|features)\/|(?:^|\/)__tests__\/|\.test\.[cm]?[jt]sx?$/`, com comentário dizendo que o resto de `src/` é alcançável pela entrada raiz. Em `checkFile`, depois do `if` de `ROOT_ENTRY`, acrescente outro: se `target === entry`, o arquivo não é `ROOT_ENTRY` e não casa com `ENTRY_CONSUMERS`, registre `` `${file} imports '${specifier}': only src/app, src/features and tests may import ${entry}.ts` ``. Na lista "Rules" do `README.md`, acrescente um item com a regra, logo depois do item da entrada raiz.

- [ ] **Step 4: Confirmar que passa**

Run: o comando do Step 2, depois `npm run check:platform`.
Expected: PASS e `Platform contract check passed.`

### Task 5: Verificação

Um comando por vez:

- [ ] `npx jest src/ios src/sdk/__tests__/iosApi.test.ts scripts/__tests__/platform-lib.test.js --maxWorkers=2`: tudo passa
- [ ] `npm run typecheck`: sem erros
- [ ] `npx eslint src/ios`: sem erros
- [ ] `npm run check:platform`, `npm run check:sdk-boundary` e `npm run check:component-size`: passam
- [ ] `git status --short`: só os arquivos listados e este plano

## Mensagem sugerida

`fix: keep the iOS controls faithful to their value, theme and colors`

## Integração com a stack

O PR #30 altera `platform-lib.cjs` em outras linhas. Ao integrar, rode `npm run check:platform` no topo: a regra nova vale também para `@/sdk/android`.
