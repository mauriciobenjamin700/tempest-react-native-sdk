# Ajustes de feedback e carregamento (PR #24) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Corrigir cinco defeitos dos componentes de feedback: `Alert` que o Android não anuncia, ícone ou ação de texto que quebra no nativo, legenda do `Spinner` que não é lida, porcentagem errada do `Progress` no leitor de tela e o hook de reduced motion, que perde atualizações na web.

**Architecture:** Cada correção fica no próprio componente, reaproveitando `renderTextChildren` e `textOf`. O hook passa a manter um único listener do sistema para o app todo e a avisar cada componente montado. Nenhum export público muda.

**Tech Stack:** React Native 0.88, react-native-web 0.21, Expo 58, Jest 30 (`jest-expo`), `@testing-library/react-native` 14.

**Spec:** [PR #24](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/pull/24) e [issue #11](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/issues/11). Referência de comportamento: `tempest-react-sdk`.

## Global Constraints

- Trabalhar no branch `feat/ui-display-feedback`, já ativo. Sem commit, push, merge, troca de branch ou alteração de PR.
- Em `src/shared/components/ui/`, alterar somente: `Alert/index.tsx`, `Banner/index.tsx`, `ErrorState/index.tsx`, `ErrorState/styles.module.ts`, `Spinner/index.tsx`, `Progress/index.tsx`, `__tests__/FeedbackDisplay.test.tsx`. Criar somente: `Progress/accessibleRange.ts`.
- Em `src/shared/hooks/`, alterar somente `usePrefersReducedMotion.ts` e criar somente `__tests__/usePrefersReducedMotion.test.ts`.
- Nenhuma dependência nova. `src/sdk`, `docs/parity.md`, `scripts/` e o showcase não mudam.
- `index.tsx` de componente tem no máximo 150 linhas (`ErrorState` já tem 128).
- JSDoc e nomes de teste em inglês; textos de interface em PT-BR.
- Os testes existentes continuam passando sem alteração.

## Decisões

| Situação | Comportamento |
| --- | --- |
| `Alert` no Android | `aria-live="assertive"`: `role="alert"` sozinho só descreve o papel, sem anunciar. No iOS não há região viva; corrigir o JSDoc, que hoje promete o anúncio em todo nativo |
| `icon` ou `action` de texto (`icon="⚠️"`) | Vai dentro de `Text`, como já acontece com título e descrição. Elemento passa intacto |
| Legenda do `Spinner` com variável (`Faltam {n} itens`) | Entra no nome acessível, como a legenda de texto puro. Legenda vazia ou com elemento: só o `label` |
| Faixa do `Progress` para o leitor de tela | `value` e `max` inteiros, com `max > 0`: valor bruto limitado a 0–`max`. Nos demais casos (fração, `NaN`, `max <= 0`): porcentagem inteira em 0–100, porque o iOS ignora fração e o Android trunca |
| Listener de reduced motion | Um só para o app, nunca removido. O `react-native-web` indexa listeners pelo texto da função, então desmontar um componente removia o listener de outro; sem `matchMedia`, ele devolve `undefined` e o `remove()` lançava erro |

## Fora de escopo

- Contraste do tom `info` suave (3,83:1) e `danger` suave (4,41:1), abaixo de 4,5:1: vem dos tokens `accent` e `danger` do tema, usados em todo o SDK. Pede decisão de design.
- `aria-labelledby` do `Progress` no iOS: limitação da plataforma, já documentada.

## Review Focus

- Progresso em fração (`value={0.5} max={1}`): lido como 50%. Teste na Task 2.
- `value` acima de `max` ou `NaN`: nunca sai da faixa 0–`max`. Teste na Task 2.
- Legenda vazia (`caption=""`): o nome não termina em vírgula solta. Teste na Task 1.
- Dois componentes animados na tela e um desmonta: o outro continua acompanhando a preferência. Teste na Task 2.

---

### Task 1: Anúncio do `Alert`, texto em slots e legenda do `Spinner`

**Files:**
- Modify: `src/shared/components/ui/{Alert,Banner,ErrorState,Spinner}/index.tsx`, `src/shared/components/ui/ErrorState/styles.module.ts`
- Test: `src/shared/components/ui/__tests__/FeedbackDisplay.test.tsx`

**Interfaces:**
- Consumes: `renderTextChildren(children, wrap)` e `textOf(children): string | undefined`, de `@/shared/utils`.

- [ ] **Step 1: Escrever os testes que falham.** Em `describe('Alert')`:

```tsx
test('is an assertive live region so Android announces it', async () => {
  const { getByTestId } = await render(<Alert testID="alert" title="Falha" />);
  expect(getByTestId('alert').props['aria-live']).toBe('assertive');
});

test('wraps a text icon in a toned Text', async () => {
  const { getByText } = await render(<Alert variant="danger" title="Falha" icon="⚠️" />);
  expect(flat(getByText('⚠️')).color).toBe(lightTheme.colors.danger);
});
```

Em `describe('Banner')`:

```tsx
test('wraps a text icon and a text action in Text', async () => {
  const { getByText } = await render(
    <Banner icon="⚠️" action="Ver">
      Aviso
    </Banner>
  );
  expect(getByText('⚠️')).toBeTruthy();
  expect(getByText('Ver')).toBeTruthy();
});
```

Em `describe('ErrorState')`:

```tsx
test('wraps a text icon in Text', async () => {
  const { getByText } = await render(<ErrorState icon="⚠️" />);
  expect(flat(getByText('⚠️')).color).toBe(lightTheme.colors.danger);
});
```

Em `describe('Spinner motion and captions')`:

```tsx
test('announces an interpolated caption and ignores an empty one', async () => {
  const n = 3;
  const { getByRole, rerender } = await render(<Spinner caption={<>Faltam {n} itens</>} />);
  expect(getByRole('status', { name: 'Carregando, Faltam 3 itens' })).toBeTruthy();

  await rerender(<Spinner caption="" />);
  expect(getByRole('status').props.accessibilityLabel).toBe('Carregando');
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest src/shared/components/ui/__tests__/FeedbackDisplay.test.tsx`
Expected: 5 FAIL, todos novos.

- [ ] **Step 3: Implementar.**
  - `Alert`: `aria-live="assertive"` ao lado de `role="alert"`, antes de `{...rest}`. `icon` por `renderTextChildren` com `[styles.description, tone.text]`. Reescrever o trecho do JSDoc sobre anúncio conforme a tabela de decisões.
  - `Banner`: `icon` e `action` por `renderTextChildren` com `[styles.description, tone.text]`.
  - `ErrorState`: `icon` por `renderTextChildren` com um estilo novo `iconText` (`fontSize` e `lineHeight` de `typography.heading`, cor `danger`). O triângulo padrão continua quando `icon` é nulo.
  - `Spinner`: nome = `label` mais `textOf(caption)` quando houver texto. Atualizar o JSDoc de `caption` e do componente.
  - JSDoc dos `icon`/`action`: dizer que texto é envolvido em `Text`.

- [ ] **Step 4: Confirmar que passa.** Mesmo comando do Step 2. Expected: PASS.

Mensagem sugerida: `fix: announce Alert on Android and support text icons and captions in feedback components`

---

### Task 2: Faixa acessível do `Progress` e listener único de reduced motion

**Files:**
- Create: `src/shared/components/ui/Progress/accessibleRange.ts`
- Modify: `src/shared/components/ui/Progress/index.tsx`, `src/shared/hooks/usePrefersReducedMotion.ts`
- Test: `src/shared/components/ui/__tests__/FeedbackDisplay.test.tsx`, `src/shared/hooks/__tests__/usePrefersReducedMotion.test.ts`

**Interfaces:**
- Produces: `accessibleRange(value: number, max: number, pct: number): { now: number; max: number }`
- `usePrefersReducedMotion(): boolean` não muda.

- [ ] **Step 1: Escrever os testes que falham.** Em `describe('Progress')`:

```tsx
test.each([
  [0.5, 1, 50, 100],
  [250, 100, 100, 100],
  [-5, 100, 0, 100],
  [Number.NaN, 100, 0, 100],
  [5, 0, 0, 100],
])('exposes a valid integer range for value %p of %p', async (value, max, now, rangeMax) => {
  const { getByRole } = await render(<Progress value={value} max={max} />);
  const bar = getByRole('progressbar');
  expect(bar.props['aria-valuenow']).toBe(now);
  expect(bar.props['aria-valuemax']).toBe(rangeMax);
});
```

Criar `usePrefersReducedMotion.test.ts`:

```ts
import { act, renderHook } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { usePrefersReducedMotion } from '../usePrefersReducedMotion';

describe('usePrefersReducedMotion', () => {
  test('shares one OS listener, so unmounting one consumer keeps the others updated', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    // react-native-web returns no subscription when `matchMedia` is missing.
    const addListener = jest
      .spyOn(AccessibilityInfo, 'addEventListener')
      .mockReturnValue(undefined as never);

    const first = await renderHook(() => usePrefersReducedMotion());
    const second = await renderHook(() => usePrefersReducedMotion());
    expect(addListener).toHaveBeenCalledTimes(1);

    await first.unmount();
    const notify = addListener.mock.calls[0][1] as unknown as (value: boolean) => void;
    await act(async () => notify(true));

    expect(second.result.current).toBe(true);
  });
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest src/shared/components/ui/__tests__/FeedbackDisplay.test.tsx src/shared/hooks/__tests__/usePrefersReducedMotion.test.ts`
Expected: 6 FAIL, todos novos.

- [ ] **Step 3: `accessibleRange`.** Regra da tabela de decisões; `pct` é a porcentagem já limitada que o `Progress` calcula. JSDoc com o motivo (iOS e Android). Usar em `aria-valuemax` e `aria-valuenow`; no modo indeterminado `aria-valuenow` continua `undefined`. Atualizar o JSDoc do `Progress`.

- [ ] **Step 4: `usePrefersReducedMotion`.** Em nível de módulo: o último valor, um `Set` com os `setState` montados e uma função que grava o valor e avisa todos. O listener do sistema é registrado uma vez, no primeiro mount, e nunca removido. Cada mount continua consultando `isReduceMotionEnabled()` e publicando o resultado; ao desmontar, só sai do `Set`. Explicar no JSDoc por que o listener é único.

- [ ] **Step 5: Verificar tudo**

Run: `npm test && npm run typecheck && npm run lint && npm run check:component-size && npm run check:sdk-boundary`
Expected: 283 testes passando (272 atuais + 11), zero erros e os mesmos 21 avisos de lint.

Mensagem sugerida: `fix: expose a valid Progress range and share one reduced motion listener`

---

## Integração com a stack (feita pelo revisor)

- `origin/feat/ui-form-choice` (#22) e `origin/feat/ui-display-layout` (#23) ainda não estão neste branch; `git merge-tree` indica merge sem conflito.
- O revisor testa num clone temporário o merge com o #23 e com o topo da stack (#45), que usa o hook de reduced motion em outros componentes.
- Continua valendo: merge commit, nunca squash.
