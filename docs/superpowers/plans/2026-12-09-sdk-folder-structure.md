# SDK Folder Structure & Soft Visual Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reorganize `tempest-react-native-sdk` into a feature-based SDK folder structure with a soft, clean, modern light/dark design system, migrating existing reusable components and adding base UI primitives with zero business logic.

**Architecture:** `src/app/` remains strictly routes-only for Expo Router (`_layout.tsx` and `index.tsx`), delegating providers to `src/core/providers/`, structural wrappers to `src/layouts/`, domain UI to `src/features/home/`, reusable UI + hooks to `src/shared/`, and design tokens/themes to `src/styles/`. Every component and screen component lives in its own PascalCase directory containing `index.tsx` and `styles.module.ts` built exclusively with React Native `StyleSheet.create`.

**Tech Stack:** Expo SDK 58 (`expo ~58.1.2`), Expo Router (`~58.0.35`), React `19.3.0` (React Compiler enabled), React Native `0.88.2`, TypeScript `~6.0.3` (`strict: true`), `react-native-reanimated`, `react-native-gesture-handler`, `react-native-safe-area-context`, `expo-symbols`, `expo-web-browser`.

**Spec:** `docs/superpowers/specs/2026-12-09-sdk-folder-structure-design.md`

## Global Constraints

- Expo SDK 58 (`expo ~58.1.2`), Expo Router (`expo-router ~58.0.35`, `main: "expo-router/entry"`, `src/app/` root), React `19.3.0` (`experiments.reactCompiler: true`), React Native `0.88.2`, TypeScript `~6.0.3` (`strict: true`).
- `src/app/` is routes-only: no non-route files (`providers`, `theme`, `components`, `hooks`) inside `src/app/`.
- Every UI component and screen component uses a PascalCase folder with `index.tsx` (named export matching the folder name) and `styles.module.ts` using React Native `StyleSheet.create` — no `styled-components` or external styling libraries.
- Zero business logic: no P2P networking, sync engines, storage drivers, auth flows, or global state libraries.
- `app.json` asset paths (`./src/assets/...`) and `tsconfig.json` path aliases (`@/* -> ./src/*`, `@/assets/* -> ./src/assets/*`) remain valid.
- Verification commands `npx tsc --noEmit`, `CI=1 npx expo config --type public`, and `CI=1 npx expo export --platform android` must pass cleanly.

## Review Focus

- **Dark/light theme overrides on `ThemedView`:** passing `lightColor` or `darkColor` must override the semantic `type` background in the active color scheme without losing `style` prop composition.
- **Controlled and uncontrolled `Input` + focus ring:** `Input` must render cleanly with or without `label`, `error`, `leftSlot`, or `value`/`onChangeText`, and style focus/error states without breaking layout.
- **Disabled and loading/pressed states on `Button`:** `Button` with `disabled={true}` must prevent `onPress` and apply muted opacity across `primary`, `secondary`, and `ghost` variants.
- **Web vs. native `useColorScheme` hydration safety:** `useColorScheme.web.ts` must preserve SSR/hydration-safe `'light'` fallback on web while native `useColorScheme.ts` re-exports React Native's `useColorScheme`.
- **Orphaned legacy imports after cleanup:** removing `src/components/`, `src/constants/`, `src/hooks/`, `src/global.css`, and `src/app/explore.tsx` must leave zero unresolved `@/components/*`, `@/constants/*`, or `@/hooks/*` references in Metro or TypeScript.

---

### Task 1: Design Tokens, Themes, Shared Hooks, Core Providers & Boundary Directories

**Files:**
- Create: `src/styles/tokens.ts`
- Create: `src/styles/theme.ts`
- Create: `src/styles/index.ts`
- Move/Create: `src/styles/global.css` (from `src/global.css`)
- Create: `src/shared/hooks/useColorScheme.ts`
- Create: `src/shared/hooks/useColorScheme.web.ts`
- Create: `src/shared/hooks/useTheme.ts`
- Create: `src/shared/hooks/index.ts`
- Create: `src/core/constants/app.ts`
- Create: `src/core/providers/AppProviders.tsx`
- Create: `src/shared/types/index.ts`
- Create: `src/shared/utils/index.ts`
- Create: `src/types/index.ts`
- Create: `src/services/.gitkeep`, `src/storage/.gitkeep`, `src/store/.gitkeep`

