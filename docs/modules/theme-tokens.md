# Tema e tokens

Esta é a referência da **entrada raiz** do pacote: os tokens de design, o tema claro/escuro,
o gerador de tema a partir da cor da marca, os utilitários de cor, os providers e as
preferências persistidas. Tudo vem de:

```tsx
import { createTheme, Spacing, useStyles, useThemeMode } from 'tempest-react-native-sdk';
```

A raiz não pede peer nova além das obrigatórias. Duas peers **opcionais** melhoram o
`AppProviders` no Android (cor da barra de navegação e do fundo da janela seguem o tema):

```bash
npx expo install expo-navigation-bar expo-system-ui
```

!!! tip "Primeiro o tutorial"
    O passo a passo — cor da marca no `AppProviders`, `useStyles`, botão de trocar de modo,
    aba de ajustes e chave de storage própria — está em [Tema](../tutorial/theme.md) e em
    [Preferências e storage](../tutorial/preferences.md). Esta página não repete aquilo: ela
    lista **cada símbolo**, seus valores e seus contratos.

## O mapa da entrada raiz

| Grupo | Símbolos |
| --- | --- |
| Tema | `AppTheme`, `lightTheme`, `darkTheme`, `themes`, `createTheme`, `ThemeOverrides`, `CreateThemeOptions`, `GeneratedTheme` |
| Presets | `themePresets`, `getThemePreset`, `ThemePresetName`, `RADIUS_PRESETS`, `themeContrast` |
| Tokens | `Palette`, `Spacing`, `Radius`, `TypographyScale`, `Fonts`, `Shadows` |
| Escalas | `SpaceScale`, `ZIndex`, `Breakpoints`, `FocusRing`, `Motion` |
| Cor | `createColorScale`, `contrastRatio`, `readableForeground`, `relativeLuminance`, `hexToRgb`, `rgbToHex`, `hexToOklch`, `oklchToHex`, `hexToRgbaString` |
| Hooks | `useTheme`, `useThemeMode`, `useStyles`, `useColorScheme`, `ThemeModeContext` |
| Providers | `AppProviders`, `TempestProvider`, `ThemeScope`, `createNavigationTheme` |
| Preferências | `UserPreferencesProvider`, `useUserPreferences`, `UserPreferencesContext`, `DEFAULT_USER_PROFILE` |
| Storage | `createExpoStorage`, `createMemoryStorage`, `createStorageKey`, `STORAGE_KEYS`, `StorageAdapter`, `StorageKey` |

!!! info "Diferença do web"
    O web entrega tokens como variáveis CSS (`--tempest-*`) e folhas de estilo. React
    Native não tem CSS: aqui os mesmos tokens são **objetos TypeScript** que você espalha
    num `StyleSheet`, e o tema resolvido chega pelo contexto (`useTheme`). Não há
    `data-tempest-theme`, `color-scheme`, script anti-flash nem `utilities.css`.

## `AppTheme`: o tema resolvido

`useTheme()` devolve um `AppTheme` — um objeto por esquema (claro ou escuro):

| Campo | Tipo | Conteúdo |
| --- | --- | --- |
| `mode` | `ThemeMode` (`'light' \| 'dark'`) | O esquema deste tema. |
| `colors` | `ThemeColors` | Todos os tokens de cor (nativos + nomes do web). |
| `spacing` | `ThemeSpacing` | Escala `Spacing` (ou a sobrescrita). |
| `radius` | `ThemeRadius` | Escala `Radius` (ou a sobrescrita). |
| `typography` | `typeof TypographyScale` | Estilos de texto prontos. |
| `fonts` | `typeof Fonts` | Famílias por plataforma. |
| `shadows` | `typeof Shadows` | Elevações prontas. |
| `chart` | `readonly string[]` | Ciclo de cores das séries de gráfico. |

`lightTheme` e `darkTheme` são os temas base, e `themes` é `{ light, dark }`. Três tipos
cuidam do modo:

| Tipo | Valores | Uso |
| --- | --- | --- |
| `ThemeMode` | `'light' \| 'dark'` | O esquema aplicado. |
| `ResolvedTheme` | `'light' \| 'dark'` | Mesmo que `ThemeMode`; nome do web. |
| `ThemePreference` | `'light' \| 'dark' \| 'system'` | A escolha do usuário. |

!!! info "Diferença do web"
    No web `ThemeMode` inclui `'system'`. Aqui a união com `'system'` é `ThemePreference`,
    e `ThemeMode` é o esquema já resolvido.

