# Form Sliders Hardening (PR #31) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fazer `Slider`, `RangeSlider` e `StepperInput` emitirem valores exatos, anunciarem o valor certo no leitor de tela e não atrapalharem a rolagem nem os atalhos da página.

**Architecture:** As regras numéricas ficam em `internal/sliderMath.ts` e as da faixa em `RangeSlider/rangeMath.ts`, todas puras. Os componentes só repassam o que essas funções devolvem.

**Tech Stack:** Expo 58, React Native 0.88, react-native-web 0.21, react-native-gesture-handler 3.3, Jest 30, Testing Library 14, TypeScript 6.

**Spec:** PR #31 (issue #10), os componentes de mesmo nome do `tempest-react-sdk` e o comportamento de `<input type="range">`.

## Global Constraints

- Altere só os arquivos listados nas tasks. Nenhuma dependência nova e nenhum arquivo novo em `src/`.
- Sem commit, push, merge, stash ou troca de branch. Deixe tudo sem commit.
- Não altere este plano. Se algo não bater, pare e explique.
- Máquina modesta: um comando por vez, só os testes indicados, sempre com `--maxWorkers=2`. Não rode a suíte completa, build nativo nem emulador.
- Código, TSDoc e nomes de teste em inglês. Todo export novo tem TSDoc.
- `index.tsx` de componente com no máximo 150 linhas. `RangeSlider/index.tsx` está com 145.
- Os testes existentes continuam passando sem alteração.

## Defeitos confirmados

| # | Onde | Defeito | Causa |
| --- | --- | --- | --- |
| 1 | `sliderMath` | `min=0.5, step=1` emite `3` para `2.3` e `1` para o próprio mínimo | O arredondamento só olha as casas de `step`, não as de `min` |
| 2 | `sliderMath` | `max=1, step=0.4` emite `0.7999999999999999` | O recuo de um passo acontece depois do arredondamento |
| 3 | `sliderMath` | `step=1e-7` sempre emite `0` | `decimalsOf` não entende notação científica |
| 4 | `sliderMath` | `End` com `max=10, step=4` emite `10`; arrastar até o fim emite `8` | `End` devolve o limite sem encaixar no passo |
| 5 | `sliderMath` | Com `step=0`, setas e ações do leitor de tela não movem nada | O deslocamento é o próprio `step` |
| 6 | `sliderMath` | Com `max < min`, emite `max` | A faixa invertida não é tratada; o navegador usa `min` |
| 7 | `RangeSlider` | Com as pontas juntas e passo grande, arrastar para a direita não separa | O gesto começa no mesmo valor, escolhe `low` e fica preso nele |
| 8 | `RangeSlider` | No iOS, cada ponta é anunciada com uma porcentagem errada | Sem texto, o RN anuncia `now / (max - min)` |
| 9 | `Slider`, `RangeSlider` | Na web em celular, deslizar sobre o slider não rola a página | O `GestureDetector` usa `touch-action: none` por padrão |
| 10 | `adjustableProps` | Alt+← (voltar) e outros atalhos são bloqueados com o slider em foco | As teclas modificadoras são ignoradas |
| 11 | `StepperInput` | `value=0.1, step=0.2` emite `0.30000000000000004` | Soma de ponto flutuante sem arredondar |

## Decisões

| Tema | Decisão |
| --- | --- |
| `step <= 0` | Continua sem encaixe no arraste; setas e ações movem 1% da faixa. |
| `Home` | Continua indo exatamente para o limite inferior da ponta. |
| Pontas juntas | A ponta só é escolhida quando o gesto sai do valor em que elas estão. |
| Texto de cada ponta | `String(low)` e `String(high)`: `formatValue` formata o par, não uma ponta. |
| Tecla com Alt, Ctrl ou Meta | Ignorada pelo slider, sem `preventDefault`. |

## Fora de escopo

- Layout da direita para a esquerda.
- Tamanho dos botões do `StepperInput`, que segue o web.

## Review Focus

- `max` na grade não pode sair dela por erro de ponto flutuante (`0..1` com passo `0.1` chega a `1`). Coberto na Task 1.
- `End` na ponta baixa para na ponta alta, mesmo fora da grade. Coberto na Task 1.
- Novo gesto depois de um arraste escolhe a ponta de novo. Coberto na Task 2.
- `StepperInput` com valor mais preciso que o passo (`1.25 + 0.5`) mantém `1.75`. Coberto na Task 3.

---

### Task 1: Matemática do slider

**Files:**
- Modify: `src/shared/components/ui/internal/sliderMath.ts`, `src/shared/components/ui/internal/adjustableProps.ts`
- Test: `src/shared/components/ui/__tests__/sliderMath.test.ts`, `src/shared/components/ui/__tests__/sliders.test.tsx`

