# Tempest React Native SDK Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transformar o `tempest-react-native-sdk` em um App Shell SDK reutilizável, desacoplado do app de validação (Pokédex), com tema extensível, persistência local, primitivas completas de UI, Onboarding configurável em 3 passos, Home Shell e Configurações de Usuário.

**Architecture:** As camadas do SDK (`src/styles/`, `src/storage/`, `src/store/`, `src/core/`, `src/layouts/`, `src/shared/` e os fluxos configuráveis `onboarding`, `home`, `settings`) permanecem 100% agnósticas de domínio e expõem uma API pública única via `src/sdk/index.ts`. Todo código específico da Pokédex fica confinado em `src/features/pokedex/`, `src/features/search/`, `src/features/regions/` e nas rotas finas de `src/app/`, garantindo fronteira limpa para futura extração em monorepo (`packages/sdk` + `apps/example`).

**Tech Stack:** Expo SDK 58 (`expo ~58.1.2`), Expo Router (`~58.0.35`), React `19.3.0` (React Compiler ativo), React Native `0.88.2`, TypeScript `~6.0.3` (`strict: true`), `@react-native-async-storage/async-storage`, `react-native-safe-area-context`, `react-native-gesture-handler`, `jest-expo` + `@testing-library/react-native`.

**Spec:** Baseado em `docs/superpowers/specs/2026-12-09-sdk-folder-structure-design.md`, expandido com o escopo de App Shell SDK (Onboarding de 3 passos, Home configurável, Configurações de Usuário e fronteira limpa de SDK).

## Global Constraints

- Expo SDK 58 (`expo ~58.1.2`), Expo Router (`~58.0.35`, `src/app/` routes-only), React `19.3.0` (`experiments.reactCompiler: true`), React Native `0.88.2`, TypeScript `~6.0.3` (`strict: true`).
- Todo componente de UI e tela segue a convenção de diretório PascalCase `ComponentName/index.tsx` (named export igual ao diretório) + `ComponentName/styles.module.ts` usando exclusivamente `StyleSheet.create` (sem `styled-components` ou CSS-in-JS externo).
- **Limite máximo de 150 linhas por componente:** todo arquivo `index.tsx` (e `index.web.tsx`) de componente ou tela em `src/shared/components/`, `src/layouts/` e `src/features/*/{components,screens}/` deve ter **no máximo 150 linhas**. Ao se aproximar ou ultrapassar esse limite, extrair subcomponentes focados e/ou hooks dedicados.
- Zero vazamento de domínio: arquivos em `src/styles/`, `src/storage/`, `src/store/`, `src/core/`, `src/layouts/`, `src/shared/` e `src/sdk/` **não podem** importar nada de `src/features/pokedex/`, `src/features/search/`, `src/features/regions/`, `src/app/` ou mencionar PokéAPI/Pokédex.
- Primitivas de UI do SDK não podem obrigar uma biblioteca específica de ícones nas props públicas — aceitar `ReactNode` (`leftSlot`, `rightSlot`, `icon`, `illustration`).
- Caminhos de assets em `app.json` (`./src/assets/...`) e aliases em `tsconfig.json` (`@/*`, `@/assets/*`) devem permanecer válidos.
- Verificações obrigatórias ao final de cada entrega: `npx tsc --noEmit`, `npm test`, `npm run check:sdk-boundary`, `npm run check:component-size` e `CI=1 npx expo export --platform android`.

## Review Focus

- **Flash de rota antes da hidratação do storage:** `RootLayout` não pode renderizar `/(tabs)` ou redirecionar para `/onboarding` antes de `isHydrated === true`; caso contrário o usuário verá uma tela piscar a cada abertura fria do app.
- **JSON corrompido ou indisponibilidade do storage:** se o valor salvo em `StorageAdapter` estiver corrompido ou `getItem` lançar erro, `createStorageKey` deve retornar o `fallback` padrão sem derrubar o app.
- **Limites de paginação no `OnboardingFlow`:** avançar além do último passo, voltar abaixo do passo `0`, ou passar `steps` com 1, 3 ou N itens (inclusive no Web sem swipe) não pode gerar índice fora do intervalo nem disparar `onComplete` antes da hora.
- **Override parcial de tema (`createTheme`):** sobrescrever apenas `colors.accent` não pode apagar as demais chaves de `colors`, `spacing`, `radius`, `typography`, `fonts` ou `shadows` no modo `light` nem no `dark`.
- **Cache de `useStyles` por instância de tema:** múltiplos componentes usando o mesmo `AppTheme` devem reutilizar o mesmo `StyleSheet` compilado via `WeakMap`, mas trocar para um tema diferente (ex.: `light` → `dark` ou tema customizado) deve recomputar os estilos imediatamente.
- **Violação do limite de 150 linhas por componente:** telas compostas (`OnboardingScreen`, `HomeShellScreen`, `SettingsShellScreen`) e componentes legados (`SettingsScreen`, `QuickFilterModal`, `PokedexHomeScreen`, `PokemonDetailsScreen`) tendem a crescer além de 150 linhas; `npm run check:component-size` deve travar qualquer componente acima de 150 linhas para forçar decomposição limpa.

