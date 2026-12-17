# Ajustes dos campos de texto (PR #21) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fazer `PasswordInput`, `PinInput` e `Textarea` respeitarem as props de quem usa, não deixarem o teclado alterar senha ou código, e anunciarem a dica certa ao leitor de tela.

**Architecture:** Só mudam props repassadas aos `TextInput` internos. Nenhum export, tipo público ou arquivo novo, então a matriz de paridade e os PRs seguintes da stack não são afetados.

**Tech Stack:** React Native 0.88, Expo 58, Jest 30 (`jest-expo`), `@testing-library/react-native` 14.

**Spec:** [PR #21](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/pull/21) e [issue #10](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/issues/10). Os defeitos abaixo vieram da leitura do código e ainda não foram reproduzidos: o passo "confirmar a falha" de cada task é a prova.

## Global Constraints

- Trabalhar no branch `feat/ui-form-text`. Sem merge, push ou alteração de PR sem autorização.
- Alterar somente: `Textarea/index.tsx`, `PasswordInput/{index.tsx,types.ts}`, `PinInput/{index.tsx,types.ts}` e `__tests__/TextInputs.test.tsx`, todos em `src/shared/components/ui/`.
- Nenhuma dependência nova. `docs/parity.md` e `scripts/parity-status.json` não mudam.
- `index.tsx` de componente tem no máximo 150 linhas (`npm run check:component-size`). Hoje: `PasswordInput` 136, `PinInput` 143.
- JSDoc e commits em inglês; textos de interface em PT-BR.
- Antes de mexer em prop do `TextInput`, seguir o `AGENTS.md`: conferir a documentação do Expo 58.

## Decisões

| Situação | Comportamento |
| --- | --- |
| `accessibilityHint` de quem usa | Vence `error` e `helperText`, como já ocorre no `Textarea` |
| `error=""` | Equivale a sem erro: a dica lida é o `helperText`, o mesmo texto já exibido na tela |
| `helperText` no `PinInput` | Dica só na primeira caixa, para não repetir em todas; `error` continua em todas |
| Teclado no `PasswordInput` | `autoCapitalize="none"`, `autoCorrect={false}`, `spellCheck={false}` por padrão; quem usa pode sobrescrever |
| Teclado no `PinInput` | `autoCorrect={false}` e `spellCheck={false}` fixos; `autoCapitalize="none"` já existe |

## Fora de escopo

- Lacunas do `Input` listadas no PR #21 (`ref`, `helperText`, `leftIcon`, `size`): PR próprio.
- `PinInput` fechar o espaço ao apagar uma caixa do meio: herdado do web SDK e documentado.
- Conflito do `README.md`: resolve-se no #29 (ver "Merge da stack").

## Review Focus

- `error=""` vindo de biblioteca de formulário: a dica não pode ficar vazia. Teste na Task 2.
- Senha revelada: o teclado continua sem correção e sem maiúscula automática. Teste na Task 1.
- `autoCapitalize` definido por quem usa: não pode ser sobrescrito pelo novo padrão. Teste na Task 1.
- `error` e `helperText` juntos no `PinInput`: todas as caixas leem o erro. Teste na Task 2.

---

### Task 1: Impedir que o teclado altere senha e código

**Files:**
- Modify: `src/shared/components/ui/PasswordInput/index.tsx:32-107`
- Modify: `src/shared/components/ui/PasswordInput/types.ts` (JSDoc de `PasswordInputProps`)
- Modify: `src/shared/components/ui/PinInput/index.tsx:103-131`
- Test: `src/shared/components/ui/__tests__/TextInputs.test.tsx`

**Interfaces:** assinaturas públicas inalteradas; nada é consumido pela Task 2.

- [ ] **Step 1: Escrever os testes.** Os dois primeiros em `describe('PasswordInput')`, o último em `describe('PinInput')`:

```tsx
test('keeps keyboard corrections off, also while revealed', async () => {
  const { getByLabelText, getByRole } = await render(
    <PasswordInput label="Senha" />
  );
  const off = { autoCapitalize: 'none', autoCorrect: false, spellCheck: false };

  expect(getByLabelText('Senha').props).toMatchObject(off);
  await fireEvent.press(getByRole('togglebutton', { name: 'Mostrar senha' }));
  expect(getByLabelText('Senha').props).toMatchObject(off);
});

test('lets the consumer override the keyboard defaults', async () => {
  const { getByLabelText } = await render(
    <PasswordInput label="Senha" autoCapitalize="words" />
  );

  expect(getByLabelText('Senha').props.autoCapitalize).toBe('words');
});

test('keeps keyboard corrections off in every cell', async () => {
  const { getAllByLabelText } = await render(
    <PinInput length={3} type="alphanumeric" />
  );

  for (const cell of getAllByLabelText(/^Dígito \d$/)) {
    expect(cell.props).toMatchObject({ autoCorrect: false, spellCheck: false });
  }
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest src/shared/components/ui/__tests__/TextInputs.test.tsx -t "keyboard"`
Expected: 2 FAIL (`keeps keyboard corrections off...`). O de override já passa: é proteção contra regressão.

- [ ] **Step 3: Implementar.** No `PasswordInput`, desestruturar as três props com os padrões da tabela e passá-las ao `TextInput`. No `PinInput`, passar os dois valores fixos em cada caixa. Citar os padrões no JSDoc de `PasswordInputProps`.

- [ ] **Step 4: Confirmar que passa**

Run: `npx jest src/shared/components/ui`
Expected: PASS, nenhuma falha.

- [ ] **Step 5: Commit**

```bash
git add src/shared/components/ui/PasswordInput src/shared/components/ui/PinInput src/shared/components/ui/__tests__/TextInputs.test.tsx
git commit -m "fix: keep the keyboard from altering passwords and PIN codes"
```

---

### Task 2: Respeitar props de quem usa e anunciar a dica certa

**Files:**
- Modify: `src/shared/components/ui/PasswordInput/index.tsx` (`accessibilityHint`, `placeholderTextColor`)
- Modify: `src/shared/components/ui/Textarea/index.tsx:98`
- Modify: `src/shared/components/ui/PinInput/index.tsx:117`
- Modify: `src/shared/components/ui/PinInput/types.ts` (JSDoc de `helperText`)
- Test: `src/shared/components/ui/__tests__/TextInputs.test.tsx`

**Interfaces:** assinaturas públicas inalteradas; não depende da Task 1.

- [ ] **Step 1: Escrever os testes que falham.** O primeiro em `describe('PasswordInput')`:

```tsx
test('keeps the consumer placeholder color and accessibility hint', async () => {
  const { getByLabelText } = await render(
    <PasswordInput
      label="Senha"
      placeholderTextColor="#123456"
      accessibilityHint="Dica própria"
      helperText="Ajuda"
    />
  );

  expect(getByLabelText('Senha').props).toMatchObject({
    placeholderTextColor: '#123456',
    accessibilityHint: 'Dica própria',
  });
});
```

Em `describe('Text input primitives')`, após `describe('ref forwarding')`:

```tsx
test.each([
  ['Textarea', Textarea],
  ['PasswordInput', PasswordInput],
] as const)('%s reads the helper text when error is empty', async (_, Field) => {
  const { getByLabelText } = await render(
    <Field label="Campo" helperText="Ajuda" error="" />
  );

  expect(getByLabelText('Campo').props.accessibilityHint).toBe('Ajuda');
});
```

Em `describe('PinInput')`:

```tsx
test.each([undefined, ''])(
  'reads the helper text on the first cell only (error: %p)',
  async (error) => {
    const { getByLabelText } = await render(
      <PinInput length={2} helperText="Ajuda" error={error} />
    );

    expect(getByLabelText('Dígito 1').props.accessibilityHint).toBe('Ajuda');
    expect(getByLabelText('Dígito 2').props.accessibilityHint).toBeUndefined();
  }
);

test('reads the error on every cell instead of the helper text', async () => {
  const { getByLabelText } = await render(
    <PinInput length={2} helperText="Ajuda" error="Inválido" />
  );

  expect(getByLabelText('Dígito 1').props.accessibilityHint).toBe('Inválido');
  expect(getByLabelText('Dígito 2').props.accessibilityHint).toBe('Inválido');
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest src/shared/components/ui/__tests__/TextInputs.test.tsx`
Expected: 5 FAIL. `reads the error on every cell...` já passa: é proteção contra regressão.

- [ ] **Step 3: Implementar as expressões:**

| Componente | `accessibilityHint` |
| --- | --- |
| `PasswordInput` | `accessibilityHint ?? (error \|\| helperText)` |
| `Textarea` | `error \|\| helperText` (o spread posterior já dá prioridade a quem usa) |
| `PinInput` | `error \|\| (index === 0 ? helperText : undefined)` |

No `PasswordInput`, desestruturar também `placeholderTextColor` e usar `theme.colors.textMuted` só quando ela não vier. Registrar no JSDoc de `helperText` do `PinInput` que a dica é lida na primeira caixa.

- [ ] **Step 4: Verificar tudo**

Run: `npm test && npm run typecheck && npm run lint && npm run check:component-size && npm run check:sdk-boundary`
Expected: 191 testes passando (182 atuais + 9), zero erros. O lint já tem warnings antigos; nenhum novo.

Run: `TEMPEST_REACT_SDK_DIR=<clone do tempest-react-sdk> npm run check:parity`
Expected: `Parity check passed.` e nenhum aviso `out of date`.

Run: `git diff --stat 1afc4ce -- docs/parity.md scripts src/sdk`
Expected: saída vazia.

- [ ] **Step 5: Commit**

```bash
git add src/shared/components/ui/PasswordInput src/shared/components/ui/Textarea src/shared/components/ui/PinInput src/shared/components/ui/__tests__/TextInputs.test.tsx
git commit -m "fix: honor consumer props and announce the right hint in text inputs"
```

---

## Merge da stack (para os mantenedores, não faz parte da execução)

Simulado em 2026-12-15 num clone temporário, do #2 e depois do #20 ao #45, sobre a `main`:

| Estratégia | Resultado |
| --- | --- |
| Merge commit | 1 conflito: `README.md` no #29 |
| Squash | Conflito em todos do #20 ao #45 |

- Usar sempre **merge commit**. Com squash, resolver os conflitos pela versão do PR desfaz o endurecimento do `check:parity` feito no #20.
- Ordem: #2 e depois #20, #21, … #45. O repositório não apaga a branch após o merge, então o GitHub não troca a base do PR seguinte. Após cada merge, rodar `gh pr edit <próximo> --base main` antes de mergear o próximo; sem isso, o código vai para a branch anterior, não para a `main`.
- No conflito do #29, manter as duas linhas: "Platform Contract Check" do #29 e "Parity Check" na versão do #20 (a que cita `TEMPEST_REACT_SDK_DIR` inválida e `docs/parity.md` desatualizado).
- O resultado de #20 + #21, sem os ajustes deste plano, passou em 191 testes, typecheck, lint, tamanho, boundary e paridade. Nos demais PRs só foram verificados conflitos e paridade: rodar a suíte em cada um antes do merge.
- Nenhum PR entre #22 e #45 altera os componentes ou os testes tocados aqui.
