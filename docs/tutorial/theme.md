# Tema

Seu app já segue o claro/escuro do sistema. Agora você vai dar a ele a **cor da sua marca**,
organizar os estilos com `useStyles` e colocar um botão para trocar de modo. 🎨

## A cor da marca

Passe `theme` para o `AppProviders` no layout raiz:

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';

import { AppProviders, type AppProvidersThemeOptions } from 'tempest-react-native-sdk';

const THEME: AppProvidersThemeOptions = {
  defaultTheme: 'system',
  themeOverrides: {
    light: { primary: '#7c3aed', radius: 'lg' },
    dark: { primary: '#a78bfa', radius: 'lg' },
  },
};

export default function RootLayout() {
  return (
    <AppProviders theme={THEME}>
      <Stack screenOptions={{ headerShown: false }} />
    </AppProviders>
  );
}
```

- `defaultTheme` é a preferência inicial (`'light'`, `'dark'` ou `'system'`) quando o
  usuário ainda não escolheu nada.
- `themeOverrides.light` e `themeOverrides.dark` personalizam cada esquema. Aqui usamos o
  formato do `tempest-react-sdk` web: `primary` gera a rampa inteira da cor (hover,
  pressionado, versões suaves, texto sobre a cor) com contraste verificado, e `radius`
  escolhe um preset de cantos (`'none'`, `'sm'`, `'md'`, `'lg'`, `'xl'`, `'full'`).

!!! tip "Declare o tema fora do componente"
    O provider recalcula o tema quando o objeto de overrides muda de identidade. Uma
    constante no nível do módulo (como `THEME` acima) evita recalcular a cada render.

??? info "Ajustes finos, token a token"
    `themeOverrides` também aceita o formato nativo, que sobrescreve tokens exatos:

    ```tsx title="src/app/_layout.tsx"
    import { Stack } from 'expo-router';

    import { AppProviders, type AppProvidersThemeOptions } from 'tempest-react-native-sdk';

    const THEME: AppProvidersThemeOptions = {
      themeOverrides: {
        light: { colors: { accent: '#0f766e', background: '#f8fafc' }, spacing: { lg: 20 } },
        dark: { colors: { accent: '#5eead4' } },
      },
    };

    export default function RootLayout() {
      return (
        <AppProviders theme={THEME}>
          <Stack screenOptions={{ headerShown: false }} />
        </AppProviders>
      );
    }
    ```

    Os dois formatos podem ir juntos no mesmo objeto: as opções web são aplicadas primeiro
    e os tokens nativos vencem.

??? info "`createTheme` fora do provider"
    `createTheme('dark', { primary: '#7c3aed' })` devolve um `AppTheme` completo para um
    esquema; `createTheme({ primary: '#7c3aed' })` devolve `{ light, dark }`. É útil para
    gerar cores fora do React (um splash, um ícone, um teste).

## Estilos com `useStyles`

Montar estilos inline com `theme.colors...` em todo lugar cansa. O padrão do SDK é uma
**fábrica de estilos** que recebe o tema:

```tsx title="src/app/index.tsx"
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useStyles, useThemeMode, type AppTheme } from 'tempest-react-native-sdk';

export default function TasksScreen() {
  const styles = useStyles(createStyles);
  const { mode, toggleMode } = useThemeMode();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Minhas tarefas</Text>
      <Text style={styles.subtitle}>Nada por aqui ainda.</Text>
      <Pressable style={styles.toggle} onPress={toggleMode}>
        <Text style={styles.toggleLabel}>{mode === 'dark' ? 'Modo claro' : 'Modo escuro'}</Text>
      </Pressable>
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      backgroundColor: theme.colors.background,
    },
    title: { ...theme.typography.title, color: theme.colors.text },
    subtitle: { ...theme.typography.default, color: theme.colors.textSecondary },
    toggle: {
      marginTop: theme.spacing.lg,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.primary,
    },
    toggleLabel: { ...theme.typography.smallBold, color: theme.colors.textOnPrimary },
  });
```

Por partes:

- `createStyles` é uma função comum, `(theme: AppTheme) => StyleSheet.create({...})`,
  declarada **fora** do componente.
- `useStyles(createStyles)` chama a fábrica com o tema atual e guarda o resultado em cache
  por tema. Trocar de claro para escuro gera os estilos novos uma vez; os renders
  seguintes reaproveitam.
- `useThemeMode()` devolve o controle do modo: `mode` (o esquema resolvido),
  `preference` (`'light' | 'dark' | 'system'`), `setMode`, `setPreference` e
  `toggleMode`.

!!! warning "Não declare a fábrica dentro do componente"
    O cache usa a identidade da função. Uma fábrica criada a cada render nunca acerta o
    cache e recria os estilos toda vez.

!!! note "A preferência fica salva"
    `toggleMode` grava a escolha no aparelho. Feche e abra o app: o modo escolhido
    continua lá. Você vai ver como isso funciona em [Preferências e storage](preferences.md).

!!! tip "Barra de navegação no Android (MIUI/HyperOS e edge-to-edge)"
    No Android 15/16 o modo edge-to-edge é padrão. O `AppProviders` sincroniza
    automaticamente o estilo dos botões da barra de navegação e a cor de fundo da janela
    raiz quando `expo-navigation-bar` e `expo-system-ui` (peers opcionais) estão
    instalados. Para navegação de 3 botões sem o scrim padrão do sistema, configure o
    plugin `["expo-navigation-bar", { "enforceContrast": false }]` no `app.json`.

## Os tokens

Os nomes mais usados:

| Grupo | Tokens |
| --- | --- |
| `theme.colors` | `background`, `surface`, `surfaceSubtle`, `border`, `text`, `textSecondary`, `textMuted`, `primary` (= `accent`), `textOnPrimary`, `success`, `warning`, `danger` e as versões `*Tint` |
| `theme.spacing` | `xs` 4 · `sm` 8 · `md` 12 · `lg` 16 · `xl` 24 · `xxl` 32 · `xxxl` 48 |
| `theme.radius` | `xs` · `sm` · `md` · `lg` · `xl` · `2xl` · `full` |
| `theme.typography` | `caption`, `small`, `smallBold`, `default`, `heading`, `subtitle`, `title` |

Os nomes de cor do `tempest-react-sdk` web (`bg`, `surface2`, `primarySoft`,
`primaryOnSoft`, ...) também existem em `theme.colors`, para o código ficar igual nas duas
plataformas.

## Recap

- `AppProviders theme={{ defaultTheme, themeOverrides }}` personaliza claro e escuro.
- `primary` gera a rampa de cor inteira; tokens nativos ajustam valores exatos.
- `useStyles(fabrica)` com a fábrica fora do componente: estilos em cache por tema.
- `useThemeMode()` troca e lê o modo, e a escolha fica salva.

Próximo: [Primeira tela com /ui](first-screen.md), onde os componentes prontos entram em
cena.