**Interfaces (produz), em `sliderMath.ts`:**
- `roundLike(value: number, ...references: number[]): number`: arredonda `value` para a maior quantidade de casas decimais entre as referências.
- `nudgeValue(value: number, direction: 1 | -1, scale: SliderScale, lower?: number, upper?: number): number`: move um passo (1% da faixa quando `step <= 0`), encaixa e limita.

- [ ] **Step 1: Testes que falham**

Em `sliderMath.test.ts`:

```ts
test('snapToStep keeps the decimals of min and never drifts at the end', () => {
  expect(snapToStep(2.3, { min: 0.5, max: 10, step: 1 })).toBe(2.5);
  expect(snapToStep(0.5, { min: 0.5, max: 10, step: 1 })).toBe(0.5);
  expect(snapToStep(1, { min: 0, max: 1, step: 0.4 })).toBe(0.8);
  expect(snapToStep(1, { min: 0, max: 1, step: 0.1 })).toBe(1);
  expect(snapToStep(3e-7, { min: 0, max: 1e-6, step: 1e-7 })).toBe(3e-7);
  expect(snapToStep(5, { min: 10, max: 0, step: 1 })).toBe(10);
});

test('End lands on the last step of the scale, or on the other thumb', () => {
  expect(valueForKey('End', 0, { min: 0, max: 10, step: 4 })).toBe(8);
  expect(valueForKey('End', 20, scale, 0, 43)).toBe(43);
});

test('a scale without steps still moves by 1% with keys and actions', () => {
  const free = { min: 0, max: 10, step: 0 };
  expect(valueForKey('ArrowRight', 5, free)).toBe(5.1);
  expect(nudgeValue(0.2, 1, free)).toBe(0.3);
  expect(nudgeValue(0, -1, free)).toBe(0);
});

test('roundLike follows the most precise reference', () => {
  expect(roundLike(0.1 + 0.2, 0.1, 0.2)).toBe(0.3);
  expect(roundLike(1.25 + 0.5, 1.25, 0.5)).toBe(1.75);
});
```

`End` com a ponta alta em `43`: encaixar dá `45`, e o limite superior traz de volta para `43`.

Em `sliders.test.tsx`, dentro do `describe('Slider')`:

```tsx
test.each(['altKey', 'ctrlKey', 'metaKey'])('leaves %s shortcuts to the browser', async (modifier) => {
  const onChange = jest.fn();
  const { getByRole } = await render(<Slider value={50} onChange={onChange} label="Zoom" />);
  const { event, preventDefault } = keyEvent('ArrowLeft');

  await fireEvent(getByRole('adjustable', { name: 'Zoom' }), 'keyDown', {
    ...event,
    nativeEvent: { ...event.nativeEvent, [modifier]: true },
  });

  expect(onChange).not.toHaveBeenCalled();
  expect(preventDefault).not.toHaveBeenCalled();
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest src/shared/components/ui/__tests__/sliderMath.test.ts src/shared/components/ui/__tests__/sliders.test.tsx --maxWorkers=2`
Expected: FAIL nos testes novos.

- [ ] **Step 3: Implementar**

`decimalsOf` separa mantissa e expoente de `String(n)`: casas da mantissa menos o expoente, nunca abaixo de 0 nem acima de 100 (limite do `toFixed`). `snapToStep` devolve `min` quando `max <= min`; conta os passos, compara o valor já arredondado com `max` e, se passar, usa um passo a menos antes de arredondar. `valueForKey` usa `nudgeValue` nas setas, encaixa `upper` em `End` e limita a `[lower, upper]`. Em `adjustableProps`, as ações usam `nudgeValue`, e `onKeyDown` sai no começo se houver `altKey`, `ctrlKey` ou `metaKey`.

- [ ] **Step 4: Confirmar que passa**

Run: o comando do Step 2. Expected: PASS em tudo.

### Task 2: RangeSlider e gestos

**Files:**
- Modify: `src/shared/components/ui/RangeSlider/rangeMath.ts`, `src/shared/components/ui/RangeSlider/index.tsx`, `src/shared/components/ui/Slider/index.tsx`, `src/shared/components/ui/internal/useTrackGesture.ts` (só TSDoc)
- Test: `src/shared/components/ui/__tests__/sliders.test.tsx`

**Interfaces (produz), em `rangeMath.ts`:** `grabThumb(target: number, value: RangeValue): RangeThumb | null`, que devolve `null` quando as duas pontas estão em `target` e, nos outros casos, o resultado de `nearestThumb`.

- [ ] **Step 1: Testes que falham**

No mock de `react-native-gesture-handler`, `GestureDetector` passa a guardar `touchAction` em `mockGestures.touchAction` antes de devolver `children` (acrescente `touchAction?: string` ao tipo).