**Interfaces:**
- Produces:
  - `src/styles/tokens.ts`: `Palette`, `Spacing`, `Radius`, `TypographyScale`, `Fonts`, `Shadows`
  - `src/styles/theme.ts`: `ThemeMode` (`'light' | 'dark'`), `ThemeColors`, `ThemeColor` (`keyof ThemeColors`), `AppTheme` (`{ mode, colors, spacing, radius, typography, fonts, shadows }`), `lightTheme`, `darkTheme`, `themes`
  - `src/shared/hooks/useColorScheme`: `useColorScheme(): 'light' | 'dark' | null | undefined`
  - `src/shared/hooks/useTheme`: `useTheme(): AppTheme`
  - `src/core/constants/app.ts`: `APP_NAME`, `MAX_CONTENT_WIDTH`, `HEADER_HEIGHT`
  - `src/core/providers/AppProviders.tsx`: `AppProviders({ children }: PropsWithChildren)`

- [ ] **Step 1: Create design tokens in `src/styles/tokens.ts` and move `src/global.css` to `src/styles/global.css`**

Define `Palette` (exact soft/clean light & dark hex tokens from spec §5.3: light canvas `#F6F7FB`, surface `#FFFFFF`, surfaceSubtle `#EEF1F6`, border `#E5E8F0`, text `#14171F`, textSecondary `#5D6679`, textMuted `#8A94A6`, accent `#4F6EF7`, accentTint `#EEF2FF`, plus semantic `success`/`warning`/`danger`; dark canvas `#0E1117`, surface `#161B22`, surfaceSubtle `#1E242E`, border `#2A313D`, text `#F0F3F8`, textSecondary `#9BA4B5`, textMuted `#6E7787`, accent `#6E89FF`, accentTint `#1D2540`, plus dark semantic colors), `Spacing` (`xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48`), `Radius` (`sm: 8, md: 12, lg: 16, xl: 20, full: 9999`), `TypographyScale`, `Fonts` (preserving platform font families from current `src/constants/theme.ts`), and `Shadows` (`none`, `sm`, `md` with subtle low-opacity shadow props). Copy `src/global.css` contents to `src/styles/global.css`.

- [ ] **Step 2: Create `src/styles/theme.ts` and `src/styles/index.ts`**

Import `'./global.css'` in `src/styles/theme.ts`. Export `lightTheme: AppTheme`, `darkTheme: AppTheme`, `themes: Record<ThemeMode, AppTheme>`, `ThemeColors`, `ThemeColor`, `AppTheme`, and `ThemeMode`. Re-export everything cleanly from `src/styles/index.ts`.

- [ ] **Step 3: Create `src/shared/hooks/` (`useColorScheme.ts`, `useColorScheme.web.ts`, `useTheme.ts`, `index.ts`)**

Migrate `src/hooks/use-color-scheme.ts` -> `src/shared/hooks/useColorScheme.ts` and `src/hooks/use-color-scheme.web.ts` -> `src/shared/hooks/useColorScheme.web.ts` (preserving `useSyncExternalStore` hydration-safe `'light'` fallback). Implement `useTheme(): AppTheme` in `src/shared/hooks/useTheme.ts` returning `themes[scheme === 'dark' ? 'dark' : 'light']`. Export all from `src/shared/hooks/index.ts`.

- [ ] **Step 4: Create `src/core/constants/app.ts`, `src/core/providers/AppProviders.tsx`, and empty boundary files**