## `theme.colors`

### Tokens nativos

São as chaves de `Palette.light` / `Palette.dark`:

| Token | Claro | Escuro | Uso |
| --- | --- | --- | --- |
| `background` | `#F6F7FB` | `#0E1117` | Fundo da tela. |
| `surface` | `#FFFFFF` | `#161B22` | Card, sheet. |
| `surfaceSubtle` | `#EEF1F6` | `#1E242E` | Superfície rebaixada, trilho. |
| `border` | `#E5E8F0` | `#2A313D` | Bordas e divisores. |
| `text` | `#14171F` | `#F0F3F8` | Texto principal. |
| `textSecondary` | `#5D6679` | `#9BA4B5` | Texto secundário. |
| `textMuted` | `#8A94A6` | `#6E7787` | Placeholder, legenda. |
| `accent` | `#4F6EF7` | `#6E89FF` | Cor da marca. |
| `accentTint` | `#EEF2FF` | `#1D2540` | Fundo suave da marca. |
| `accentText` | `#FFFFFF` | `#FFFFFF` | Tinta clara da marca. Texto sobre um preenchimento cheio usa `primaryOnSolid` sobre `primarySolid` (ver abaixo). |
| `success` / `successTint` | `#15803D` / `#ECFDF3` | `#4ADE80` / `#132A1E` | Sucesso. |
| `warning` / `warningTint` | `#B45309` / `#FEF7EC` | `#FBBF24` / `#2B2112` | Aviso. |
| `danger` / `dangerTint` | `#DC2626` / `#FEF2F2` | `#F87171` / `#2D1719` | Erro, destrutivo. |

### Nomes do web (`TempestColorTokens`)

Os tokens `--tempest-*` do `tempest-react-sdk`, em camelCase, também estão em
`theme.colors`. Alguns são **aliases** de um token nativo e sempre têm o mesmo valor:

| Alias web | Token nativo |
| --- | --- |
| `bg` | `background` |
| `surface2` | `surfaceSubtle` |
| `textSubtle` | `textMuted` |
| `primary` | `accent` |
| `primarySoft` | `accentTint` |
| `primaryForeground`, `textOnPrimary` | `accentText` |
| `successBg` / `warningBg` / `dangerBg` | `successTint` / `warningTint` / `dangerTint` |
| `infoBg` | `infoTint` |
| `chartGrid` | `border` (só de ida) |
| `chartAxis` | `textMuted` (só de ida) |

Os demais são derivados:

| Família | Tokens |
| --- | --- |
| Neutros | `surface3`, `borderStrong`, `neutralSolid`, `neutralOnSolid` |
| Marca | `primaryHover`, `primaryActive`, `primarySoftHover`, `primaryOnSoft`, `primarySolid`, `primaryOnSolid`, `focusRingColor`, `selectedIndicator` |
| Status (`success`, `warning`, `danger`, `info`) | `<status>Fg`, `<status>Bg`, `<status>Border`, `<status>Solid`, `<status>OnSolid`, mais `info`, `infoTint` e `dangerHover` |
| Gráficos | `chart1` … `chart8`, `chartGrid`, `chartAxis` |

`ThemeColor` é a união de todas essas chaves (`keyof ThemeColors`) — útil para uma prop que
recebe o nome de um token.

### Preenchimento sólido com texto em cima

Quando um componente pinta texto ou ícone **sobre** uma cor cheia, ele usa um par
sólido/texto, nunca `accent` + `accentText` ou `danger` + branco:

| Par | Onde aparece | Claro | Escuro |
| --- | --- | --- | --- |
| `primarySolid` / `primaryOnSolid` | `Button` `primary`, `FloatingActionButton`, `Badge` `primary` sólido, página atual da `Pagination`, dia selecionado dos calendários, `Checkbox` marcado, `AppBar` `primary` | `#3951d5` / branco (6,34:1) | `#6e89ff` / `#1f0606` (6,15:1) |
| `dangerSolid` / `dangerOnSolid` | `Button` `danger`, `Badge` e `Alert` `danger` sólidos, badges da `BottomNavigation` e `NavigationRail`, botão de parar do `AudioRecorder`, marcador `danger` da `Timeline`, destino do `LiveRouteMap` | `#b31418` / branco (6,93:1) | `#f87171` / `#1f0606` (6,98:1) |
| `<status>Solid` / `<status>OnSolid` | `Badge` e `Alert` sólidos, marcadores da `Timeline`, parada do `LiveRouteMap` (`info`), faixa do `Toast` | `success` `#09682f` / branco (6,92:1) | `success` `#4ade80` / `#1f0606` (11,09:1) |
| `neutralSolid` / `neutralOnSolid` | `Badge` e `Alert` `neutral` sólidos, contador do `LiveRouteMap` | `#344054` / branco (10,46:1) | `#344054` / branco (10,46:1) |

