# Ajustes dos tokens de tema (PR #28) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fazer com que sobrescrever um token pelo nome do SDK web (`colors.primary`, `colors.bg`) mude de fato os componentes, e corrigir as sombras portadas, que não seguem a regra descrita no próprio JSDoc.

**Architecture:** A sincronização entre nomes passa a valer nos dois sentidos, em `mergeColors`. As sombras são só valores. Nenhum export público muda.

**Tech Stack:** TypeScript 6, Jest 30 (`jest-expo`).

**Spec:** [PR #28](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/pull/28) e [issue #8](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/issues/8). Referência: `tempest-react-sdk`, `src/theme/create-theme.ts` e `src/styles/colors.css`.

## Global Constraints

- Trabalhar no branch `feat/theme-tokens`, já ativo. Sem commit, push, merge, stash, troca de branch ou alteração de PR.
- Alterar somente: `src/styles/theme.ts`, `src/styles/tokens.ts`, `src/styles/__tests__/createThemeWebOptions.test.ts`.
- Nenhuma dependência nova. Os testes existentes continuam passando sem alteração.
- Máquina modesta: rodar só os comandos deste plano, um por vez, sem a suíte completa.
- JSDoc e nomes de teste em inglês.

## Decisões

| Situação | Comportamento |
| --- | --- |
| `colors: { primary }` sem `accent` | Hoje só muda o alias, e todos os componentes leem `accent`: nada muda na tela. Passa a atualizar o token nativo e os outros nomes dele |
| Nome nativo e nome web juntos | Cada um fica com o valor recebido, como hoje |
| `chartGrid` e `chartAxis` | Continuam só num sentido: seguem `border` e `textMuted`, mas sobrescrever a cor do gráfico não muda bordas nem textos |
| `primaryForeground` e `textOnPrimary` | São dois nomes de `accentText`. Se vierem os dois com valores diferentes, `accentText` segue `primaryForeground` |
| `infoTint` e `infoBg` | Também são o mesmo token e passam a andar juntos |
| Sombras `xs`, `lg` e `xl` | O JSDoc diz que o blur do CSS é reduzido à metade: 2, 32 e 48 px viram 1, 16 e 24. Hoje estão 2, 24 e 36. `sm` e `md` são nativas e não mudam |

---

### Task 1: Nomes web nas sobrescritas e sombras

**Files:**
- Modify: `src/styles/theme.ts`, `src/styles/tokens.ts`
- Test: `src/styles/__tests__/createThemeWebOptions.test.ts`

**Interfaces:**
- Consumes: `TEMPEST_COLOR_ALIASES`, pares `[alias, native]`, de `./tempestColors`.

- [ ] **Step 1: Escrever os testes que falham.** No fim de `describe('createTheme with the web SDK options shape')`:

```ts
test('a web token name in colors updates the native token and its other names', () => {
  const { colors } = createTheme('light', {
    colors: { primary: '#112233', bg: '#eeeeee', textOnPrimary: '#fafafa', infoTint: '#ddeeff' },
  });
  expect(colors.accent).toBe('#112233');
  expect(colors.background).toBe('#eeeeee');
  expect(colors.accentText).toBe('#fafafa');
  expect(colors.primaryForeground).toBe('#fafafa');
  expect(colors.infoBg).toBe('#ddeeff');
});

test('a web token name in colors wins over the generated brand', () => {
  const { colors } = createTheme('dark', { primary: '#7c3aed', colors: { primary: '#112233' } });
  expect(colors.accent).toBe('#112233');
  expect(colors.primary).toBe('#112233');
});

test('chart colors follow the native tokens but never change them', () => {
  const chart = createTheme('light', { colors: { chartGrid: '#111111', chartAxis: '#222222' } });
  expect(chart.colors.border).toBe(lightTheme.colors.border);
  expect(chart.colors.textMuted).toBe(lightTheme.colors.textMuted);

  const muted = createTheme('light', { colors: { textSubtle: '#333333' } });
  expect(muted.colors.textMuted).toBe('#333333');
  expect(muted.colors.chartAxis).toBe('#333333');
});
```

No fim de `describe('ported scales')`:

```ts
test('halve the web blur in the ported shadow steps', () => {
  expect(Shadows.xs.shadowRadius).toBe(1);
  expect(Shadows.lg.shadowRadius).toBe(16);
  expect(Shadows.xl.shadowRadius).toBe(24);
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest src/styles --maxWorkers=2`
Expected: 4 FAIL, todos novos.

- [ ] **Step 3: Implementar.**
  - `mergeColors`, em `theme.ts`: antes da sincronização atual, para cada par cujo alias foi sobrescrito e cujo token nativo não foi, copiar o valor do alias para o nativo, exceto `chartGrid` e `chartAxis`. Com dois aliases do mesmo token, vale o primeiro da lista. Depois, sincronizar cada alias não sobrescrito quando o token nativo mudou por qualquer dos dois caminhos. Tratar `infoBg`/`infoTint` como mais um par, sem alterar `TEMPEST_COLOR_ALIASES`, que `deriveTempestColors` também usa.
  - JSDoc de `ThemeOverrides`: explicar os dois sentidos e a exceção dos tokens de gráfico.
  - `tokens.ts`: `shadowRadius` de `xs`, `lg` e `xl` em 1, 16 e 24.

- [ ] **Step 4: Confirmar que passa.** Mesmo comando do Step 2. Expected: PASS.

- [ ] **Step 5: Verificar**

Run: `npx tsc --noEmit`
Expected: sem erros.

Run: `npx eslint src/styles`
Expected: sem erros.

Mensagem sugerida: `fix: make web color names in theme overrides reach the components`