```tsx
test.each([
  ['right', 0.9, [50, 100]],
  ['left', 0.1, [0, 50]],
] as const)('overlapping thumbs split when dragged to the %s', async (_side, ratio, expected) => {
  const onChange = jest.fn();
  const { getByRole } = await render(
    <RangeSlider value={[50, 50]} onChange={onChange} step={50} aria-label="Faixa" />
  );
  const field = getByRole('adjustable', { name: 'Faixa (mínimo)' }).parent?.parent;
  if (!field) {
    throw new Error('field not found');
  }
  await layout(field);

  mockGestures.pan?.onActivate?.({ x: xAt(0.52) });
  expect(onChange).not.toHaveBeenCalled();
  mockGestures.pan?.onUpdate?.({ x: xAt(ratio) });

  expect(onChange.mock.calls).toEqual([[expected]]);
});

test('a new gesture picks its thumb again', async () => {
  const onChange = jest.fn();
  const { getByRole } = await render(
    <RangeSlider value={[20, 80]} onChange={onChange} aria-label="Faixa" />
  );
  const field = getByRole('adjustable', { name: 'Faixa (mínimo)' }).parent?.parent;
  if (!field) {
    throw new Error('field not found');
  }
  await layout(field);

  mockGestures.pan?.onActivate?.({ x: xAt(0.1) });
  mockGestures.pan?.onActivate?.({ x: xAt(0.9) });

  expect(onChange.mock.calls).toEqual([[[10, 80]], [[20, 90]]]);
});

test('each thumb announces its own value instead of a percentage', async () => {
  const { getByRole } = await render(
    <RangeSlider value={[200, 800]} onChange={jest.fn()} max={1000} label="Preço" />
  );

  expect(getByRole('adjustable', { name: 'Preço (mínimo)' }).props['aria-valuetext']).toBe('200');
  expect(getByRole('adjustable', { name: 'Preço (máximo)' }).props['aria-valuetext']).toBe('800');
});

test('sliders keep the page scrollable on touch browsers', async () => {
  await render(<Slider value={1} onChange={jest.fn()} />);
  expect(mockGestures.touchAction).toBe('pan-y');

  mockGestures.touchAction = undefined;
  await render(<RangeSlider value={[1, 2]} onChange={jest.fn()} />);
  expect(mockGestures.touchAction).toBe('pan-y');
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest src/shared/components/ui/__tests__/sliders.test.tsx --maxWorkers=2`
Expected: FAIL, menos em `a new gesture picks its thumb again`, que protege o comportamento atual.

- [ ] **Step 3: Implementar**

No `RangeSlider`, `active` começa em `null`. `onGrab` volta `active` para `null` e segue pelo mesmo caminho de `onDrag`, que escolhe a ponta com `grabThumb` quando ainda não há uma e só então chama `commit`. Passe `valueText` em cada ponta e `touchAction="pan-y"` nos dois `GestureDetector`. Atualize o TSDoc de `nearestThumb`, `RangeSlider` e `useTrackGesture`.

- [ ] **Step 4: Confirmar que passa**

Run: o comando do Step 2. Expected: PASS em tudo.

### Task 3: StepperInput

**Files:**
- Modify: `src/shared/components/ui/StepperInput/index.tsx`
- Test: `src/shared/components/ui/__tests__/StepperInput.test.tsx`

- [ ] **Step 1: Teste que falha**

```tsx
test.each([
  [0.1, 0.2, 0.3],
  [1.25, 0.5, 1.75],
])('emits %d + %d without float drift', async (value, step, expected) => {
  const onChange = jest.fn();
  const { getByRole } = await render(<StepperInput value={value} step={step} onChange={onChange} />);

  await fireEvent.press(getByRole('button', { name: 'Aumentar' }));

  expect(onChange).toHaveBeenCalledWith(expected);
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest src/shared/components/ui/__tests__/StepperInput.test.tsx --maxWorkers=2`
Expected: FAIL no caso `0.1 + 0.2`.

- [ ] **Step 3: Implementar** com `roundLike(value + delta, value, step)` antes do limite, e registre a diferença em relação ao web no TSDoc.

- [ ] **Step 4: Confirmar que passa**

Run: o comando do Step 2. Expected: PASS em tudo.

### Task 4: Verificação

Um comando por vez:

- [ ] `npx jest src/shared/components/ui/__tests__/sliderMath.test.ts src/shared/components/ui/__tests__/sliders.test.tsx src/shared/components/ui/__tests__/StepperInput.test.tsx src/features/showcase/__tests__/Showcase.test.tsx src/sdk/__tests__/publicApi.test.ts --maxWorkers=2`: tudo passa
- [ ] `npm run typecheck`: sem erros
- [ ] `npx eslint src/shared/components/ui`: sem erros
- [ ] `npm run check:component-size` e `npm run check:sdk-boundary`: passam
- [ ] `git status --short`: só os arquivos listados e este plano

## Mensagem sugerida

`fix: emit exact slider values and keep range thumbs, scroll and shortcuts usable`

## Integração com a stack

Nenhuma branch seguinte altera estes arquivos. `MediaSeekBar`, que chega depois, deve ser conferido se usar `adjustableProps` ou `useTrackGesture`.
