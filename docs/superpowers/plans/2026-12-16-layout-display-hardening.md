# Ajustes de exibição e layout (PR #23) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Corrigir cinco defeitos de `Image`, `Avatar`, `AspectRatio` e `Tag`: imagem sem texto alternativo na web, `src` vazio sem fallback, foto quebrada que deixa o avatar em branco, filho invisível no `AspectRatio` e texto longo que empurra o botão de remover para fora da tela.

**Architecture:** Cada correção fica no próprio componente. `Image` e `Avatar` passam a compartilhar um hook interno que guarda a falha de carregamento da origem atual. Nenhum export público muda.

**Tech Stack:** React Native 0.88, react-native-web 0.21, Expo 58 (`expo-image` 58.0.19), Jest 30 (`jest-expo`), `@testing-library/react-native` 14.

**Spec:** [PR #23](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/pull/23) e [issue #11](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/issues/11). Referência de comportamento: `tempest-react-sdk` 0.101.0.

## Global Constraints

- Trabalhar no branch `feat/ui-display-layout`, já ativo. Sem commit, push, merge, troca de branch ou alteração de PR: o commit é feito por quem mantém o branch.
- Em `src/shared/components/ui/`, alterar somente: `Image/index.tsx`, `Avatar/index.tsx`, `AspectRatio/index.tsx`, `AspectRatio/styles.module.ts`, `Tag/index.tsx`, `Tag/styles.module.ts`, `__tests__/LayoutDisplay.test.tsx`. Criar somente: `internal/useSourceFailure.ts` e `__tests__/imageWeb.test.tsx`.
- Nenhuma dependência nova. `src/sdk`, `docs/parity.md`, `scripts/` e o showcase não mudam.
- `index.tsx` de componente tem no máximo 150 linhas.
- JSDoc e nomes de teste em inglês; textos de interface em PT-BR.
- Os testes existentes continuam passando sem alteração.

## Decisões

| Situação | Comportamento |
| --- | --- |
| `alt` na web | Vai como `accessibilityLabel`: o `expo-image` web só repassa essa prop ao `<img>` final (`alt` só chega ao placeholder). O wrapper não recebe `role` na web, senão vira um `role="img"` sem nome |
| `alt=""` (decorativa) | Fora do leitor de tela: no nativo, `accessible={false}` e sem role; na web, `<img alt="">` |
| `src` vazio ou só espaços | Conta como falha: usa o `fallback` direto, porque o `expo-image` não emite `onError` de forma confiável nesse caso |
| Foto do `Avatar` com erro | Mostra as iniciais, como no web SDK; `uri` nova ganha nova tentativa |
| `Avatar` com `name` em branco | Nome acessível `'Avatar'` |
| Filhos do `AspectRatio` | Cada elemento filho direto recebe `width` e `height` de `100%`, como o `.aspect > *` do web SDK. O `style` do filho vence. Texto solto e conteúdo de `Fragment` não são esticados |
| Texto longo na `Tag` | A tag não passa da largura do pai, o texto quebra linha e o `×` continua visível |

## Fora de escopo

- Área de toque do `×` da `Tag` (16 px + `hitSlop` 8) e nome genérico "Remover": seguem o web SDK; mudar pede decisão de design.
- Tamanhos `xs`/`xl`, `status` e `onClick` do `Avatar`: já ausentes antes deste PR.

## Review Focus

- `AspectRatio` com filho cujo `style` é função (`Pressable`): a função continua valendo, somada ao preenchimento. Teste na Task 2.
- Filho com tamanho próprio (selo sobre a imagem): o tamanho dele vence. Teste na Task 2.
- `uri` do avatar trocada depois de um erro: tenta a foto nova em vez de ficar nas iniciais. Teste na Task 1.
- `src` nulo vindo da API apesar do tipo `string`: não lança e usa o fallback. Teste na Task 1.

---

### Task 1: Texto alternativo e falha de carregamento em `Image` e `Avatar`

**Files:**
- Create: `src/shared/components/ui/internal/useSourceFailure.ts`
- Modify: `src/shared/components/ui/Image/index.tsx`
- Modify: `src/shared/components/ui/Avatar/index.tsx`
- Test: `src/shared/components/ui/__tests__/imageWeb.test.tsx`
- Test: `src/shared/components/ui/__tests__/LayoutDisplay.test.tsx`

**Interfaces:**
- Produces: `useSourceFailure(source: string | undefined): [failed: boolean, markFailed: () => void]`

- [ ] **Step 1: Escrever os testes que falham.** Criar `imageWeb.test.tsx`:

```tsx
import { render } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { Image } from '../Image';

jest.mock('expo-image', () => ({ Image: jest.requireActual('react-native').View }));

describe('Image on web', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  test('sends alt through accessibilityLabel and leaves the wrapper without a role', async () => {
    const { getByTestId } = await render(
      <Image testID="img" src="https://example.com/a.png" alt="Foto" />
    );

    expect(getByTestId('img').props.accessibilityLabel).toBe('Foto');
    expect(getByTestId('img').props.accessibilityRole).toBeUndefined();
  });
});
```

Em `LayoutDisplay.test.tsx`, acrescentar `Avatar` ao import de `../index`. Dentro de `describe('Image')`:

```tsx
test.each(['', '  ', null])('uses the fallback right away when src is blank (%p)', async (src) => {
  const { getByTestId } = await render(
    <Image testID="img" src={src as string} fallback="https://example.com/f.png" alt="Foto" />
  );

  expect(uriOf(getByTestId('img'))).toBe('https://example.com/f.png');
});

test('an empty alt hides the decorative image from screen readers', async () => {
  const { getByTestId } = await render(
    <Image testID="img" src="https://example.com/a.png" alt="" />
  );

  expect(getByTestId('img').props.accessible).toBe(false);
  expect(getByTestId('img').props.accessibilityRole).toBeUndefined();
});
```

E um `describe` novo, antes de `describe('AvatarGroup')`:

```tsx
describe('Avatar', () => {
  test('shows the initials when the picture fails and retries on a new uri', async () => {
    const { getByTestId, getByText, queryByText, rerender } = await render(
      <Avatar testID="avatar" name="Ada Lovelace" uri="https://example.com/broken.png" />
    );

    await fireEvent(getByTestId('avatar-image'), 'error', { nativeEvent: { error: 'boom' } });
    expect(getByText('AL')).toBeTruthy();

    await rerender(<Avatar testID="avatar" name="Ada Lovelace" uri="https://example.com/ok.png" />);
    expect(queryByText('AL')).toBeNull();
    expect(getByTestId('avatar-image').props.source).toEqual({ uri: 'https://example.com/ok.png' });
  });

  test('falls back to a generic accessible name when the name is blank', async () => {
    const { getByRole } = await render(<Avatar name="  " />);

    expect(getByRole('image', { name: 'Avatar' })).toBeTruthy();
  });
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest src/shared/components/ui/__tests__/imageWeb.test.tsx src/shared/components/ui/__tests__/LayoutDisplay.test.tsx`
Expected: 7 FAIL, todos novos.

- [ ] **Step 3: Implementar `useSourceFailure`.** Guarda em estado a falha da origem atual e a limpa quando `source` muda, durante o render e não em efeito (o padrão que `Image` usa hoje com `trackedSrc`). Voltar a uma origem que já falhou também é nova tentativa. JSDoc com essa regra.

- [ ] **Step 4: `Image`.** Trocar `failedSrc`/`trackedSrc` pelo hook. A origem é inutilizável quando falhou ou quando `src` é nulo ou em branco; nesse caso, com `fallback` definido e diferente de `src`, mostrar o `fallback`. Passar `accessibilityLabel={alt}` no lugar de `alt={alt}`, `accessible={alt !== ''}` e `accessibilityRole` `'image'` só fora da web e com `alt` não vazio. `{...rest}` continua por último. Atualizar o JSDoc: `alt=""` é decorativa, `src` em branco usa o fallback, e o motivo do `accessibilityLabel`.

- [ ] **Step 5: `Avatar`.** Mostrar a foto só quando há `uri` e ela não falhou; `onError` da imagem chama `markFailed`. Nome acessível: `name?.trim() || 'Avatar'`. Atualizar o JSDoc.

- [ ] **Step 6: Confirmar que passa.** Mesmo comando do Step 2. Expected: PASS.

Mensagem sugerida: `fix: expose Image alt on web and recover from missing or broken pictures`

---

### Task 2: Preenchimento no `AspectRatio` e texto longo na `Tag`

**Files:**
- Modify: `src/shared/components/ui/AspectRatio/index.tsx`, `src/shared/components/ui/AspectRatio/styles.module.ts`
- Modify: `src/shared/components/ui/Tag/index.tsx` (só JSDoc), `src/shared/components/ui/Tag/styles.module.ts`
- Test: `src/shared/components/ui/__tests__/LayoutDisplay.test.tsx`

**Interfaces:** assinaturas públicas inalteradas.

- [ ] **Step 1: Escrever os testes que falham.** Importar `Pressable` e `View` de `react-native`. Em `describe('AspectRatio children')`:

```tsx
test('stretches each element child, letting its own size win', async () => {
  const { getByTestId } = await render(
    <AspectRatio>
      <Image testID="cover" src="https://example.com/a.png" alt="Capa" />
      <View testID="badge" style={{ width: 40, height: 20 }} />
    </AspectRatio>
  );

  expect(StyleSheet.flatten(getByTestId('cover').props.style)).toMatchObject({
    width: '100%',
    height: '100%',
  });
  expect(StyleSheet.flatten(getByTestId('badge').props.style)).toMatchObject({
    width: 40,
    height: 20,
  });
});

test('keeps function styles of a stretched child', async () => {
  const { getByTestId } = await render(
    <AspectRatio>
      <Pressable testID="press" style={() => ({ opacity: 0.5 })} />
    </AspectRatio>
  );

  expect(StyleSheet.flatten(getByTestId('press').props.style)).toMatchObject({
    width: '100%',
    height: '100%',
    opacity: 0.5,
  });
});
```

Em `describe('Tag')`:

```tsx
test('long text wraps inside the parent instead of pushing the remove button out', async () => {
  const { getByTestId, getByText } = await render(
    <Tag testID="tag" onRemove={() => undefined}>
      Texto longo
    </Tag>
  );

  expect(StyleSheet.flatten(getByTestId('tag').props.style).maxWidth).toBe('100%');
  expect(StyleSheet.flatten(getByText('Texto longo').props.style).flexShrink).toBe(1);
});
```

- [ ] **Step 2: Confirmar a falha**

Run: `npx jest src/shared/components/ui/__tests__/LayoutDisplay.test.tsx`
Expected: 3 FAIL, os três testes novos.

- [ ] **Step 3: `AspectRatio`.** Antes de `renderTextChildren`, passar por `Children.map`: elemento válido que não seja `Fragment` é clonado com `style` `[styles.child, <style do filho>]`; quando o `style` do filho é função, compor outra função que devolve `[styles.child, style(state)]`. Os demais filhos passam intactos. `styles.child` é `{ width: '100%', height: '100%' }`. Trocar no JSDoc a divergência sobre "fill layer" por esta regra e tirar o `style` do exemplo.

- [ ] **Step 4: `Tag`.** `maxWidth: '100%'` em `base` e `flexShrink: 1` em `label`. Registrar no JSDoc que texto longo quebra linha dentro da tag.

- [ ] **Step 5: Verificar tudo**

Run: `npm test && npm run typecheck && npm run lint && npm run check:component-size && npm run check:sdk-boundary`
Expected: 249 testes passando (239 atuais + 10), zero erros e os mesmos 21 avisos de lint.

Mensagem sugerida: `fix: stretch AspectRatio children and keep long Tag text inside its parent`

---

## Integração com a stack (feita pelo revisor)

- O commit `60d8c25` do #22 ainda não está no `feat/ui-display-layout`; `git merge-tree` indica merge sem conflito. O #22 precisa entrar aqui por merge commit, nunca squash.
- O revisor testa o merge num worktree temporário, junto com as mudanças deste plano.
- Nenhum PR entre #24 e #45 altera os componentes tocados aqui nem `LayoutDisplay.test.tsx`.