O `primarySolid` vem da rampa da marca: começa no passo 600 (claro) ou 500 (escuro), como
os `<status>Solid`, e anda pela rampa até a tinta legível passar 4,5:1 (WCAG AA). A tinta
(`primaryOnSolid`) é branco ou o quase-preto `#1f0606` (`ON_SOLID_INK`), o que medir mais
contraste. `createTheme(mode, { primary })` e os `themePresets` derivam o par do mesmo
jeito, então uma marca clara (amarelo, ciano) ganha tinta escura sozinha.

`accent`, `accentText` e `danger` **não mudaram**: continuam sendo a cor da marca e do
erro para texto, borda e ícone soltos.

!!! info "Diferença do web"
    O web pinta o botão primário em `--tempest-primary` e troca o
    `--tempest-primary-foreground` para tinta escura no tema escuro. O `accent` nativo
    padrão (`#4F6EF7`) só dá 4,28:1 com branco no claro, por isso o par sólido é um token
    à parte (`primarySolid` / `primaryOnSolid`). O `dangerSolid` / `dangerOnSolid` tem o
    mesmo nome e papel do `--tempest-danger-solid` / `--tempest-danger-on-solid`.

!!! warning "Override nativo de `accent`"
    `createTheme(mode, { colors: { accent } })` não recalcula `primarySolid` /
    `primaryOnSolid` (como não recalcula `primaryHover`). Para uma marca nova, passe
    `{ primary }`, que deriva a família inteira; ou sobrescreva o par junto.

O `neutralSolid` é o `--tempest-gray-700` do web: a rampa cinza do web não inverte no
escuro, então o valor padrão é o mesmo nos dois esquemas. `createTheme(mode, { gray })`
troca o par pelo passo 700 da rampa nova, com a tinta medida.

### Texto sobre tint e contorno

Texto na cor de um tom sobre o próprio tint (ou sobre a página, no `outline`) também mede
4,5:1. A cor base nem sempre chega lá (`accent` sobre `accentTint` dá 3,83:1 no claro,
`danger` sobre `dangerTint` 4,41:1), então `Badge`, `Tag`, `Alert` e `Banner` pintam o
texto com a tinta legível do tom, como o web:

| Tom | Texto (`soft` e `outline`) | Claro | Escuro |
| --- | --- | --- | --- |
| `primary` | `primaryOnSoft` sobre `accentTint` | `#3951d5` (5,67:1) | `#a9bcfb` (8,11:1) |
| `success` / `warning` / `danger` / `info` | `<status>Fg` sobre `<status>Tint` | `danger` `#680508` (11,90:1) | `danger` `#feada9` (9,43:1) |
| `neutral` | `textSecondary` sobre `surfaceSubtle` | 5,09:1 | 6,21:1 |

A borda do `outline` continua na cor base do tom (`accent`, `danger`…). O tom `info` usa a
família `info*` (antes, `accent`).

!!! warning "`textMuted` não é o `--tempest-text-muted`"
    O `textMuted` nativo é anterior ao alinhamento com o web e corresponde ao
    `--tempest-text-subtle`. O papel do `--tempest-text-muted` do web é o `textSecondary`
    nativo.

## `createTheme`

Duas assinaturas:

```tsx
import { createTheme, themePresets, type AppTheme } from 'tempest-react-native-sdk';

const dark: AppTheme = createTheme('dark', { primary: '#7c3aed', radius: 'lg' });
const light: AppTheme = createTheme('light', { colors: { accent: '#0f766e' }, spacing: { lg: 20 } });
const both = createTheme({ ...themePresets.emerald, radius: 'full' });
```

- `createTheme(mode, overrides?)` devolve **um** `AppTheme`. Sem `overrides`, devolve o
  objeto base compartilhado (`themes[mode]`).
- `createTheme(options?)` é o formato do web: devolve `GeneratedTheme` (`{ light, dark }`).

`overrides` aceita dois formatos, juntos ou separados. As opções do web são aplicadas
primeiro e os tokens nativos vencem.

### Formato web: `CreateThemeOptions`

