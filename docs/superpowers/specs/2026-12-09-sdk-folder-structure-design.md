# Design: Feature-Based SDK Folder Structure & Soft/Clean Visual Foundation

**Date:** 2026-12-09  
**Project:** `tempest-react-native-sdk` (`tempest-native-sdk`)  
**Status:** Draft (pending builder check & user approval)

---

## 1. Intent & Why

`tempest-react-native-sdk` is a base starter SDK for React Native / Expo projects. Before implementing any product features (such as the user's future P2P Drive and self-hosted Notion-style organizer), the project needs:

1. A scalable, standardized **feature-based folder infrastructure** combining the strengths of `famachapp-pwa` (domain features, `core`, `layouts`, `storage`, `store`, `styles`), `pokedex` (`features/<domain>/{components,hooks,screens,services,store,types}`), and `iGetMobile-v2` (paired component + style files, `shared`, `services`), adapted cleanly to **Expo Router**.
2. A **component & styling convention** where every component lives in its own folder (`ComponentName/index.tsx` + `styles.module.ts`) using standard React Native `StyleSheet.create` — without `styled-components` or CSS-in-JS libraries.
3. A **visual-first foundation** that feels **soft, clean, easy to use, pleasant, and modern** (supporting both light and dark modes), implemented through design tokens, reusable UI primitives, and a clean visual starter screen with **zero business logic**.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Establish a clear, predictable `src/` folder layout compatible with Expo Router (`src/app/` strictly for routes and layouts).
- Enforce the `ComponentName/index.tsx` + `ComponentName/styles.module.ts` structure across `src/shared/components/`, `src/layouts/`, and `src/features/**/components/` + `src/features/**/screens/`.
- Define a cohesive **soft & clean** design token system in `src/styles/` (`tokens.ts`, `theme.ts`) supporting automatic light/dark mode via `useColorScheme`.
- Provide an initial set of clean, reusable UI primitives in `src/shared/components/` (`Button`, `Card`, `Input`, `Badge`, `Divider`) alongside migrated reusable components from the existing codebase (`ThemedText`, `ThemedView`, `Collapsible`, `ExternalLink`), plus `ScreenLayout` in `src/layouts/`.
- Replace the default Expo starter demo screens/widgets (`explore.tsx`, `animated-icon`, `web-badge`, `app-tabs`, `hint-row`) with a clean initial `HomeScreen` under `src/features/home/` wired from a thin `src/app/index.tsx` route.
- Create the structural directories for future SDK layers (`core/`, `features/`, `layouts/`, `shared/`, `styles/`, `services/`, `storage/`, `store/`, `types/`) cleanly without dead boilerplate.

### Non-Goals
- No business logic: no P2P networking, peer discovery, sync engines, file-system persistence, SQLite/storage drivers, authentication, or Notion block-editor logic.
- No state-management library installation (e.g. Zustand/Redux) or styling library installation (e.g. `styled-components`, NativeWind, Tamagui) in this phase.
- No multi-tab Drive/Notes/Peers product prototype yet — future product features will be added incrementally inside `src/features/` once the SDK base is in place.

### Anti-Goals
- **Do not** place non-route code (`providers`, `theme`, `components`, `hooks`) inside `src/app/` (every file in `src/app/` is treated as a route by Expo Router).
- **Do not** use `styled-components` or inline style objects scattered throughout JSX; styles belong in `styles.module.ts` via `StyleSheet.create`.
- **Do not** populate `services/`, `storage/`, `store/`, or unbuilt feature folders with speculative mock implementations or dead abstractions.

---

## 3. Constraints

- **Platform & Runtime:** Expo SDK 58 (`expo ~58.1.2`), Expo Router (`expo-router ~58.0.35`, `main: expo-router/entry`), React `19.3.0` with React Compiler enabled (`experiments.reactCompiler: true`), React Native `0.88.2`, TypeScript `~6.0.3` in `strict: true` mode.
- **Routing:** `src/app/` is the Expo Router root. `_layout.tsx` and route files (`index.tsx`, etc.) must stay thin and delegate UI rendering to `src/features/` and providers to `src/core/`.
- **Assets & Config:** `app.json` points to `./src/assets/...` for app icon, adaptive icons, splash screen, and favicon. Existing app/splash icons in `src/assets/` must stay valid; `tsconfig.json` aliases `@/*` to `./src/*` and `@/assets/*` to `./src/assets/*`.
- **Theme-aware `styles.module.ts`:** Because React Native `StyleSheet.create` is static while the app supports light and dark modes (`userInterfaceStyle: "automatic"` in `app.json`), `styles.module.ts` files should either:
  - Export static `styles = StyleSheet.create(...)` for layout/structure and apply dynamic theme colors from `useTheme()` cleanly, **or**
  - Export a `createStyles = (theme: AppTheme) => StyleSheet.create(...)` factory consumed with `useMemo` in `index.tsx`.
  Both use pure `StyleSheet.create`; the builder should pick one consistent pattern (preferring `createStyles(theme)` for theme-dependent components and static `styles` where theme colors aren't needed, or `createStyles` uniformly).
- **Component Size Primitive (Max 150 Lines):** Every component and screen `index.tsx` (in `src/shared/components/`, `src/layouts/`, and `src/features/*/{components,screens}/`) MUST have at most **150 lines**. If a component grows past 150 lines, split its visual sections into focused child components and extract stateful/derived logic into a dedicated hook.
- **Verification:** `npx tsc --noEmit` and `CI=1 npx expo export --platform android` must succeed with zero errors after all structural and visual changes.

---

## 4. Approaches Considered

1. **Approach 1 (Selected): Feature-Based Hybrid (`famachapp-pwa` + `pokedex`) + `iGetMobile-v2` Component/Style Pattern**
   - Keeps `src/app/` thin for Expo Router, organizes product domains in `src/features/`, puts reusable design system + hooks + utils in `src/shared/`, centralizes tokens in `src/styles/`, and reserves `core/`, `layouts/`, `services/`, `storage/`, `store/`, `types/`.
   - **Tradeoff:** Slightly more top-level folders in `src/` upfront, in exchange for a clean boundary between routing, design system, features, and future SDK infrastructure.
2. **Approach 2: Flat Technical Layers (`iGetMobile-v2` style)**
   - Groups all screens in `src/screens/` and all components in `src/shared/components/` without `src/features/`.
   - **Tradeoff:** Simpler initially, but causes components/hooks from distinct domains (e.g. Drive vs. Notes vs. Peers) to mix as the app grows.
3. **Approach 3: Minimal Visual-Only (`src/screens/` + `src/components/` only)**
   - Defers `features/`, `core/`, `services/`, `storage/`, `store/` until business logic begins.
   - **Tradeoff:** Fewer folders now, but requires moving files later and misses the requested SDK structure from `famachapp-pwa`/`pokedex`/`iGetMobile-v2`.

---

## 5. Architecture & Visual Design (Decided)

### 5.1 Target Directory Structure

```text
src/
├── app/                              # Expo Router ONLY (thin route wrappers + layouts)
│   ├── _layout.tsx                   # Mounts AppProviders + root Stack
│   └── index.tsx                     # Renders HomeScreen from @/features/home
├── assets/                           # App icons, splash screen, images, fonts
│   ├── expo.icon/
│   └── images/
├── core/                             # App-wide infrastructure & configuration
│   ├── constants/
│   │   └── app.ts                    # App metadata / layout constants
│   └── providers/
│       └── AppProviders.tsx          # ThemeProvider, SafeAreaProvider, GestureHandlerRootView
├── features/                         # Domain-driven feature modules
│   └── home/                         # Initial visual SDK shell feature
│       ├── components/
│       │   └── FeaturePreviewCard/
│       │       ├── index.tsx
│       │       └── styles.module.ts
│       ├── screens/
│       │   └── HomeScreen/
│       │       ├── index.tsx
│       │       └── styles.module.ts
│       ├── types/
│       │   └── index.ts
│       └── index.ts                  # Public feature exports (HomeScreen)
├── layouts/                          # Shared structural page layouts
│   └── ScreenLayout/
│       ├── index.tsx
│       └── styles.module.ts
├── shared/                           # Reusable UI kit, hooks, utilities, shared types
│   ├── components/                   # Each component in PascalCase folder
│   │   ├── Badge/
│   │   │   ├── index.tsx
│   │   │   └── styles.module.ts
│   │   ├── Button/
│   │   │   ├── index.tsx
│   │   │   └── styles.module.ts
│   │   ├── Card/
│   │   │   ├── index.tsx
│   │   │   └── styles.module.ts
│   │   ├── Collapsible/
│   │   │   ├── index.tsx
│   │   │   └── styles.module.ts
│   │   ├── Divider/
│   │   │   ├── index.tsx
│   │   │   └── styles.module.ts
│   │   ├── ExternalLink/
│   │   │   ├── index.tsx
│   │   │   └── styles.module.ts
│   │   ├── Input/
│   │   │   ├── index.tsx
│   │   │   └── styles.module.ts
│   │   ├── ThemedText/
│   │   │   ├── index.tsx
│   │   │   └── styles.module.ts
│   │   └── ThemedView/
│   │       ├── index.tsx
│   │       └── styles.module.ts
│   ├── hooks/
│   │   ├── useColorScheme.ts
│   │   ├── useColorScheme.web.ts
│   │   └── useTheme.ts
│   ├── types/
│   │   └── index.ts
│   └── utils/
│       └── index.ts
├── services/                         # Future external/P2P/API adapters (empty boundary)
├── storage/                          # Future local persistence/cache adapters (empty boundary)
├── store/                            # Future global state stores (empty boundary)
├── styles/                           # Design tokens, light/dark themes, typography & spacing
│   ├── global.css                    # Web CSS font variables (moved from src/global.css)
│   ├── theme.ts                      # Semantic light/dark theme objects & AppTheme type
│   ├── tokens.ts                     # Raw palette, spacing, radius, typography, shadow tokens
│   └── index.ts
└── types/                            # Global app-wide TypeScript declarations
    └── index.ts
```

*Note on empty boundary folders (`services/`, `storage/`, `store/`):* To ensure Git tracks the SDK infrastructure without introducing dead code, place a minimal `README.md` or `.gitkeep` inside `src/services/`, `src/storage/`, and `src/store/` (and keep `src/shared/utils/index.ts`, `src/shared/types/index.ts`, `src/types/index.ts` as minimal valid TypeScript modules exporting nothing or base utility types).

*Note on future feature convention:* When product features (such as `drive`, `notes`, `peers`, `settings`) are added later, each will follow the same structure under `src/features/<feature-name>/` (`components/`, `screens/`, `hooks/`, `services/`, `store/`, `types/`, `index.ts`).

### 5.2 Component & Styling Convention

- Every component and screen component resides in a PascalCase directory (`Button/`, `HomeScreen/`, `ScreenLayout/`).
- Each directory contains:
  - `index.tsx` — exports the component as a named export matching the folder name (e.g. `export function Button(...)`), strictly capped at **150 lines maximum** (extract subcomponents or hooks before exceeding this limit).
  - `styles.module.ts` — imports `StyleSheet` from `'react-native'` and tokens/types from `'@/styles'`, defining styles exclusively with `StyleSheet.create(...)`.
- Existing `src/components/` (`themed-text.tsx`, `themed-view.tsx`, `ui/collapsible.tsx`, `external-link.tsx`), `src/constants/`, `src/hooks/`, and `src/global.css` are migrated into the new structure, while Expo starter demo files (`src/app/explore.tsx`, `animated-icon.*`, `web-badge.tsx`, `app-tabs.*`, `hint-row.tsx`) are removed so no orphaned files remain at the old locations.

### 5.3 Visual Direction ("Soft, Clean, Easy to Use, Modern")

- **Palette & Surfaces:**
  - **Light mode:** Soft cool-neutral canvas (`#F6F7FB`), crisp elevated cards (`#FFFFFF`), subtle secondary surface (`#EEF1F6`), hairline borders (`#E5E8F0`), high-legibility ink (`#14171F`), muted slate secondary text (`#5D6679`), soft indigo-blue primary accent (`#4F6EF7`) with soft tint (`#EEF2FF`), plus gentle semantic accents (mint/emerald for synced/ready, amber for pending, coral for error).
  - **Dark mode:** Deep soft slate-charcoal canvas (`#0E1117`), elevated surface (`#161B22`), secondary surface (`#1E242E`), subtle border (`#2A313D`), soft white ink (`#F0F3F8`), muted secondary (`#9BA4B5`), luminous soft indigo accent (`#6E89FF`) with dark tint (`#1D2540`).
- **Shape, Spacing & Elevation:**
  - Generous whitespace (`4, 8, 12, 16, 20, 24, 32, 48` spacing scale).
  - Soft rounded corners (`8` inputs/badges, `14` buttons, `16–20` cards, `9999` pills).
  - Subtle elevation (low-opacity soft shadows on iOS/web and light `elevation` on Android, paired with hairline borders so surfaces stay crisp in both light and dark modes).
- **Initial `HomeScreen` Visual Shell:**
  - Uses `ScreenLayout` (safe-area aware, scrollable, centered max-width for larger screens/web).
  - Clean header showing the SDK title (`Tempest SDK`), a subtle status `Badge` (`Visual Foundation` / theme mode indicator), and a theme-friendly visual search `Input` (purely visual/local UI state — no search business logic).
  - Soft showcase section displaying the base UI primitives (`Card`, `ThemedText`, `ThemedView`, `Button` variants, `Badge`, `Divider`, `Collapsible`, `ExternalLink`) and clean visual placeholder cards showing how feature modules (`Drive`, `Notes`, `Peers`) will plug into `src/features/` without implementing their logic yet.

---

## 6. Left to the Builder

- Exact prop interfaces and variants for each primitive in `src/shared/components/` (`Button` variants like `primary` | `secondary` | `ghost`, sizes, `Card` padding/elevation props, `Typography` variants, etc.), kept minimal and idiomatic for React Native + TypeScript strict mode.
- Exact visual spacing/font sizes within the defined token ranges.
- Whether to include a convenience barrel `src/shared/components/index.ts` in addition to folder imports (`@/shared/components/Button`).
- Deciding whether to remove the unused Expo template demo images in `src/assets/images/` (`expo-badge*.png`, `expo-logo.png`, `logo-glow.png`, `react-logo*.png`, `tutorial-web.png`, `tabIcons/`) or leave `src/assets/images/` untouched while keeping all `app.json` icon/splash assets intact.
- Updating `src/app/_layout.tsx` to wrap `AppProviders` around `<Stack screenOptions={{ headerShown: false }} />` (or minimal clean header config) and verifying React Navigation theme sync + `tsc` + Android `expo export`.