`AppProviders` wraps `children` with `GestureHandlerRootView` (`style={{ flex: 1 }}`), `SafeAreaProvider`, and `ThemeProvider` from `'expo-router'` using `DarkTheme` / `DefaultTheme` synced to `useColorScheme()`. Create `src/shared/types/index.ts`, `src/shared/utils/index.ts`, `src/types/index.ts`, and `.gitkeep` in `src/services/`, `src/storage/`, `src/store/`.

- [ ] **Step 5: Verify TypeScript compilation**

Run: `npx tsc --noEmit`  
Expected: `EXIT:0` with zero errors.

---

### Task 2: Migrate Existing Components to `src/shared/components/<Name>/{index.tsx, styles.module.ts}`

**Files:**
- Create: `src/shared/components/ThemedText/index.tsx`
- Create: `src/shared/components/ThemedText/styles.module.ts`
- Create: `src/shared/components/ThemedView/index.tsx`
- Create: `src/shared/components/ThemedView/styles.module.ts`
- Create: `src/shared/components/Collapsible/index.tsx`
- Create: `src/shared/components/Collapsible/styles.module.ts`
- Create: `src/shared/components/ExternalLink/index.tsx`
- Create: `src/shared/components/ExternalLink/styles.module.ts`

**Interfaces:**
- Consumes: `useTheme`, `useColorScheme`, `AppTheme`, `ThemeColor`, `ThemeMode` from Task 1
- Produces:
  - `ThemedText({ style, type, themeColor, ...rest }: ThemedTextProps)` (`type?: 'default' | 'title' | 'subtitle' | 'heading' | 'small' | 'smallBold' | 'caption' | 'link' | 'linkPrimary' | 'code'`)
  - `ThemedView({ style, lightColor, darkColor, type, ...otherProps }: ThemedViewProps)` (`type?: ThemeColor`)
  - `Collapsible({ children, title }: PropsWithChildren<{ title: string }>)`
  - `ExternalLink({ href, ...rest }: ExternalLinkProps)`

- [ ] **Step 1: Migrate `ThemedText` (`src/shared/components/ThemedText/{index.tsx, styles.module.ts}`)**

Move logic from `src/components/themed-text.tsx`. Put variant styles and link/ink styles in `styles.module.ts` via `createStyles(theme: AppTheme) => StyleSheet.create(...)`, using `useMemo` in `index.tsx` and supporting `themeColor` (defaulting to `'text'`) and `type` (defaulting to `'default'`).

- [ ] **Step 2: Migrate `ThemedView` (`src/shared/components/ThemedView/{index.tsx, styles.module.ts}`)**

Move logic from `src/components/themed-view.tsx`. In `index.tsx`, resolve `lightColor` when `theme.mode === 'light'`, `darkColor` when `theme.mode === 'dark'`, and fall back to `theme.colors[type ?? 'background']`. Use `styles.module.ts` with `StyleSheet.create(...)` for base container layout.

- [ ] **Step 3: Migrate `Collapsible` (`src/shared/components/Collapsible/{index.tsx, styles.module.ts}`)**

Move logic from `src/components/ui/collapsible.tsx`, updating imports to `@/shared/components/ThemedText`, `@/shared/components/ThemedView`, and `@/shared/hooks`. Keep Reanimated `FadeIn.duration(200)` and `SymbolView` chevron rotation, moving styles into `createStyles(theme: AppTheme)` in `styles.module.ts` with soft rounded corners and `surfaceSubtle` header icon chip.

- [ ] **Step 4: Migrate `ExternalLink` (`src/shared/components/ExternalLink/{index.tsx, styles.module.ts}`)**

Move logic from `src/components/external-link.tsx`, pairing it with `styles.module.ts` (`StyleSheet.create({ link: {} })`) and preserving `openBrowserAsync` on native (`process.env.EXPO_OS !== 'web'`).

- [ ] **Step 5: Verify TypeScript compilation**

Run: `npx tsc --noEmit`  
Expected: `EXIT:0` with zero errors.

---

### Task 3: Soft & Clean UI Primitives & `ScreenLayout`