| Opção | Tipo | O que gera |
| --- | --- | --- |
| `primary` | `string` (hex) | A família inteira da marca (`primary*`, `primarySolid` / `primaryOnSolid`, `focusRingColor`, `selectedIndicator`) com contraste medido contra as superfícies. |
| `gray` | `string` (hex) | A rampa de neutros: fundo, superfícies, bordas e textos. |
| `success` / `warning` / `danger` / `info` | `string` (hex) | A família do status (`Fg`, `Bg`, `Border`, `Solid`, `OnSolid`). |
| `chart` | `string[]` | `theme.chart` e `chart1`…`chart8` (repete em ciclo se tiver menos de 8). |
| `radius` | `ThemeRadiusPreset \| Partial<Record<ThemeRadiusStep, string \| number>>` | Preset ou passos avulsos (`8`, `"8px"`, `"0.5rem"` a 16 dp por rem). |
| `focusRingAlpha` | `number` | Anel de foco translúcido (avisa em dev quando `< 1`). |

!!! info "Diferença do web"
    `selector`, `darkSelector`, `inverse` e `inverseSelector` não existem: são de CSS. E em
    vez de mapas de variáveis CSS, o resultado é um `AppTheme` por esquema.

### Formato nativo: `ThemeOverrides`

| Campo | Tipo | Efeito |
| --- | --- | --- |
| `colors` | `Partial<ThemeColors>` | Sobrescreve tokens exatos. |
| `spacing` | `Partial<ThemeSpacing>` | Sobrescreve passos de `Spacing`. |
| `radius` | `Partial<ThemeRadius>` | Sobrescreve passos de `Radius`. |

Regras do merge de cor:

- Aliases ficam sincronizados nos dois sentidos (`primary` ↔ `accent`, `bg` ↔
  `background`…), a menos que você sobrescreva os dois lados.
- `chartGrid` e `chartAxis` são de ida: acompanham `border` e `textMuted`, mas mudar a cor
  do gráfico não muda bordas nem textos.
- Sobrescrever um token **não** regenera os derivados (`primaryHover` continua o antigo).
  Para a rampa inteira, use a opção `primary` do formato web.

### `RADIUS_PRESETS`

`radius: 'lg'` aplica estes passos (dp); `full` deixa `md` em diante em pílula:

| Preset | `xs` | `sm` | `md` | `lg` | `xl` | `2xl` |
| --- | --- | --- | --- | --- | --- | --- |
| `none` | 0 | 0 | 0 | 0 | 0 | 0 |
| `sm` | 1 | 2 | 4 | 6 | 8 | 12 |
| `md` | 2 | 4 | 8 | 12 | 16 | 24 |
| `lg` | 4 | 6 | 12 | 16 | 22 | 32 |
| `xl` | 6 | 10 | 16 | 24 | 32 | 44 |
| `full` | 4 | 8 | 9999 | 9999 | 9999 | 9999 |

### Presets prontos

`themePresets` traz seis descrições de marca (`tempest`, `violet`, `emerald`, `rose`,
`slate`, `amber`), cada uma um `CreateThemeOptions` comum — espalhe e ajuste um campo:

```tsx
import { Stack } from 'expo-router';

import { AppProviders, themePresets, type ThemePresetName } from 'tempest-react-native-sdk';

const BRAND: ThemePresetName = 'violet';
const THEME = {
  defaultTheme: 'system' as const,
  themeOverrides: { light: themePresets[BRAND], dark: themePresets[BRAND] },
};

export function RootLayout() {
  return (
    <AppProviders theme={THEME}>
      <Stack screenOptions={{ headerShown: false }} />
    </AppProviders>
  );
}
```

`getThemePreset(name)` faz o lookup por uma `string` qualquer (vinda do storage ou de um deep
link) e devolve `undefined` para nome desconhecido, em vez de quebrar o boot.

!!! note "`tempest` não é o padrão nativo"
    O preset `tempest` repete a marca do **web** (`#0066ff`), que difere da paleta nativa
    embutida (`#4F6EF7`). Use-o para casar com um app web, não para "voltar ao padrão".

### Auditando o contraste da marca

`themeContrast({ primary })` devolve a razão de contraste entre o texto gerado e a cor da
marca (ou `null` sem `primary`). Bom para um teste que garante AA:

```tsx
import { themeContrast } from 'tempest-react-native-sdk';

const ratio = themeContrast({ primary: '#facc15' });
const passesAA = ratio !== null && ratio >= 4.5;
```

`THEME_STATUSES` é `['success', 'warning', 'danger', 'info']`, na ordem em que as famílias
são geradas.

