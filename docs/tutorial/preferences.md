# Preferências e storage

Lembra que o modo escuro continuava ativo depois de fechar o app? Isso vem das
**preferências do usuário** que o `TempestProvider` guarda no aparelho. Nesta página você
preenche a aba de ajustes com tema e nome do usuário, espera as preferências carregarem no
boot e cria uma chave de storage própria. 💾

Tudo aqui vem da raiz do pacote, sem peers novas.

## O que já é salvo

`useUserPreferences()` devolve o estado persistido e as funções para mudá-lo:

| Campo | O que é |
| --- | --- |
| `isHydrated` | `true` depois que os valores salvos foram lidos |
| `themePreference` | `'light'`, `'dark'` ou `'system'` |
| `userProfile` | `{ displayName, email?, avatarUri? }` |
| `hasCompletedOnboarding` | se o usuário já passou pelo onboarding |
| `setThemePreference`, `updateProfile`, `completeOnboarding`, `resetOnboarding`, `resetAll` | gravam no storage e devolvem uma `Promise` |

Por padrão o storage é o `AsyncStorage` (`createExpoStorage()`). Se o módulo nativo não
existir, ele cai para memória em vez de quebrar o app.

## A aba de ajustes

```tsx title="src/app/(tabs)/settings.tsx"
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  useStyles,
  useThemeMode,
  useUserPreferences,
  type AppTheme,
  type ThemePreference,
} from 'tempest-react-native-sdk';
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import {
  Button,
  Card,
  Input,
  SegmentedControl,
  ThemedText,
  useToast,
  type SegmentedControlOption,
} from 'tempest-react-native-sdk/ui';

const THEME_OPTIONS: SegmentedControlOption<ThemePreference>[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
  { value: 'system', label: 'Sistema' },
];

export default function SettingsScreen() {
  const styles = useStyles(createStyles);
  const toast = useToast();
  const { preference, setPreference } = useThemeMode();
  const { userProfile, updateProfile, resetAll } = useUserPreferences();
  const [name, setName] = useState(userProfile.displayName);

  async function saveName() {
    try {
      await updateProfile({ displayName: name.trim() });
      toast.success('Nome salvo!');
    } catch {
      toast.error('Não foi possível salvar.');
    }
  }

  async function reset() {
    await resetAll();
    setName('');
    toast.info('Preferências apagadas.');
  }

  return (
    <ScreenLayout edges={['top', 'left', 'right']}>
      <ThemedText type="title">Ajustes</ThemedText>

      <Card>
        <View style={styles.section}>
          <ThemedText type="heading">Tema</ThemedText>
          <SegmentedControl options={THEME_OPTIONS} value={preference} onChange={setPreference} />
        </View>
      </Card>

      <Card>
        <View style={styles.section}>
          <ThemedText type="heading">Perfil</ThemedText>
          <Input label="Seu nome" value={name} onChangeText={setName} />
          <Button label="Salvar nome" onPress={saveName} disabled={!name.trim()} />
        </View>
      </Card>

      <Button label="Apagar preferências" variant="ghost" onPress={reset} />
    </ScreenLayout>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    section: { gap: theme.spacing.md },
  });
```

- `useThemeMode().setPreference` troca **e salva** a preferência de tema. O
  `SegmentedControl` é tipado pelos valores (`ThemePreference`), então um valor inválido
  não compila.
- `updateProfile(patch)` mescla o patch no perfil e salva. Se a gravação falhar, o valor
  volta ao anterior e a `Promise` rejeita: por isso o `try/catch`.
- `resetAll()` apaga tema, onboarding e perfil do storage.

## Esperando a hidratação no boot

Ler o storage leva alguns milissegundos. Até lá, as preferências estão nos valores
padrão. Para não piscar a tela errada, espere `isHydrated` no layout raiz com o
`BootScreen` de `/layouts`:

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';

import {
  AppProviders,
  useUserPreferences,
  type AppProvidersThemeOptions,
} from 'tempest-react-native-sdk';
import { BootScreen } from 'tempest-react-native-sdk/layouts';