**Files:**
- Create: `src/shared/components/Button/index.tsx`, `styles.module.ts`
- Create: `src/shared/components/Card/index.tsx`, `styles.module.ts`
- Create: `src/shared/components/Input/index.tsx`, `styles.module.ts`
- Create: `src/shared/components/Badge/index.tsx`, `styles.module.ts`
- Create: `src/shared/components/Divider/index.tsx`, `styles.module.ts`
- Create: `src/shared/components/index.ts`
- Create: `src/layouts/ScreenLayout/index.tsx`, `styles.module.ts`
- Create: `src/layouts/index.ts`

**Interfaces:**
- Consumes: `AppTheme`, `useTheme`, `ThemedText`, `ThemedView`, `MAX_CONTENT_WIDTH`
- Produces:
  - `Button({ label, variant = 'primary', size = 'md', disabled = false, leftIcon, onPress, style }: ButtonProps)` (`variant`: `'primary' | 'secondary' | 'ghost'`, `size`: `'sm' | 'md' | 'lg'`)
  - `Card({ children, variant = 'elevated', padding = 'md', style }: CardProps)` (`variant`: `'elevated' | 'subtle' | 'outlined'`)
  - `Input({ label, error, leftSlot, rightSlot, style, ...textInputProps }: InputProps)`
  - `Badge({ label, tone = 'neutral', style }: BadgeProps)` (`tone`: `'neutral' | 'accent' | 'success' | 'warning'`)
  - `Divider({ spacing = 'md', style }: DividerProps)`
  - `ScreenLayout({ children, scrollable = true, padded = true, style, contentContainerStyle }: ScreenLayoutProps)`

- [ ] **Step 1: Build `Button` and `Badge` (`index.tsx` + `styles.module.ts`)**

Implement `Button` using `Pressable` with pressed feedback (`opacity: 0.85`), disabled state (`disabled={disabled}`, muted opacity `0.5`, blocks `onPress`), `primary`/`secondary`/`ghost` variants, and `sm`/`md`/`lg` sizes via `createStyles(theme)` in `styles.module.ts`. Implement pill-shaped `Badge` with soft tinted backgrounds (`accentTint`, `surfaceSubtle`, semantic tints).

- [ ] **Step 2: Build `Card` and `Divider` (`index.tsx` + `styles.module.ts`)**

Implement `Card` with soft rounded corners (`theme.radius.lg`), subtle hairline border (`theme.colors.border`), and optional gentle elevation (`theme.shadows.sm` for `elevated`). Implement `Divider` as a 1px hairline rule using `theme.colors.border`.

- [ ] **Step 3: Build `Input` (`index.tsx` + `styles.module.ts`)**

Implement `Input` with optional `label` (`ThemedText`), optional `leftSlot` / `rightSlot`, local `isFocused` UI state switching border color to `theme.colors.accent`, optional `error` caption in semantic danger color, and `placeholderTextColor={theme.colors.textMuted}`.

- [ ] **Step 4: Build `ScreenLayout` (`src/layouts/ScreenLayout/{index.tsx, styles.module.ts}` + `src/layouts/index.ts`) and `src/shared/components/index.ts`**

Implement `ScreenLayout` wrapping `SafeAreaView` (`react-native-safe-area-context`) with `theme.colors.background`, optional `ScrollView` (`keyboardShouldPersistTaps="handled"`), and inner centered container constrained to `MAX_CONTENT_WIDTH`. Export all shared components from `src/shared/components/index.ts`.

- [ ] **Step 5: Verify TypeScript compilation**

Run: `npx tsc --noEmit`  
Expected: `EXIT:0` with zero errors.

---

### Task 4: `HomeScreen` Feature, Thin Expo Router Routes & Legacy Cleanup

**Files:**
- Create: `src/features/home/types/index.ts`
- Create: `src/features/home/components/FeaturePreviewCard/index.tsx`
- Create: `src/features/home/components/FeaturePreviewCard/styles.module.ts`
- Create: `src/features/home/screens/HomeScreen/index.tsx`
- Create: `src/features/home/screens/HomeScreen/styles.module.ts`
- Create: `src/features/home/index.ts`
- Modify: `src/app/_layout.tsx`
- Modify: `src/app/index.tsx`
- Delete: `src/app/explore.tsx`, `src/components/` (all legacy files), `src/constants/`, `src/hooks/`, `src/global.css`

