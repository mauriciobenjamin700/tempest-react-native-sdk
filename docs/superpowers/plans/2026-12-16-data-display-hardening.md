# Ajustes de exibição de dados (PR #25) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Corrigir os defeitos dos componentes de exibição de dados: texto em slots que derruba a tela no nativo, estado que some para o leitor de tela na web, título longo que vaza do card, medição errada do `TruncateText` e nota fracionada ou tecla Espaço no `RatingStars`.

**Architecture:** Cada correção fica no próprio componente, reaproveitando `renderTextChildren` e `spaceKeyProps`. O `Accordion` é corrigido pelo `Collapsible`, que ele usa. Nenhum export público muda.

**Tech Stack:** React Native 0.88, react-native-web 0.21, Expo 58, Jest 30 (`jest-expo`), `@testing-library/react-native` 14.

**Spec:** [PR #25](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/pull/25) e [issue #11](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/issues/11). Referência de comportamento: `tempest-react-sdk`.

## Global Constraints

- Trabalhar no branch `feat/ui-display-data`, já ativo. Sem commit, push, merge, troca de branch ou alteração de PR.
- Em `src/shared/components/ui/`, alterar somente: `Collapsible/index.tsx`, `Collapsible/styles.module.ts`, `Accordion/index.tsx` (só JSDoc), `SectionHeader/index.tsx`, `SectionHeader/styles.module.ts`, `Stat/index.tsx`, `Stat/styles.module.ts`, `TruncateText/index.tsx`, `RatingStars/index.tsx`, `RelativeTime/index.tsx`, `__tests__/DataDisplay.test.tsx`. Criar somente: `__tests__/DataDisplayWeb.test.tsx`.
- Nenhuma dependência nova. `src/sdk`, `docs/parity.md`, `scripts/` e o showcase não mudam.
- `index.tsx` de componente tem no máximo 150 linhas (`TruncateText` já tem 121 e `RatingStars`, 117).
- JSDoc e nomes de teste em inglês; textos de interface em PT-BR.
- Os testes existentes continuam passando sem alteração, exceto a asserção de `accessibilityHint` do `RelativeTime` (Task 2).

## Decisões

| Situação | Comportamento |
| --- | --- |
| Texto em slot que hoje fica solto numa `View` (conteúdo e `icon` do `Collapsible`/`Accordion`, `actions` do `SectionHeader`, `icon` do `Stat`) | Vai dentro de `Text`, por `renderTextChildren`. Elemento passa intacto |
| Estado na web | O `react-native-web` 0.21 descarta `accessibilityState`. Usar `aria-expanded`, `aria-checked` e `aria-disabled`, que o React Native converte no estado nativo, como já fazem `Checkbox` e `Switch` |
| Grupo do `RatingStars` | Mantém `accessibilityState` e `accessibilityValue`, que os testes atuais fixam, e ganha `aria-disabled` |
| Título longo no `Collapsible` e `label` do `Stat` ao lado de ícone | `flexShrink: 1` no `Text`, para quebrar linha dentro do card |
| `TruncateText` com padding em `style` | Texto e cópia de medição ficam juntos numa `View` interna sem estilo. Hoje a cópia ignora o padding, mede mais larga que o texto e pode esconder o "Ver mais" de um texto cortado |
| Nota fracionada ou acima de `max` | A estrela marcada é a última preenchida: `Math.min(Math.floor(value), max)`. Hoje, com 4,5, nenhuma fica marcada |
| Espaço no `RatingStars` (web) | Seleciona a estrela, via `spaceKeyProps`; o `react-native-web` só trata Enter no papel `radio` |
| Dica do `RelativeTime` | Data por extenso no idioma e fuso do aparelho, no lugar do ISO em UTC, que o leitor de tela soletra |

## Fora de escopo

Comportamentos iguais no SDK web; corrigir só aqui quebraria a paridade:

- `Money` divide por 100 em qualquer moeda: iene (`JPY`), que não tem centavos, sai cem vezes menor.
- `RelativeTime` arredonda para cima no limite da unidade: 59 min 40 s vira "60 min atrás".

Também fora: "Ver mais" sempre visível na web, porque lá não existe `onTextLayout` (já documentado).

## Review Focus

- Conteúdo com variável (`<>Restam {n} itens</>`): um único `Text`. Teste na Task 1.
- `RatingStars` `readonly`: Espaço não chama `onChange`. Teste na Task 2.
- Nota 0: nenhuma estrela marcada. Teste na Task 2.
- Data inválida no `RelativeTime`: sem dica e sem erro. Teste na Task 2.

---

### Task 1: Texto em slots e títulos longos

**Files:**
- Modify: `src/shared/components/ui/{Collapsible,SectionHeader,Stat}/{index.tsx,styles.module.ts}`
- Test: `src/shared/components/ui/__tests__/DataDisplay.test.tsx`

**Interfaces:**
- Consumes: `renderTextChildren(children, wrap)`, de `@/shared/utils`.

- [ ] **Step 1: Escrever os testes que falham.** Importar `Collapsible` de `../index` e criar, antes de `describe('Data display primitives')`:

```tsx
const flat = (node: { props: Record<string, unknown> }) =>
  (StyleSheet.flatten(node.props.style as never) ?? {}) as Record<string, unknown>;
```

Em `describe('Accordion')`:

```tsx
test('wraps text panel content in a Text', async () => {
  const n = 3;
  const { getByText } = await render(
    <Accordion
      multiple
      defaultValue={['a', 'b']}
      items={[
        { id: 'a', title: 'A', children: 'Resposta' },
        { id: 'b', title: 'B', children: <>Restam {n} itens</> },
      ]}
    />
  );
  expect(getByText('Resposta').type).toBe('Text');
  expect(getByText('Restam 3 itens').type).toBe('Text');
});

test('Collapsible wraps a text icon and lets a long title shrink', async () => {
  const { getByText } = await render(<Collapsible title="Título" icon="+" />);
  expect(getByText('+').type).toBe('Text');
  expect(flat(getByText('Título')).flexShrink).toBe(1);
});
```

Em `describe('SectionHeader')`:

```tsx
test('wraps text actions in a Text', async () => {
  const { getByText } = await render(<SectionHeader title="T" actions="Ver tudo" />);
  expect(getByText('Ver tudo').type).toBe('Text');
});
```

Em `describe('Stat')`:

```tsx
test('wraps a text icon and lets the label shrink beside it', async () => {
  const { getByText } = await render(<Stat label="Receita" value="1" icon="💰" />);
  expect(getByText('💰').type).toBe('Text');
  expect(flat(getByText('Receita')).flexShrink).toBe(1);
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest src/shared/components/ui/__tests__/DataDisplay.test.tsx`
Expected: 4 FAIL, todos novos.

- [ ] **Step 3: Implementar.**
  - `Collapsible`: `children` por `renderTextChildren` com `<ThemedText type="small">`; `icon` com `<ThemedText type="smallBold" themeColor="textSecondary" style={styles.chevron}>`, mantendo o `›` quando `icon` é nulo. Estilo novo `title` (`flexShrink: 1`) no `ThemedText` do título.
  - `SectionHeader`: `actions` por `renderTextChildren` com um estilo novo `actionText` (`typography.small`, cor `text`).
  - `Stat`: `icon` por `Slot` com `styles.label`; `flexShrink: 1` em `label`.
  - JSDoc de `children`, `icon` e `actions`: dizer que texto é envolvido em `Text`.

- [ ] **Step 4: Confirmar que passa.** Mesmo comando do Step 2. Expected: PASS.

Mensagem sugerida: `fix: wrap text slots and shrink long titles in data display components`

---

### Task 2: Estado na web, `RatingStars`, `TruncateText` e dica do `RelativeTime`

**Files:**
- Modify: `src/shared/components/ui/{Collapsible,Accordion,TruncateText,RatingStars,RelativeTime}/index.tsx`
- Create: `src/shared/components/ui/__tests__/DataDisplayWeb.test.tsx`
- Test: `src/shared/components/ui/__tests__/DataDisplay.test.tsx`

**Interfaces:**
- Consumes: `spaceKeyProps(onActivate, disabled)`, de `../internal/spaceKeyProps`.

- [ ] **Step 1: Escrever os testes que falham.** Criar `DataDisplayWeb.test.tsx`:

```tsx
import type { ReactElement } from 'react';

import { Accordion } from '../Accordion';
import { RatingStars } from '../RatingStars';
import { TruncateText } from '../TruncateText';

// The real web renderer: react-native-web drops `accessibilityState`, and the
// native `Pressable` hides the difference, so only its markup proves the ARIA.
jest.mock('react-native', () => jest.requireActual('react-native-web'));
// Only the hooks these components use: the barrel also loads hooks backed by
// native Expo modules, which cannot start under react-native-web in Jest.
jest.mock('@/shared/hooks', () => ({
  ...jest.requireActual('@/shared/hooks/useStyles'),
  ...jest.requireActual('@/shared/hooks/useTheme'),
}));
jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));

const { renderToStaticMarkup } = jest.requireActual<{
  renderToStaticMarkup: (element: ReactElement) => string;
}>('react-dom/server');

/** Opening tags of `html` that carry `role`. */
function tagsWithRole(html: string, role: string): string[] {
  return html.match(new RegExp(`<[^>]*role="${role}"[^>]*>`, 'g')) ?? [];
}

describe('Data display ARIA state on web', () => {
  test('Accordion triggers expose expanded and disabled', () => {
    const html = renderToStaticMarkup(
      <Accordion
        defaultValue={['a']}
        items={[
          { id: 'a', title: 'A', children: null },
          { id: 'b', title: 'B', children: null, disabled: true },
        ]}
      />
    );
    const [first, second] = tagsWithRole(html, 'button');
    expect(first).toContain('aria-expanded="true"');
    expect(second).toContain('aria-expanded="false"');
    expect(second).toContain('aria-disabled="true"');
  });

  test('TruncateText toggle exposes expanded', () => {
    const html = renderToStaticMarkup(<TruncateText expandable>Texto</TruncateText>);
    expect(tagsWithRole(html, 'button')[0]).toContain('aria-expanded="false"');
  });

  test('RatingStars exposes the checked star and the disabled group', () => {
    const html = renderToStaticMarkup(<RatingStars value={2} max={3} disabled />);
    expect(tagsWithRole(html, 'radiogroup')[0]).toContain('aria-disabled="true"');
    expect(
      tagsWithRole(html, 'radio').map((tag) => tag.includes('aria-checked="true"'))
    ).toEqual([false, true, false]);
  });
});
```

Em `DataDisplay.test.tsx`, `describe('TruncateText')`:

```tsx
test('measures at the same width as the text when style has padding', async () => {
  const { getByTestId } = await render(
    <TruncateText testID="tt" expandable style={{ padding: 16 }}>
      Texto
    </TruncateText>
  );
  const measure = getByTestId('tt-measure', { includeHiddenElements: true });
  expect(measure.parent).toBe(getByTestId('tt-text').parent);
  expect(flat(measure.parent as never).padding).toBeUndefined();
});
```

Em `describe('RatingStars')`:

```tsx
test.each([
  [0, []],
  [4.5, ['4 estrelas']],
  [7, ['5 estrelas']],
])('value %p checks the last filled star', async (value, expected) => {
  const { getAllByRole } = await render(<RatingStars value={value} readonly />);
  const checked = getAllByRole('radio').filter((star) => star.props.accessibilityState.checked);
  expect(checked.map((star) => star.props.accessibilityLabel)).toEqual(expected);
});

test('Space selects a star on web, unless readonly', async () => {
  const originalOS = Platform.OS;
  Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
  try {
    const onChange = jest.fn();
    const event = { nativeEvent: { key: ' ', repeat: false }, preventDefault: jest.fn() };
    const { getByRole, rerender } = await render(<RatingStars value={1} onChange={onChange} />);
    await fireEvent(getByRole('radio', { name: '3 estrelas' }), 'keyDown', event);
    expect(onChange).toHaveBeenCalledWith(3);

    await rerender(<RatingStars value={1} onChange={onChange} readonly />);
    await fireEvent(getByRole('radio', { name: '2 estrelas' }), 'keyDown', event);
    expect(onChange).toHaveBeenCalledTimes(1);
  } finally {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  }
});
```

Em `describe('RelativeTime')`, no primeiro teste, trocar a asserção que espera `toISOString()` por:

```tsx
expect(getByTestId('t').props.accessibilityHint).toMatch(/17 de maio de 2026/);
```

e, depois do `rerender` com `date="invalid"`, acrescentar:

```tsx
expect(getByTestId('t').props.accessibilityHint).toBeUndefined();
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest src/shared/components/ui/__tests__/DataDisplay`
Expected: 8 FAIL: 3 na web, 1 do `TruncateText`, 3 do `RatingStars` (4,5, 7 e Espaço) e 1 do `RelativeTime`. O caso da nota 0 já passa.

- [ ] **Step 3: Implementar.**
  - `Collapsible`: `aria-expanded` e `aria-disabled` no lugar de `accessibilityState`.
  - `TruncateText`: `aria-expanded` no botão; `Text` e cópia de medição dentro de uma `View` sem estilo, com o botão fora dela.
  - `RatingStars`: `aria-checked` e `aria-disabled` nas estrelas; `aria-disabled` no grupo, sem remover o que já existe; estrela marcada conforme a tabela; um só handler para `onPress` e `spaceKeyProps(handler, !interactive)`.
  - `RelativeTime`: `accessibilityHint` com `toLocaleString`, em `pt-BR` ou `en-US`, e `day: 'numeric'`, `month: 'long'`, `year: 'numeric'`, `hour: '2-digit'`, `minute: '2-digit'`. Data inválida: `undefined`.
  - JSDoc dos cinco componentes: trocar as menções a `accessibilityState` e à dica em ISO pelo comportamento novo.

- [ ] **Step 4: Verificar tudo**

Run: `npm test && npm run typecheck && npm run lint && npm run check:component-size && npm run check:sdk-boundary && npm run check:parity`
Expected: 315 testes passando (303 atuais + 12), zero erros e nenhum aviso novo de lint.

Mensagem sugerida: `fix: expose data display state on web and correct rating and truncation edge cases`

---

## Integração com a stack (feita pelo revisor)

- As correções do #22, #23 e #24 ainda não estão neste branch; `git merge-tree` indica merge sem conflito com as três e com o `feat/platform-ios`.
- O revisor testa num clone temporário o merge com o #24 e com o topo da stack.
- Continua valendo: merge commit, nunca squash.