## Tokens estáticos

Os tokens também são exportados como constantes, para uso **fora do React** (splash, um
estilo de módulo, um teste). Dentro de componentes prefira `theme.*`, que respeita os
overrides.

```tsx
import { StyleSheet } from 'react-native';

import { Fonts, Palette, Radius, Shadows, Spacing, TypographyScale } from 'tempest-react-native-sdk';

export const staticStyles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: Palette.light.accent,
    padding: Spacing.xl,
    borderRadius: Radius.lg,
    ...Shadows.md,
  },
  title: { ...TypographyScale.title, fontFamily: Fonts?.rounded, color: Palette.light.accentText },
});
```

### `Spacing` e `Radius` (dp)

| Token | `xs` | `sm` | `md` | `lg` | `xl` | `xxl` | `xxxl` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Spacing` | 4 | 8 | 12 | 16 | 24 | 32 | 48 |

| Token | `xs` | `sm` | `md` | `lg` | `xl` | `2xl` | `full` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Radius` | 4 | 8 | 12 | 16 | 20 | 28 | 9999 |

### `TypographyScale`

| Estilo | `fontSize` | `lineHeight` | `fontWeight` |
| --- | --- | --- | --- |
| `caption` | 12 | 16 | `500` |
| `small` | 14 | 20 | `400` |
| `smallBold` | 14 | 20 | `600` |
| `default` | 16 | 24 | `400` |
| `heading` | 18 | 26 | `600` |
| `subtitle` | 24 | 32 | `600` |
| `title` | 32 | 40 | `700` |

### `Fonts`

`Platform.select` com quatro famílias (`sans`, `serif`, `rounded`, `mono`): fontes do
sistema no iOS (`system-ui`, `ui-serif`, `ui-rounded`, `ui-monospace`), `normal` / `serif` /
`monospace` no Android e variáveis CSS no web.

!!! warning "`Fonts` pode ser `undefined` no tipo"
    Como vem de `Platform.select`, o tipo inclui `undefined`: acesse com `Fonts?.sans`.

### `Shadows`

`none`, `xs`, `sm`, `md`, `lg`, `xl`. Cada uma traz `shadowColor`, `shadowOffset`,
`shadowOpacity`, `shadowRadius` (iOS/web) **e** `elevation` (Android) — espalhe no estilo e
as duas plataformas recebem sombra. O `--tempest-shadow-inner` (inset) do web não tem
equivalente nativo.

## Escalas

Portadas das variáveis CSS do web, em dp:

| Constante | Valores |
| --- | --- |
| `SpaceScale` | `0`: 0 · `1`: 4 · `2`: 8 · `3`: 12 · `4`: 16 · `5`: 20 · `6`: 24 · `7`: 28 · `8`: 32 · `10`: 40 · `12`: 48 · `16`: 64 · `20`: 80 · `24`: 96 |
| `ZIndex` | `base` 0 · `raised` 10 · `dropdown` 1000 · `sticky` 1020 · `overlay` 1050 · `modal` 1100 · `popover` 1150 · `toast` 1200 · `tooltip` 1300 |
| `Breakpoints` | `xs` 480 · `sm` 640 · `md` 768 · `lg` 1024 · `xl` 1280 · `2xl` 1536 |
| `FocusRing` | `width` 3 · `offset` 2 (a cor é `theme.colors.focusRingColor`) |
| `Motion.duration` | `instant` 0 · `fast` 120 · `base` 180 · `slow` 280 · `slower` 420 (ms) |
| `Motion.easing` | `linear`, `in`, `out`, `inOut`, `emphasized`, `bounce` — pontos de controle de `cubic-bezier` |

Não existe media query no React Native: compare `Breakpoints` com a largura da janela.

```tsx
import type { ReactNode } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { Breakpoints, SpaceScale } from 'tempest-react-native-sdk';

export function ResponsiveGrid({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const columns = width >= Breakpoints.lg ? 3 : width >= Breakpoints.sm ? 2 : 1;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SpaceScale[4] }}>
      <Text>{columns}</Text>
      {children}
    </View>
  );
}
```

`Motion.easing` foi feito para `Easing.bezier(...curva)`, tanto do React Native quanto do
Reanimated:

```tsx
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing } from 'react-native';

import { Motion } from 'tempest-react-native-sdk';

export function FadeIn({ children }: { children: ReactNode }) {
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: Motion.duration.base,
      easing: Easing.bezier(...Motion.easing.out),
      useNativeDriver: true,
    }).start();
  }, [opacity]);
  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}
```