const THEME: AppProvidersThemeOptions = {
  defaultTheme: 'system',
  themeOverrides: {
    light: { primary: '#7c3aed', radius: 'lg' },
    dark: { primary: '#a78bfa', radius: 'lg' },
  },
};

const DEFAULT_PROFILE = { displayName: 'Visitante' };

function RootNavigator() {
  const { isHydrated } = useUserPreferences();

  if (!isHydrated) {
    return <BootScreen />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="new-task"
        options={{ presentation: 'modal', headerShown: true, title: 'Nova tarefa' }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AppProviders theme={THEME} defaultProfile={DEFAULT_PROFILE}>
      <RootNavigator />
    </AppProviders>
  );
}
```

- `RootNavigator` é um componente separado porque `useUserPreferences()` precisa estar
  **dentro** do `AppProviders`.
- `defaultProfile` é o perfil usado enquanto o usuário não salvou nenhum.

!!! tip "Onboarding com `Stack.Protected`"
    Com `hasCompletedOnboarding` você pode proteger rotas:
    `<Stack.Protected guard={hasCompletedOnboarding} redirectTo="onboarding">`. O app de
    showcase do repositório faz exatamente isso, e `/screens` traz um `OnboardingScreen`
    pronto.

## Uma chave de storage sua

Para guardar seus próprios dados, use `createStorageKey(chave, valorPadrao, adapter)`:
ela serializa em JSON, devolve o padrão quando não há nada salvo e é tipada.

```ts title="src/lib/storage.ts"
import { createExpoStorage, createStorageKey } from 'tempest-react-native-sdk';

const storage = createExpoStorage();

export const lastVisitKey = createStorageKey<string | null>('@tarefas/ultima-visita', null, storage);
```

E use em qualquer tela:

```tsx title="src/app/(tabs)/about.tsx"
import { useEffect, useState } from 'react';

import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import { ThemedText } from 'tempest-react-native-sdk/ui';

import { lastVisitKey } from '../../lib/storage';

export default function AboutScreen() {
  const [lastVisit, setLastVisit] = useState<string | null>(null);

  useEffect(() => {
    void lastVisitKey.get().then((value) => {
      setLastVisit(value);
      void lastVisitKey.set(new Date().toISOString());
    });
  }, []);

  return (
    <ScreenLayout edges={['top', 'left', 'right']}>
      <ThemedText type="title">Sobre</ThemedText>
      <ThemedText>
        {lastVisit ? `Última visita: ${new Date(lastVisit).toLocaleString()}` : 'Primeira visita!'}
      </ThemedText>
    </ScreenLayout>
  );
}
```

`get()`, `set(valor)` e `remove()` são assíncronos. Para essa tela aparecer como aba,
adicione `{ name: 'about', href: '/about', label: 'Sobre', renderIcon: ... }` ao `TABS` do
`(tabs)/_layout.tsx`.

??? info "Storage em memória e storage customizado"
    `createMemoryStorage()` guarda tudo num `Map`: ideal para testes e para o web sem
    persistência. Qualquer objeto com `getItem`, `setItem` e `removeItem` assíncronos é um
    `StorageAdapter` válido; passe-o em `<AppProviders storage={...}>` para trocar onde as
    preferências do SDK ficam (por exemplo, um storage criptografado).

!!! check "Funcionou?"
    Escolha "Escuro" na aba de ajustes, salve seu nome e feche o app por completo. Ao
    abrir, o `BootScreen` aparece por um instante e tudo volta como você deixou.

## Recap

- `useUserPreferences()` lê e grava tema, perfil e onboarding no aparelho.
- Espere `isHydrated` (com `BootScreen`) antes de montar a navegação.
- `createStorageKey` cria chaves tipadas para os seus próprios dados.

Último passo do tutorial: usar o que só existe no iOS ou só no Android com
[APIs de plataforma](platform-apis.md). 🍎🤖