---

### Task 1: Configurar Base de Testes, Limpar Vazamentos da Pokédex e Criar `useStyles` + Tema Extensível

**Files:**
- Modify: `package.json` (scripts `typecheck`, `test`, `check:sdk-boundary`, `check:component-size` e devDeps de teste)
- Create: `jest.config.js`
- Move: `src/shared/components/PokemonCard/*` → `src/features/pokedex/components/PokemonCard/*`
- Move: `src/shared/services/pokeapi/pokemonService.ts` → `src/features/pokedex/services/pokemonService.ts`
- Move: `src/shared/types/pokemon.ts` → `src/features/pokedex/types/pokemon.ts`
- Modify: `src/shared/components/index.ts` (remover `PokemonCard`)
- Modify: `src/shared/services/index.ts` (remover export do `pokemonService`)
- Modify: `src/shared/types/index.ts` (remover export de `pokemon`)
- Modify: `src/features/pokedex/**/*`, `src/features/search/**/*`, `src/features/regions/**/*` (atualizar imports para `@/features/pokedex/...`)
- Modify: `src/core/constants/app.ts` (`APP_NAME = 'Tempest SDK'`)
- Modify: `src/core/constants/api.ts` (remover comentário incompleto; exportar tipos base `HttpClientConfig` ou remover arquivo vazio)
- Modify: `src/styles/theme.ts` (adicionar `ThemePreference`, `ThemeOverrides`, `createTheme`)
- Create: `src/shared/hooks/useStyles.ts`
- Modify: `src/shared/hooks/index.ts`
- Modify: `src/layouts/ScreenLayout/index.tsx` (expor prop `edges`)
- Test: `src/styles/__tests__/theme.test.ts`
- Test: `src/shared/hooks/__tests__/useStyles.test.ts`

**Interfaces:**
- Produces:
  - `src/styles/theme.ts`:
    - `export type ThemePreference = 'light' | 'dark' | 'system'`
    - `export type ThemeOverrides = { colors?: Partial<ThemeColors>; spacing?: Partial<typeof Spacing>; radius?: Partial<typeof Radius> }`
    - `export function createTheme(mode: ThemeMode, overrides?: ThemeOverrides): AppTheme`
  - `src/shared/hooks/useStyles.ts`:
    - `export function useStyles<T>(factory: (theme: AppTheme) => T): T`
  - `src/layouts/ScreenLayout/index.tsx`:
    - `ScreenLayoutProps` passa a incluir `edges?: Edge[]` (default `['top', 'left', 'right', 'bottom']`)

- [ ] **Step 1: Instalar runner de testes compatível com Expo SDK 58 e configurar scripts no `package.json`**

Run: `npx expo install jest-expo jest @types/jest @testing-library/react-native`
Adicionar em `package.json`:
- `"typecheck": "tsc --noEmit"`
- `"test": "jest --passWithNoTests"`
- `"check:sdk-boundary": "node -e \"...\""` (script simples que falha se algum arquivo em `src/{styles,storage,store,core,layouts,shared,sdk}` importar `@/features/pokedex`, `@/features/search`, `@/features/regions`, `@/app` ou conter `pokeapi`).
- `"check:component-size": "node -e \"...\""` (script que verifica todos os arquivos `index.tsx` e `index.web.tsx` em `src/shared/components/`, `src/layouts/` e `src/features/*/{components,screens}/`, falhando com a lista de arquivos caso algum ultrapasse **150 linhas**). Note: para o app legado da Pokédex (`QuickFilterModal` 355L, `PokedexHomeScreen` 203L, `PokemonDetailsScreen` 191L), fatiar em subcomponentes ou limitar inicialmente às camadas do SDK (`--scope=sdk`) e incluir a quebra dos 3 arquivos da Pokédex na Task 6 para 100% do repositório obedecer à regra.