!!! tip "Movimento reduzido"
    `Motion` não embute a preferência de movimento reduzido. Combine as durações com
    `usePrefersReducedMotion` de `tempest-react-native-sdk/hooks`.

!!! warning "`ZIndex` no Android"
    O Android também ordena irmãos por `elevation`. Uma camada elevada pode precisar de uma
    `elevation` compatível além do `zIndex`.

## Utilitários de cor

As mesmas contas que o `createTheme` usa, avulsas. Todas recebem hex.

| Função | Retorno | O que faz |
| --- | --- | --- |
| `createColorScale(hex, mode, options?)` | `Record<ScaleStep, string>` | Rampa de 10 passos (`50`…`900`) em OKLCH. No `'dark'` a rampa é invertida. `options`: `anchor` (padrão `true`, prende o `500` na cor dada) e `neutral` (padrão `false`, curva de neutros). |
| `contrastRatio(a, b)` | `number` | Contraste WCAG 2.x, de 1 a 21. |
| `relativeLuminance(hex)` | `number` | Luminância relativa WCAG, 0 a 1. |
| `readableForeground(bg, light?, dark?)` | `string` | O candidato com mais contraste sobre `bg` (padrões `#ffffff` e `#101828`). |
| `hexToRgb(hex)` | `{ r, g, b }` | Canais sRGB de 0 a 1. Aceita `#abc`, `#abcd`, `#aabbcc`, `#aabbccdd` (alfa ignorado). **Lança `Error`** para hex inválido. |
| `rgbToHex(r, g, b)` | `string` | Canais 0–1 (com clamp) para `#rrggbb`. |
| `hexToOklch(hex)` / `oklchToHex(oklch)` | `Oklch` / `string` | Conversão OKLCH; a volta reduz croma até caber no sRGB. |
| `hexToRgbaString(hex, alpha)` | `string` | `rgb(r g b / alpha)`, aceito pelo parser de cor do RN em Android, iOS e web. |

```tsx
import { Text, View } from 'react-native';

import { contrastRatio, Radius, readableForeground } from 'tempest-react-native-sdk';

export function BrandBadge({ background }: { background: string }) {
  const color = readableForeground(background);
  const passes = contrastRatio(background, color) >= 4.5;
  return (
    <View style={{ backgroundColor: background, padding: 8, borderRadius: Radius.full }}>
      <Text style={{ color }}>{passes ? 'AA' : 'Baixo contraste'}</Text>
    </View>
  );
}
```

!!! warning "Hex que vem do usuário"
    As funções de cor lançam `Error('Invalid hex color: ...')` para entrada que não é hex.
    Valide (ou use `try/catch`) quando a cor vier de um formulário ou da API.

## Hooks e contexto

| Hook | Retorno | Fora do provider |
| --- | --- | --- |
| `useTheme()` | `AppTheme` | `lightTheme` |
| `useThemeMode()` | `ThemeContextValue` | Tema claro, preferência `'system'`, setters que não fazem nada |
| `useStyles(factory)` | O retorno de `factory(theme)`, em cache por tema e por fábrica | Usa `lightTheme` |
| `useColorScheme()` | `'light' \| 'dark' \| null` | O esquema do sistema (o do `react-native`) |

`ThemeContextValue`:

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `mode` | `ThemeMode` | O esquema aplicado. |
| `preference` | `ThemePreference` | A escolha do usuário. |
| `theme` | `AppTheme` | O tema aplicado. |
| `setMode(mode)` | `(ThemeMode) => void` | Fixa claro ou escuro (persiste). |
| `setPreference(pref)` | `(ThemePreference) => void` | Fixa ou volta a seguir o sistema (persiste). |
| `toggleMode()` / `toggleTheme()` | `() => void` | Alterna claro ↔ escuro (o segundo é o nome do web). |

Os setters gravam no storage em segundo plano; uma falha de escrita só gera
`console.warn`. Para tratar o erro, use `setThemePreference` de `useUserPreferences`, que
devolve a `Promise`.

Um seletor de três opções, com `useStyles`:

```tsx
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useStyles, useThemeMode, type AppTheme } from 'tempest-react-native-sdk';

export function ThemePicker() {
  const { preference, setPreference } = useThemeMode();
  const styles = useStyles(createPickerStyles);
  return (
    <View style={styles.row}>
      {(['light', 'dark', 'system'] as const).map((option) => (
        <Pressable
          key={option}
          accessibilityRole="radio"
          accessibilityState={{ selected: preference === option }}
          onPress={() => setPreference(option)}
          style={[styles.option, preference === option && styles.selected]}>
          <Text style={styles.label}>{option}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const createPickerStyles = (theme: AppTheme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: theme.spacing.sm },
    option: {
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.radius.full,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    selected: { backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.primary },
    label: { ...theme.typography.smallBold, color: theme.colors.text },
  });
```