**Interfaces:**
- Consumes: `AppProviders`, `ScreenLayout`, `Badge`, `Button`, `Card`, `Collapsible`, `Divider`, `ExternalLink`, `Input`, `ThemedText`, `ThemedView`, `useTheme`, `APP_NAME`
- Produces:
  - `HomeScreen` exported from `@/features/home`
  - Thin `src/app/_layout.tsx` and `src/app/index.tsx`

- [ ] **Step 1: Create `src/features/home/` types, `FeaturePreviewCard`, and `HomeScreen`**

Define `FeatureSlotItem` in `src/features/home/types/index.ts`. Build `FeaturePreviewCard` (`index.tsx` + `styles.module.ts`) rendering a soft `Card` with icon chip (`SymbolView`), title, subtitle, and status `Badge`. Build `HomeScreen` (`index.tsx` + `styles.module.ts`) using `ScreenLayout`, header + theme `Badge`, visual search `Input` (local input text state only — no search filtering logic), SDK component showcase (`Button` variants, `Collapsible` architecture notes, `ExternalLink`), and clean visual module slots (`Drive`, `Notes`, `Peers`) ready for future features. Export `HomeScreen` from `src/features/home/index.ts`.

- [ ] **Step 2: Wire thin `src/app/_layout.tsx` and `src/app/index.tsx`**

Update `src/app/_layout.tsx` to wrap `<Stack screenOptions={{ headerShown: false }} />` inside `<AppProviders>`. Update `src/app/index.tsx` to simply render `<HomeScreen />` imported from `@/features/home`.

- [ ] **Step 3: Remove legacy template files and verify zero stale imports**

Delete `src/app/explore.tsx`, `src/components/`, `src/constants/`, `src/hooks/`, and `src/global.css`. Run `grep -rnE "@/components|@/constants|@/hooks|global\.css" src` and confirm zero matches.

- [ ] **Step 4: Run full verification suite**

Run:
- `npx tsc --noEmit` -> Expected: `EXIT:0`
- `CI=1 npx expo config --type public > /dev/null` -> Expected: `EXIT:0`
- `CI=1 npx expo export --platform android --output-dir /tmp/tempest-export-check && rm -rf /tmp/tempest-export-check` -> Expected: `EXIT:0`, Android bundle exported cleanly with zero unresolved modules or assets.

---

## Self-Review

1. **Spec coverage:**
   - Target directory tree (`src/app/`, `src/core/`, `src/features/home/`, `src/layouts/ScreenLayout/`, `src/shared/{components,hooks,types,utils}`, `src/styles/`, `src/services/`, `src/storage/`, `src/store/`, `src/types/`): covered across Tasks 1–4.
   - `ComponentName/index.tsx` + `styles.module.ts` with `StyleSheet.create` and no `styled-components`: enforced in Tasks 2, 3, and 4.
   - Soft, clean, modern light/dark visual system + zero business logic: covered in Tasks 1, 3, and 4.
   - Migration of existing reusable components (`ThemedText`, `ThemedView`, `Collapsible`, `ExternalLink`, `useColorScheme`, `useTheme`): covered in Tasks 1 and 2.
2. **Step scan:** Every step specifies exact files, exported interfaces, theme values, and verification commands without placeholder gaps or full implementation dumps.
3. **Type consistency:** `AppTheme`, `ThemeColor`, `useTheme`, `ThemedTextProps`, `ThemedViewProps`, `ScreenLayoutProps`, and `HomeScreen` names match across Tasks 1–4.
4. **Review Focus coverage:** Covered dark/light overrides (`ThemedView`), controlled/uncontrolled `Input`, disabled `Button`, web `useColorScheme` hydration fallback, and stale import grep check.