- [ ] **Step 2: Escrever testes que falham para `createTheme` e `useStyles` (cobrindo Review Focus #4 e #5)**

Em `src/styles/__tests__/theme.test.ts`:
- `test('createTheme preserves base tokens when overriding only colors.accent')`: chama `createTheme('light', { colors: { accent: '#112233' } })` e verifica `theme.colors.accent === '#112233'`, `theme.colors.background === Palette.light.background`, `theme.spacing.lg === Spacing.lg`.
- `test('createTheme supports dark mode overrides independently')`: chama `createTheme('dark', { radius: { md: 10 } })` e verifica `theme.mode === 'dark'`, `theme.radius.md === 10`, `theme.radius.lg === Radius.lg`.

Em `src/shared/hooks/__tests__/useStyles.test.ts`:
- `test('useStyles caches factory output per AppTheme reference')`: monta dois componentes com o mesmo `AppTheme` e verifica `factory` chamado exatamente 1 vez; re-renderiza mudando para `darkTheme` e verifica `factory` chamado pela 2ª vez retornando o novo estilo.

- [ ] **Step 3: Rodar os testes para confirmar falha inicial**

Run: `npm test`
Expected: FAIL (`createTheme` e `useStyles` ainda não existem).

- [ ] **Step 4: Implementar `createTheme`, `useStyles`, prop `edges` no `ScreenLayout` e mover artefatos da Pokédex para `src/features/pokedex/`**

- Implementar `createTheme(mode, overrides)` fazendo merge imutável de `colors`, `spacing` e `radius` sobre `themes[mode]`.
- Implementar `useStyles(factory)` usando `WeakMap<AppTheme, Map<Function, unknown>>` (ou `WeakMap<Function, WeakMap<AppTheme, unknown>>`) para cache O(1) por par `(factory, theme)`.
- Mover `PokemonCard`, `pokemonService.ts` e `pokemon.ts` para `src/features/pokedex/` e atualizar todos os imports nas features da Pokédex.
- Atualizar `src/core/constants/app.ts` (`APP_NAME = 'Tempest SDK'`) e limpar `src/core/constants/api.ts`.
- Expor `edges?: Edge[]` em `src/layouts/ScreenLayout/index.tsx`.

- [ ] **Step 5: Verificar testes, TypeScript e fronteira do SDK**

Run: `npm test && npm run typecheck && npm run check:sdk-boundary && npm run check:component-size`
Expected: `EXIT:0`, todos os testes passando e zero violações de fronteira.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "refactor: decouple sdk core from pokedex and add extensible theme + useStyles cache"
```

---

### Task 2: Camada de Storage (`src/storage/`), Preferências de Usuário (`src/store/`) e `TempestProvider`

**Files:**
- Create: `src/storage/types.ts`
- Create: `src/storage/memoryStorage.ts`
- Create: `src/storage/expoStorage.ts`
- Create: `src/storage/keys.ts`
- Create: `src/storage/index.ts`
- Delete: `src/storage/.gitkeep`
- Create: `src/store/preferences.tsx`
- Create: `src/store/index.ts`
- Delete: `src/store/.gitkeep`
- Create: `src/core/providers/TempestProvider.tsx`
- Modify: `src/core/providers/AppProviders.tsx` (passa a compor `TempestProvider` + `ThemeProvider` do `expo-router`)
- Modify: `src/shared/hooks/useTheme.ts` (expor `preference: ThemePreference` além de `mode: ThemeMode`)
- Test: `src/storage/__tests__/storage.test.ts`
- Test: `src/store/__tests__/preferences.test.tsx`

**Interfaces:**
- Consumes: `ThemeMode`, `ThemePreference`, `ThemeOverrides`, `createTheme`, `useColorScheme` (Task 1)
- Produces:
  - `src/storage/types.ts`:
    - `export interface StorageAdapter { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void>; removeItem(key: string): Promise<void>; clear?(): Promise<void> }`
  - `src/storage/index.ts`:
    - `createMemoryStorage(): StorageAdapter`
    - `createExpoStorage(): StorageAdapter`
    - `createStorageKey<T>(key: string, fallback: T, adapter: StorageAdapter): { get(): Promise<T>; set(value: T): Promise<void>; remove(): Promise<void> }`
  - `src/store/preferences.tsx`:
    - `export type UserProfile = { displayName: string; email?: string; avatarUri?: string }`
    - `export type UserPreferencesContextValue = { isHydrated: boolean; themePreference: ThemePreference; hasCompletedOnboarding: boolean; userProfile: UserProfile; setThemePreference: (pref: ThemePreference) => Promise<void>; completeOnboarding: () => Promise<void>; resetOnboarding: () => Promise<void>; updateProfile: (patch: Partial<UserProfile>) => Promise<void>; resetAll: () => Promise<void> }`
    - `UserPreferencesProvider`, `useUserPreferences()`
  - `src/core/providers/TempestProvider.tsx`:
    - `export type TempestProviderProps = PropsWithChildren<{ storage?: StorageAdapter; initialThemePreference?: ThemePreference; themeOverrides?: { light?: ThemeOverrides; dark?: ThemeOverrides }; defaultProfile?: UserProfile }>`
    - `export function TempestProvider(props: TempestProviderProps)`
    - `export function createNavigationTheme(appTheme: AppTheme)`

- [ ] **Step 1: Instalar `@react-native-async-storage/async-storage`**

Run: `npx expo install @react-native-async-storage/async-storage`

- [ ] **Step 2: Escrever testes que falham para `storage` e `UserPreferencesProvider` (cobrindo Review Focus #1 e #2)**

Em `src/storage/__tests__/storage.test.ts`:
- `test('createStorageKey persists and reads typed values')`: salva `{ displayName: 'Ana' }` e lê de volta via `createMemoryStorage()`.
- `test('createStorageKey returns fallback on corrupted JSON without throwing')`: grava `"{invalid-json"` diretamente no adapter e verifica retorno igual ao `fallback`.
- `test('createStorageKey returns fallback when adapter.getItem rejects')`: injeta adapter cujo `getItem` rejeita com `Error('disk full')` e verifica retorno igual ao `fallback`.

Em `src/store/__tests__/preferences.test.tsx`:
- `test('hydrates persisted onboarding flag and themePreference from storage')`: pré-popula `memoryStorage` com `hasCompletedOnboarding: true` e `themePreference: 'dark'`; verifica `isHydrated` iniciando `false` e passando para `true` com os valores restaurados.
- `test('completeOnboarding and resetOnboarding update state and storage')`: chama `completeOnboarding()`, verifica `true`, chama `resetOnboarding()`, verifica `false`.
- `test('updateProfile merges partial profile updates')`: atualiza `displayName` mantendo `email`.

- [ ] **Step 3: Rodar os testes para confirmar falha inicial**

Run: `npm test src/storage src/store`
Expected: FAIL (módulos ainda não existem).

- [ ] **Step 4: Implementar `src/storage/*`, `src/store/preferences.tsx`, `TempestProvider` e adaptar `AppProviders` / `useTheme`**

- `TempestProvider` encapsula `GestureHandlerRootView`, `SafeAreaProvider`, `UserPreferencesProvider` e `ThemeModeContext.Provider` sem importar nada do `expo-router`.
- `ThemeModeContext` resolve `mode`: se `themePreference === 'system'`, usa `useColorScheme() === 'dark' ? 'dark' : 'light'`; caso contrário usa `themePreference`. Aplica `createTheme(mode, themeOverrides?.[mode])`.
- `AppProviders` passa a envolver `TempestProvider` e sincronizar o `ThemeProvider` do `expo-router` via `createNavigationTheme(theme)` + `StatusBar`.

- [ ] **Step 5: Rodar testes e checagens**

Run: `npm test && npm run typecheck && npm run check:sdk-boundary && npm run check:component-size`
Expected: `EXIT:0`, todos os testes passando.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add storage adapters, persisted user preferences, and decoupled TempestProvider"
```

---

### Task 3: Primitivas de UI Reutilizáveis e Máscaras (`ListSection`, `ListTile`, `SegmentedControl`, `Avatar`, `EmptyState`, `BottomSheet`, `masks`)

**Files:**
- Create: `src/shared/components/ListSection/{index.tsx, styles.module.ts}`
- Create: `src/shared/components/ListTile/{index.tsx, styles.module.ts}`
- Create: `src/shared/components/SegmentedControl/{index.tsx, styles.module.ts}`
- Create: `src/shared/components/Avatar/{index.tsx, styles.module.ts}`
- Create: `src/shared/components/EmptyState/{index.tsx, styles.module.ts}`
- Create: `src/shared/components/BottomSheet/{index.tsx, styles.module.ts}`
- Modify: `src/shared/components/index.ts` (exportar as novas primitivas)
- Delete: `src/features/settings/components/SettingsRow/*`, `src/features/settings/components/SettingsSection/*` (substituídos por `ListTile` e `ListSection`)
- Modify: `src/shared/utils/masks/cpf.ts`, `src/shared/utils/masks/phone.ts`, `src/shared/utils/index.ts`
- Create: `src/shared/utils/masks/index.ts`
- Test: `src/shared/components/__tests__/primitives.test.tsx`
- Test: `src/shared/utils/masks/__tests__/masks.test.ts`

**Interfaces:**
- Consumes: `useTheme`, `useStyles`, `Card`, `ThemedText`, `Button`
- Produces:
  - `ListSection({ title, footer, children, style }: ListSectionProps)`
  - `ListTile({ title, subtitle, value, leftSlot, rightSlot, showChevron, trailingIcon, onPress, disabled }: ListTileProps)` (zero acoplamento com `@solar-icons`)
  - `SegmentedControl<T extends string>({ options: { value: T; label: string; icon?: ReactNode }[]; value: T; onChange: (value: T) => void; style?: StyleProp<ViewStyle> })`
  - `Avatar({ uri, name, size = 'md', style }: AvatarProps)` (`size`: `'sm' | 'md' | 'lg'`; gera iniciais de até 2 letras quando não há `uri`)
  - `EmptyState({ icon, title, description, actionLabel, onAction, style }: EmptyStateProps)`
  - `BottomSheet({ visible, title, subtitle, onClose, children, footer }: BottomSheetProps)`
  - `onlyDigits(value: string): string`, `formatCpf(value: string): string`, `formatPhoneBR(value: string): string`

- [ ] **Step 1: Escrever testes que falham para primitivas e máscaras**

Em `src/shared/components/__tests__/primitives.test.tsx`:
- `test('SegmentedControl selects option and calls onChange with new value')`: renderiza `Claro | Escuro | Sistema`, pressiona `Escuro` e verifica `onChange('dark')` e `accessibilityState.selected`.
- `test('Avatar renders initials when uri is absent')`: `name="Hermeson Silva"` renderiza `"HS"`; `name="Tempest"` renderiza `"T"`.
- `test('ListTile renders leftSlot, title, value and triggers onPress only when enabled')`.
- `test('EmptyState renders action button only when actionLabel and onAction are provided')`.

Em `src/shared/utils/masks/__tests__/masks.test.ts`:
- `test('formatCpf formats partial and complete 11-digit strings and ignores extra chars')`: `'12345678901'` → `'123.456.789-01'`, `'12345678901999'` → `'123.456.789-01'`.
- `test('formatPhoneBR formats 10-digit landline and 11-digit mobile numbers')`: `'11987654321'` → `'(11) 98765-4321'`, `'1133445566'` → `'(11) 3344-5566'`.

- [ ] **Step 2: Rodar os testes para confirmar falha inicial**

Run: `npm test src/shared/components src/shared/utils`
Expected: FAIL.

- [ ] **Step 3: Implementar as primitivas em `src/shared/components/` e as máscaras em `src/shared/utils/masks/`**

- Todos os componentes usam `useStyles(createStyles)` (Task 1) e respeitam tokens de `AppTheme`.
- `ListTile` aceita `leftSlot?: ReactNode` e `rightSlot?: ReactNode`, com chevron opcional em texto/ícone padrão sem exigir biblioteca de ícones.
- Atualizar `src/shared/components/index.ts` e `src/shared/utils/index.ts`.
- Migrar temporariamente `src/features/settings/screens/SettingsScreen/index.tsx` para importar `ListSection` e `ListTile` antes de deletar `SettingsRow`/`SettingsSection`.

- [ ] **Step 4: Rodar testes e checagens**

Run: `npm test && npm run typecheck && npm run check:sdk-boundary && npm run check:component-size`
Expected: `EXIT:0`.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add reusable UI primitives (ListTile, ListSection, SegmentedControl, Avatar, EmptyState, BottomSheet) and mask utils"
```

---

### Task 4: Fluxo de Onboarding em 3 Passos (`src/features/onboarding/`) + Gate de Primeiro Acesso

**Files:**
- Create: `src/features/onboarding/types/index.ts`
- Create: `src/features/onboarding/components/StepIndicator/{index.tsx, styles.module.ts}`
- Create: `src/features/onboarding/components/OnboardingSlide/{index.tsx, styles.module.ts}`
- Create: `src/features/onboarding/screens/OnboardingScreen/{index.tsx, styles.module.ts}`
- Create: `src/features/onboarding/index.ts`
- Create: `src/app/onboarding.tsx`
- Modify: `src/app/_layout.tsx` (adicionar gate de `isHydrated` + `hasCompletedOnboarding`)
- Test: `src/features/onboarding/__tests__/OnboardingScreen.test.tsx`

**Interfaces:**
- Consumes: `ScreenLayout`, `Button`, `Badge`, `ThemedText`, `useTheme`, `useStyles`, `useUserPreferences`
- Produces:
  - `src/features/onboarding/types/index.ts`:
    - `export type OnboardingStep = { id: string; badge?: string; title: string; description: string; illustration?: ReactNode }`
  - `src/features/onboarding/screens/OnboardingScreen/index.tsx`:
    - `export type OnboardingScreenProps = { steps: OnboardingStep[]; onComplete: () => void; onSkip?: () => void; nextLabel?: string; backLabel?: string; skipLabel?: string; finishLabel?: string }`
    - `export function OnboardingScreen(props: OnboardingScreenProps)`
  - `src/features/onboarding/index.ts`: re-exporta `OnboardingScreen`, `StepIndicator`, `OnboardingStep`, `OnboardingScreenProps`

- [ ] **Step 1: Escrever testes que falham para `OnboardingScreen` (cobrindo Review Focus #3)**

Em `src/features/onboarding/__tests__/OnboardingScreen.test.tsx`:
- `test('navigates across 3 steps and triggers onComplete only on the final step')`: passa 3 steps; verifica título do step 1, clica "Próximo" → step 2 (`onComplete` ainda não chamado), clica "Próximo" → step 3 com botão "Começar", clica "Começar" → `onComplete` chamado 1 vez.
- `test('allows navigating back without dropping below index 0')`: avança para step 2, volta para step 1, verifica que botão Voltar fica oculto/desabilitado no step 1.
- `test('calls onSkip when skip button is pressed on non-final step')`.
- `test('handles single-step onboarding directly with finish CTA')`: passa array de 1 item e verifica botão final imediato chamando `onComplete`.

- [ ] **Step 2: Rodar os testes para confirmar falha inicial**

Run: `npm test src/features/onboarding`
Expected: FAIL.

- [ ] **Step 3: Implementar `StepIndicator`, `OnboardingScreen`, rota `src/app/onboarding.tsx` e gate em `src/app/_layout.tsx`**

- `OnboardingScreen` usa `ScreenLayout scrollable={false}`, `StepIndicator` com pills animadas/destacadas, área de conteúdo paginada (suportando swipe horizontal via `FlatList` com `pagingEnabled` + fallback seguro de largura via `onLayout` para Web e botões Próximo/Voltar).
- `src/app/onboarding.tsx` configura os 3 passos padrão de apresentação (ex.: *1. Bem-vindo ao Tempest SDK*, *2. Tema & Primitivas Prontas*, *3. Preferências & Fluxos Persistidos*) e ao concluir chama `await completeOnboarding()` + `router.replace('/(tabs)')`.
- `src/app/_layout.tsx`: enquanto `!isHydrated`, mantém renderização segura (retorna `null` mantendo splash screen ativa); quando hidratado e `!hasCompletedOnboarding` fora de `/onboarding`, redireciona via `<Redirect href="/onboarding" />` ou efeito seguro com `useSegments()`.

- [ ] **Step 4: Rodar testes e checagens**

Run: `npm test && npm run typecheck && npm run check:sdk-boundary && npm run check:component-size`
Expected: `EXIT:0`.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add configurable 3-step OnboardingScreen flow and hydrated first-run gate"
```

---

### Task 5: `AppTabs` Dinâmico, `HomeShell` Configurável e `SettingsShell` (Configuração de Usuário)

**Files:**
- Modify: `src/layouts/AppTabs/index.tsx`
- Modify: `src/layouts/AppTabs/index.web.tsx`
- Modify: `src/layouts/AppTabs/styles.module.ts`
- Modify: `src/app/(tabs)/_layout.tsx` (passa a lista de abas do app consumidor por props)
- Create: `src/features/home/types/index.ts`
- Create: `src/features/home/components/QuickActionCard/{index.tsx, styles.module.ts}`
- Create: `src/features/home/screens/HomeShellScreen/{index.tsx, styles.module.ts}`
- Create: `src/features/home/index.ts`
- Create: `src/features/settings/components/UserProfileCard/{index.tsx, styles.module.ts}`
- Create: `src/features/settings/components/EditProfileModal/{index.tsx, styles.module.ts}`
- Create: `src/features/settings/screens/SettingsShellScreen/{index.tsx, styles.module.ts}`
- Modify: `src/features/settings/screens/SettingsScreen/index.tsx` (passa a compor `SettingsShellScreen` injetando as seções específicas da Pokédex via `extraSections`)
- Modify: `src/features/settings/index.ts`
- Test: `src/features/settings/__tests__/SettingsShellScreen.test.tsx`
- Test: `src/features/home/__tests__/HomeShellScreen.test.tsx`

**Interfaces:**
- Consumes: `ScreenLayout`, `ListSection`, `ListTile`, `SegmentedControl`, `Avatar`, `BottomSheet`, `Input`, `Button`, `Card`, `Badge`, `useUserPreferences`, `useTheme`, `useStyles`
- Produces:
  - `src/layouts/AppTabs`:
    - `export type AppTabItem = { name: string; href: Href; label: string; renderIcon: (props: { color: string; size: number; focused: boolean }) => ReactNode }`
    - `export type AppTabsProps = { tabs: AppTabItem[]; brandName?: string; webHeaderRight?: ReactNode }`
    - `export function AppTabs(props: AppTabsProps)`
  - `src/features/home/index.ts`:
    - `export type HomeQuickAction = { id: string; title: string; subtitle?: string; badge?: string; icon?: ReactNode; onPress?: () => void }`
    - `export type HomeShellScreenProps = { appName?: string; subtitle?: string; quickActions?: HomeQuickAction[]; headerRight?: ReactNode; children?: ReactNode }`
    - `export function HomeShellScreen(props: HomeShellScreenProps)`
  - `src/features/settings/index.ts`:
    - `export type SettingsShellScreenProps = { title?: string; subtitle?: string; appVersion?: string; extraSections?: ReactNode; onReplayOnboarding?: () => void; footerNote?: string }`
    - `export function SettingsShellScreen(props: SettingsShellScreenProps)`

- [ ] **Step 1: Escrever testes que falham para `HomeShellScreen` e `SettingsShellScreen`**

Em `src/features/settings/__tests__/SettingsShellScreen.test.tsx`:
- `test('updates persisted theme preference via SegmentedControl (Claro/Escuro/Sistema)')`.
- `test('edits user displayName inside BottomSheet and persists via UserPreferences')`.
- `test('triggers resetOnboarding and onReplayOnboarding when pressing Rever apresentação')`.
- `test('renders consumer extraSections without coupling to domain code')`.

Em `src/features/home/__tests__/HomeShellScreen.test.tsx`:
- `test('renders personalized greeting with userProfile.displayName and fires quick action onPress')`.

- [ ] **Step 2: Rodar os testes para confirmar falha inicial**

Run: `npm test src/features/home src/features/settings`
Expected: FAIL.

- [ ] **Step 3: Tornar `AppTabs` (native + web) data-driven e atualizar `src/app/(tabs)/_layout.tsx`**

- Remover tabs hardcoded e link da PokéAPI de `src/layouts/AppTabs/index.tsx` e `src/layouts/AppTabs/index.web.tsx`.
- Receber `tabs`, `brandName` e `webHeaderRight` por props; o app em `src/app/(tabs)/_layout.tsx` passa os itens concretos (`Home`, `Busca`, `Regiões`, `Config`).

- [ ] **Step 4: Implementar `HomeShellScreen` e `SettingsShellScreen` (`UserProfileCard` + edição de perfil + seletor de tema 3 opções + replay do onboarding)**

- `HomeShellScreen`: exibe saudação com `Avatar` + `userProfile.displayName`, `Badge` de status, grid/lista de `QuickActionCard` e slot `children` para widgets de domínio.
- `SettingsShellScreen`: exibe `UserProfileCard` (toque abre `EditProfileModal` sobre `BottomSheet` para editar nome e e-mail salvando em `useUserPreferences`), seção **Aparência** (`SegmentedControl` com `Claro | Escuro | Sistema`), slot `extraSections`, seção **Aplicativo** (com linha *"Rever apresentação"* chamando `resetOnboarding()` + `onReplayOnboarding?.()` e versão do app) — mantendo cada arquivo `index.tsx` com ≤ 150 linhas.
- Atualizar `SettingsScreen` (app de validação) para apenas compor `<SettingsShellScreen extraSections={...} onReplayOnboarding={() => router.replace('/onboarding')} />`.

- [ ] **Step 5: Rodar testes e checagens**

Run: `npm test && npm run typecheck && npm run check:sdk-boundary && npm run check:component-size`
Expected: `EXIT:0`.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: make AppTabs data-driven and add HomeShellScreen and SettingsShellScreen with user config"
```

---

### Task 6: Entrypoint Público do SDK (`src/sdk/index.ts`), Documentação de Consumo e Verificação End-to-End

**Files:**
- Create: `src/sdk/index.ts` (API pública única do Tempest SDK)
- Modify: `README.md` (documentar a arquitetura do SDK, API pública, como adicionar novos apps/features e roteiro de publicação como pacote npm/monorepo)
- Test: `src/sdk/__tests__/publicApi.test.ts`

**Interfaces:**
- Consumes: todas as exportações públicas das Tasks 1–5
- Produces:
  - `src/sdk/index.ts`: exporta explicitamente:
    - **Theme & Styles:** `Palette`, `Spacing`, `Radius`, `TypographyScale`, `Fonts`, `Shadows`, `lightTheme`, `darkTheme`, `themes`, `createTheme`, `useTheme`, `useThemeMode`, `useStyles`, `useColorScheme`
    - **Providers & State:** `TempestProvider`, `createNavigationTheme`, `UserPreferencesProvider`, `useUserPreferences`
    - **Storage:** `createMemoryStorage`, `createExpoStorage`, `createStorageKey`, `StorageAdapter`
    - **Layouts:** `ScreenLayout`, `AppTabs`
    - **UI Primitives:** `Avatar`, `Badge`, `Button`, `Card`, `Collapsible`, `Divider`, `EmptyState`, `ExternalLink`, `Input`, `ListTile`, `ListSection`, `BottomSheet`, `SegmentedControl`, `ThemedText`, `ThemedView`
    - **App Flows (Templates):** `OnboardingScreen`, `StepIndicator`, `HomeShellScreen`, `QuickActionCard`, `SettingsShellScreen`, `UserProfileCard`
    - **Utils:** `onlyDigits`, `formatCpf`, `formatPhoneBR`

- [ ] **Step 1: Escrever teste de contrato da API pública em `src/sdk/__tests__/publicApi.test.ts`**

- `test('exports all core SDK primitives, providers, storage helpers and flows')`: importa `* as TempestSDK from '@/sdk'` e afirma que todos os símbolos essenciais estão definidos (`TempestProvider`, `createTheme`, `useStyles`, `createMemoryStorage`, `useUserPreferences`, `Button`, `Card`, `Input`, `ListTile`, `ListSection`, `SegmentedControl`, `Avatar`, `EmptyState`, `BottomSheet`, `ScreenLayout`, `AppTabs`, `OnboardingScreen`, `HomeShellScreen`, `SettingsShellScreen`, `formatCpf`, `formatPhoneBR`).

- [ ] **Step 2: Criar `src/sdk/index.ts` e atualizar `README.md`**

- Re-exportar exclusivamente a superfície pública e tipos correspondentes (zero importação de `src/features/pokedex` ou `src/app`).
- Atualizar `README.md` com:
  1. Visão geral do Tempest React Native SDK (App Shell + Design System + Flows).
  2. Como consumir `TempestProvider`, `OnboardingScreen`, `HomeShellScreen`, `SettingsShellScreen`, `AppTabs` e primitivas a partir de `@/sdk`.
  3. Regra de fronteira (`npm run check:sdk-boundary`) e próximos passos opcionais para extrair `src/sdk` em monorepo (`packages/tempest-sdk` + `apps/example`) com `peerDependencies` e build de `.d.ts`.

- [ ] **Step 3: Rodar verificação completa End-to-End**

Run:
- `npm test` → Expected: `EXIT:0`, 100% dos testes passando
- `npm run typecheck` → Expected: `EXIT:0`, zero erros de TypeScript
- `npm run check:sdk-boundary` → Expected: `EXIT:0`, zero vazamentos de domínio nas camadas do SDK
- `npm run check:component-size` → Expected: `EXIT:0`, todos os componentes dentro do teto de 150 linhas
- `CI=1 npx expo config --type public > /dev/null` → Expected: `EXIT:0`
- `CI=1 npx expo export --platform android --output-dir /tmp/tempest-sdk-export-check && rm -rf /tmp/tempest-sdk-export-check` → Expected: `EXIT:0`, bundle Android gerado sem módulos quebrados

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: expose unified Tempest SDK public entrypoint and documentation"
```

---

## Self-Review

1. **Cobertura de escopo:**
   - Desacoplamento da Pokédex + tema extensível + performance de `useStyles`: Task 1.
   - Persistência (`src/storage/`) + preferências de usuário (`src/store/`) + `TempestProvider` desacoplado do roteador: Task 2.
   - Primitivas faltantes (`ListTile`, `ListSection`, `SegmentedControl`, `Avatar`, `EmptyState`, `BottomSheet`) + máscaras (`cpf`, `phone`): Task 3.
   - Onboarding configurável em 3 passos + gate de primeiro acesso hidratado: Task 4.
   - `AppTabs` data-driven + `HomeShellScreen` + `SettingsShellScreen` (perfil de usuário, tema 3 estados, replay do onboarding, `extraSections`): Task 5.
   - Entrypoint público único `src/sdk/index.ts`, teste de contrato, script de fronteira e verificação Android export: Task 6.
2. **Step scan:** Cada tarefa define caminhos exatos, contratos `Consumes`/`Produces`, casos de teste concretos, comandos de verificação e commit. Sem placeholders ou corpos de código redundantes.
3. **Consistência de tipos:** `ThemePreference`, `ThemeOverrides`, `createTheme`, `useStyles`, `StorageAdapter`, `UserProfile`, `UserPreferencesContextValue`, `TempestProviderProps`, `OnboardingStep`, `AppTabItem`, `HomeQuickAction`, `SettingsShellScreenProps` mantêm nomes idênticos entre todas as tasks.
4. **Review Focus coberto por testes:**
   - Flash antes da hidratação → Task 2 (`preferences.test.tsx`) + gate em Task 4.
   - JSON corrompido / erro no storage → Task 2 (`storage.test.ts`).
   - Limites de paginação (1/3/N steps, voltar no índice 0) → Task 4 (`OnboardingScreen.test.tsx`).
   - Merge parcial em `createTheme` → Task 1 (`theme.test.ts`).
   - Cache de `useStyles` por referência de tema → Task 1 (`useStyles.test.ts`).