### Seção sempre escura com `ThemeScope`

O `ThemeScope` força um esquema numa subárvore — um banner escuro num app claro, por
exemplo. Ele monta esse esquema com os mesmos `themeOverrides` que o app passou ao
`TempestProvider`, então a marca continua:

```tsx
import { ThemeScope } from 'tempest-react-native-sdk';
import { Button, ThemedText, ThemedView } from 'tempest-react-native-sdk/ui';

export function PromoBanner() {
  return (
    <ThemeScope mode="dark">
      <ThemedView style={{ padding: 16, gap: 8 }}>
        <ThemedText type="subtitle">Plano anual</ThemedText>
        <Button label="Assinar" />
      </ThemedView>
    </ThemeScope>
  );
}
```

| Prop | Tipo | Descrição |
| --- | --- | --- |
| `mode` | `ThemeMode` | O esquema forçado na subárvore. |
| `children` | `ReactNode` | A seção. |

Dentro do escopo, `useTheme()` e `useThemeMode().mode` respondem com o esquema forçado;
`preference` e os setters (`setMode`, `toggleMode`…) continuam mudando a preferência do
app, que o escopo ignora. Sem `TempestProvider`, ele usa o tema base daquele esquema. O
`ThemeScope` não pinta nada: o fundo vem do que você põe dentro (`ThemedView`, `Card`).

## Providers

`AppProviders` é o ponto de montagem recomendado (veja o [tutorial](../tutorial/theme.md)).
A camada de tema dele é o `TempestProvider`, que você pode montar direto:

| Prop do `TempestProvider` | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `storage` | `StorageAdapter` | `createExpoStorage()` | Onde as preferências são salvas. Lida só na montagem. |
| `camera` | `CameraAdapter` | adapter do `expo-image-picker` | Fonte de fotos do `useCamera`. |
| `initialThemePreference` | `ThemePreference` | `'system'` | Preferência enquanto nada foi salvo. |
| `themeOverrides` | `{ light?, dark? }` | — | `ThemeOverrides \| CreateThemeOptions` por esquema. |
| `defaultProfile` | `UserProfile` | `DEFAULT_USER_PROFILE` | Perfil antes de qualquer `updateProfile`. |
| `safeAreaInitialMetrics` | `Metrics \| null` | — | Métricas iniciais do `SafeAreaProvider`. Só para testes. |

O `TempestProvider` monta `GestureHandlerRootView`, `SafeAreaProvider`, o adapter de câmera,
o `UserPreferencesProvider` e o tema, e pinta o fundo com `theme.colors.background`.

```tsx
import type { ReactNode } from 'react';

import { createMemoryStorage, STORAGE_KEYS, TempestProvider } from 'tempest-react-native-sdk';

const seeded = createMemoryStorage({
  [STORAGE_KEYS.themePreference]: JSON.stringify('dark'),
  [STORAGE_KEYS.hasCompletedOnboarding]: JSON.stringify(true),
});

export function TestHarness({ children }: { children: ReactNode }) {
  return (
    <TempestProvider
      storage={seeded}
      initialThemePreference="light"
      defaultProfile={{ displayName: 'Ana' }}
      safeAreaInitialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}>
      {children}
    </TempestProvider>
  );
}
```

!!! tip "Objetos estáveis"
    O tema é recalculado quando `themeOverrides.light` ou `.dark` muda de identidade.
    Declare os overrides no nível do módulo.

`createNavigationTheme(appTheme)` converte um `AppTheme` no formato de tema do React
Navigation / Expo Router (`NavigationTheme`). O `AppProviders` já faz isso; chame à mão só
se montar o `TempestProvider` sem ele.

## Preferências do usuário

