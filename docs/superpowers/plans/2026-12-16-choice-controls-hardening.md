# Ajustes dos controles de escolha (PR #22) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Corrigir três defeitos de `Checkbox`, `Radio` e `Switch`: opção desabilitada que volta a ficar ativa, Espaço capturado de campos internos e descrição que o leitor de tela não anuncia.

**Architecture:** As correções ficam no `Radio` e em `internal/`, que os três componentes já compartilham. Entra um helper puro para nome e dica de acessibilidade. Nenhum export público muda, então a matriz de paridade e os PRs seguintes não são afetados.

**Tech Stack:** React Native 0.88, react-native-web 0.21, Expo 58, Jest 30 (`jest-expo`), `@testing-library/react-native` 14.

**Spec:** [PR #22](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/pull/22) e [issue #10](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/issues/10). Os três defeitos foram reproduzidos com testes descartáveis em 2026-12-16.

## Global Constraints

- Trabalhar no branch `feat/ui-form-choice`. Sem commit, push, merge, troca de branch ou alteração de PR: o commit é feito por quem mantém o branch.
- Em `src/shared/components/ui/`, alterar somente: `Checkbox/index.tsx`, `Radio/index.tsx`, `Switch/index.tsx`, `internal/spaceKeyProps.ts`, `__tests__/choiceControls.test.tsx`, `__tests__/choiceKeyboard.test.tsx`. Criar somente: `internal/choiceA11yProps.ts` e `__tests__/choiceA11y.test.tsx`.
- Nenhuma dependência nova. `src/sdk`, `docs/parity.md` e `scripts/` não mudam.
- `index.tsx` de componente tem no máximo 150 linhas.
- JSDoc e nomes de teste em inglês; textos de interface em PT-BR.

## Decisões

| Situação | Comportamento |
| --- | --- |
| `<RadioGroup disabled={false}>` com `<Radio disabled>` | O `Radio` continua desabilitado. Grupo **ou** item desabilita, como no `ToggleGroup`. Diverge do web SDK, onde `disabled={false}` no grupo reativa o item; registrar no JSDoc |
| Espaço num elemento focável dentro de `label`/`description` (web) | O controle ignora: não alterna nem chama `preventDefault` |
| Descrição no Android/iOS | Lida como `accessibilityHint` quando o controle tem nome próprio |
| Nome e descrição na web | O nome vem do conteúdo (rótulo + descrição), como no `<label>` do web SDK |
| `accessibilityLabel` / `accessibilityHint` de quem usa | Sempre vencem |

## Fora de escopo

- `ref` em `Checkbox`, `Radio` e `Switch`, e setas entre os `Radio`: divergências já documentadas no PR.
- Área de toque do controle sem rótulo (20 px): muda o layout, pede decisão de design.

## Review Focus

- `disabled={isSubmitting}` no grupo com valor `false`: a opção desabilitada não reativa. Teste na Task 1.
- Campo "Outro" com `TextInput` dentro do rótulo: dá para digitar espaço. Teste na Task 1.
- Rótulo que não é string pura (`Aceito {n} termos`): ganha nome, e a descrição vira dica. Teste na Task 2.
- Rótulo que é elemento (sem texto legível): não repetir a descrição como dica, porque o nativo já lê o conteúdo. Teste na Task 2.

---

### Task 1: Opção desabilitada e Espaço em campos internos

**Files:**
- Modify: `src/shared/components/ui/Radio/index.tsx:43-44,76`
- Modify: `src/shared/components/ui/internal/spaceKeyProps.ts:8-46`
- Test: `src/shared/components/ui/__tests__/choiceControls.test.tsx`
- Test: `src/shared/components/ui/__tests__/choiceKeyboard.test.tsx`

**Interfaces:** assinaturas inalteradas.

- [ ] **Step 1: Escrever os testes que falham.** Em `describe('Radio & RadioGroup')`, de `choiceControls.test.tsx`:

```tsx
test('a disabled radio stays disabled inside an enabled group', async () => {
  const onChange = jest.fn();
  const { getByRole } = await render(
    <RadioGroup disabled={false} onChange={onChange}>
      <Radio value="a" label="A" disabled />
    </RadioGroup>
  );

  await fireEvent.press(getByRole('radio'));

  expect(onChange).not.toHaveBeenCalled();
  expect(getByRole('radio').props.accessibilityState.disabled).toBe(true);
});
```

Em `choiceKeyboard.test.tsx`, dentro do `describe` existente:

```tsx
test('Space typed in a field nested in the label is left alone', async () => {
  const onChange = jest.fn();
  const { getByRole } = await render(<Checkbox label="Outro" onChange={onChange} />);
  const { event, preventDefault } = keyEvent(' ');

  await fireEvent(getByRole('checkbox'), 'keyDown', {
    ...event,
    target: { id: 'nested-input' },
    currentTarget: { id: 'checkbox' },
  });

  expect(onChange).not.toHaveBeenCalled();
  expect(preventDefault).not.toHaveBeenCalled();
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest src/shared/components/ui/__tests__/choiceControls.test.tsx src/shared/components/ui/__tests__/choiceKeyboard.test.tsx`
Expected: 2 FAIL, os dois testes novos.

- [ ] **Step 3: Implementar.**
  - `Radio`: `isDisabled = Boolean(group?.disabled || disabled)`. Atualizar o JSDoc de `RadioProps.disabled` com a regra e a divergência.
  - `spaceKeyProps`: depois de chamar o `onKeyDown` de quem usa, retornar sem agir quando `event.target !== event.currentTarget`. Citar o caso no JSDoc.

- [ ] **Step 4: Confirmar que passa.** Mesmo comando do Step 2. Expected: PASS.

Mensagem sugerida: `fix: keep disabled radios disabled and leave Space to nested fields`

---

### Task 2: Anunciar a descrição no leitor de tela

Hoje, quando `label` é string, ela vira `accessibilityLabel` e substitui todo o conteúdo: a descrição aparece na tela, mas não é lida.

**Files:**
- Create: `src/shared/components/ui/internal/choiceA11yProps.ts`
- Modify: `src/shared/components/ui/{Checkbox,Radio,Switch}/index.tsx`
- Test: `src/shared/components/ui/__tests__/choiceA11y.test.tsx`

**Interfaces:**
- Consumes: `textOf(children: ReactNode): string | undefined` e o padrão de receber a plataforma por parâmetro; `textOf` já é exportado por `@/shared/utils`.
- Produces:

```ts
export type ChoiceA11yInput = {
  label?: ReactNode;
  description?: ReactNode;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

export function choiceA11yProps(
  input: ChoiceA11yInput,
  os: PlatformOSType
): Pick<AccessibilityProps, 'accessibilityLabel' | 'accessibilityHint'>;
```

- [ ] **Step 1: Escrever os testes que falham:**

```tsx
import { render } from '@testing-library/react-native';
import { View } from 'react-native';

import { Checkbox, Radio } from '../index';
import { choiceA11yProps } from '../internal/choiceA11yProps';

describe('Choice controls accessible name and hint', () => {
  test('Checkbox and Radio announce the description as a hint', async () => {
    const { getByRole } = await render(
      <>
        <Checkbox label="Aceito" description="Termos de uso" />
        <Radio value="b" label="Plano B" description="Mais popular" />
      </>
    );

    expect(getByRole('checkbox', { name: 'Aceito' }).props.accessibilityHint).toBe('Termos de uso');
    expect(getByRole('radio', { name: 'Plano B' }).props.accessibilityHint).toBe('Mais popular');
  });

  test('reads text-like labels and leaves element labels to the platform', () => {
    expect(
      choiceA11yProps({ label: ['Aceito ', 3, ' termos'], description: 'Ajuda' }, 'android')
    ).toEqual({ accessibilityLabel: 'Aceito 3 termos', accessibilityHint: 'Ajuda' });
    expect(choiceA11yProps({ label: <View />, description: 'Ajuda' }, 'ios')).toEqual({});
  });

  test('the consumer label and hint win', () => {
    expect(
      choiceA11yProps(
        { label: 'A', description: 'B', accessibilityLabel: 'Nome', accessibilityHint: 'Dica' },
        'ios'
      )
    ).toEqual({ accessibilityLabel: 'Nome', accessibilityHint: 'Dica' });
  });

  test('on web the name comes from the rendered label and description', () => {
    expect(choiceA11yProps({ label: 'A', description: 'B' }, 'web')).toEqual({});
    expect(
      choiceA11yProps({ label: 'A', accessibilityLabel: 'Nome' }, 'web')
    ).toEqual({ accessibilityLabel: 'Nome' });
  });
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest src/shared/components/ui/__tests__/choiceA11y.test.tsx`
Expected: FAIL, módulo `../internal/choiceA11yProps` não encontrado.

- [ ] **Step 3: Implementar o helper.** Na web, devolve só o que quem usa passou. Nas demais plataformas: nome = `accessibilityLabel ?? textOf(label)`; dica = `accessibilityHint`, ou `textOf(description)` quando há nome. JSDoc explicando o porquê de cada ramo.

- [ ] **Step 4: Usar nos três componentes**, com `Platform.OS`, no lugar do `accessibilityLabel` atual. Desestruturar `accessibilityHint`, para o `...rest` não o sobrescrever. O `Switch` não tem `description`.

- [ ] **Step 5: Verificar tudo**

Run: `npm test && npm run typecheck && npm run lint && npm run check:component-size && npm run check:sdk-boundary`
Expected: 222 testes passando (216 atuais + 6), zero erros e nenhum aviso novo de lint.

Run: `TEMPEST_REACT_SDK_DIR=<clone do tempest-react-sdk> npm run check:parity`
Expected: `Parity check passed.`

Mensagem sugerida: `fix: announce choice control descriptions to screen readers`

---

## Merge da stack (informativo)

- #20, #21 (já com os ajustes) e #22 juntos: sem conflito, 234 testes passando antes deste plano.
- Nenhum PR entre #23 e #45 altera os arquivos tocados aqui nem cria arquivos com os mesmos nomes.
- Continua valendo: merge commit, nunca squash, e trocar a base do PR seguinte para `main` após cada merge. O único conflito previsto é o `README.md` no #29.