O `TempestProvider` inclui o `UserPreferencesProvider`. Os campos de `useUserPreferences()`
estão na tabela do [tutorial de preferências](../tutorial/preferences.md#o-que-ja-e-salvo);
aqui vai o contrato:

| Prop do `UserPreferencesProvider` | Tipo | Padrão |
| --- | --- | --- |
| `storage` | `StorageAdapter` | `createExpoStorage()` |
| `initialThemePreference` | `ThemePreference` | `'system'` |
| `defaultProfile` | `UserProfile` | `DEFAULT_USER_PROFILE` (`{ displayName: 'Tempest User' }`) |

- `storage` é capturado **uma vez**, na montagem. Para trocar, remonte o provider (por
  exemplo com `key`).
- Os setters atualizam o estado na hora (otimista). Se a escrita falha, o campo volta ao
  valor anterior e a `Promise` **rejeita** com o erro do storage — trate com `try/catch`.
  Exceção: `completeOnboarding` não volta atrás na sessão, para não prender o usuário na
  rota de onboarding.
- Um valor salvo com formato inválido é ignorado e o padrão vale.
- `useUserPreferences()` **lança** `Error` fora de um `UserPreferencesProvider`. Para ler
  sem exigir o provider, use `useContext(UserPreferencesContext)`, que devolve `null`.

```tsx
import { useState } from 'react';
import { Pressable, Text } from 'react-native';

import { useUserPreferences } from 'tempest-react-native-sdk';

export function ProfileName() {
  const { userProfile, updateProfile } = useUserPreferences();
  const [error, setError] = useState<string | null>(null);
  const rename = async (displayName: string) => {
    try {
      await updateProfile({ displayName });
      setError(null);
    } catch {
      setError('Não foi possível salvar. Tente de novo.');
    }
  };
  return (
    <Pressable onPress={() => void rename('Ana Souza')}>
      <Text>{userProfile.displayName}</Text>
      {error ? <Text>{error}</Text> : null}
    </Pressable>
  );
}
```

## Storage

| Símbolo | O que é |
| --- | --- |
| `StorageAdapter` | `{ getItem, setItem, removeItem, clear? }`, todos assíncronos. |
| `createExpoStorage()` | Adapter do `AsyncStorage`. Sem o módulo nativo, avisa no console e cai para memória (sem persistência) em vez de quebrar. |
| `createMemoryStorage(initialEntries?)` | Adapter num `Map`, opcionalmente pré-carregado. Para testes e web sem persistência. |
| `createStorageKey<T>(key, fallback, adapter)` | `StorageKey<T>` tipada: `get()` (JSON; devolve `fallback` se vazio ou inválido), `set(value)`, `remove()` e `key`. |
| `STORAGE_KEYS` | As chaves que o SDK usa. |

| `STORAGE_KEYS` | Chave | Valor salvo |
| --- | --- | --- |
| `themePreference` | `@tempest/theme-preference` | `"light"`, `"dark"` ou `"system"` (JSON) |
| `hasCompletedOnboarding` | `@tempest/has-completed-onboarding` | `true` / `false` (JSON) |
| `userProfile` | `@tempest/user-profile` | `UserProfile` (JSON) |

Qualquer objeto com os três métodos é um adapter. Um que prefixa as chaves (útil para
separar contas no mesmo aparelho):

```tsx
import type { StorageAdapter } from 'tempest-react-native-sdk';

export function createPrefixedStorage(prefix: string, inner: StorageAdapter): StorageAdapter {
  return {
    getItem: (key) => inner.getItem(`${prefix}${key}`),
    setItem: (key, value) => inner.setItem(`${prefix}${key}`, value),
    removeItem: (key) => inner.removeItem(`${prefix}${key}`),
  };
}
```

!!! warning "`get()` engole erros"
    `StorageKey.get()` devolve o `fallback` tanto para "nada salvo" quanto para "falhou ao
    ler" ou "JSON inválido". `set()` e `remove()` propagam o erro.

## Recap

- `theme.colors` tem os tokens nativos **e** os nomes do web; aliases ficam em sincronia.
- `createTheme(mode, overrides)` gera um tema; `createTheme(options)` gera claro e escuro.
  `primary` regenera a rampa, `colors` sobrescreve valores exatos.
- `themePresets` / `getThemePreset` dão marcas prontas; `themeContrast` audita o contraste.
- Tokens (`Spacing`, `Radius`, `TypographyScale`, `Shadows`…) e escalas (`ZIndex`,
  `Breakpoints`, `Motion`…) são constantes; dentro do React prefira `theme.*`.
- `useThemeMode` controla o modo; `ThemeScope` força um esquema numa subárvore, mantendo
  os `themeOverrides` do app.
- As preferências persistem pelo `StorageAdapter`; setters de `useUserPreferences`
  rejeitam quando o storage falha.

Veja também: [Tema](../tutorial/theme.md), [Preferências e storage](../tutorial/preferences.md)
e [Ícones](icons.md).
