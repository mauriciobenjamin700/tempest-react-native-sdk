# Primeiro app

Bem-vindo ao tutorial! 🎉 Ao longo destas páginas você vai construir um **app de tarefas**
que roda em Android, iOS e web. Cada página adiciona **uma** ideia nova e assume só o que
as anteriores mostraram, então siga na ordem.

Nesta primeira página você monta o esqueleto: o layout raiz com os providers do SDK e uma
tela que já lê o tema.

!!! info "Antes de começar"
    Você precisa de um app Expo SDK 58 com o pacote e as peers obrigatórias instalados.
    Se ainda não fez isso, passe pela [Instalação](../installation.md).

## Crie o app

```bash
npx create-expo-app@latest tarefas
cd tarefas
npm install tempest-react-native-sdk
npx expo install react-native-safe-area-context react-native-gesture-handler react-native-svg @react-native-async-storage/async-storage expo-router expo-localization expo-status-bar expo-image-picker expo-image expo-clipboard expo-web-browser @solar-icons/react-native
```

No Expo Router, cada arquivo dentro de `src/app/` é uma tela. Apague as rotas de exemplo
do template e deixe só os dois arquivos desta página.

!!! tip "`src/app/` ou `app/`?"
    Os templates atuais do Expo colocam as rotas em `src/app/`. Se o seu projeto usa
    `app/` na raiz, é só trocar o caminho: o conteúdo dos arquivos é o mesmo.

## O layout raiz

Crie `src/app/_layout.tsx`:

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';

import { AppProviders } from 'tempest-react-native-sdk';

export default function RootLayout() {
  return (
    <AppProviders>
      <Stack screenOptions={{ headerShown: false }} />
    </AppProviders>
  );
}
```

É só isso. Vamos por partes:

- `AppProviders` vem da **raiz** do pacote (`tempest-react-native-sdk`). Ele monta, uma
  vez só, tudo de que o resto do SDK precisa.
- `Stack` é o navegador em pilha do Expo Router. Ele fica **dentro** do `AppProviders`,
  então toda tela tem acesso ao tema, às preferências e ao resto.

### O que o `AppProviders` monta

De fora para dentro:

1. **`QueryProvider`**: o cache de dados que você usa na página
   [Dados com /http e /query](data.md). Passe `query={false}` se o app já monta o seu.
2. **`TempestProvider`**: tema, preferências do usuário (salvas no aparelho), adapter de
   câmera e as raízes do `react-native-gesture-handler` e do
   `react-native-safe-area-context`.
3. **Ponte de navegação**: o tema do Expo Router e a cor da status bar acompanham o tema
   do SDK automaticamente.
4. **`ToastProvider`**: deixa qualquer tela mostrar toasts com `useToast`.

Duas camadas são opcionais e só entram quando você configura: `i18n={{ messages }}` e
`errorBoundary={{ fallback }}`.

??? note "Sem `AppProviders`: só o `TempestProvider`"
    O `TempestProvider` é a camada de tema e preferências, sem query client, sem toasts
    e sem ponte com o Expo Router. Use quando quiser montar cada camada à mão:

    ```tsx title="src/app/_layout.tsx"
    import { Stack } from 'expo-router';

    import { TempestProvider } from 'tempest-react-native-sdk';

    export default function RootLayout() {
      return (
        <TempestProvider initialThemePreference="system">
          <Stack screenOptions={{ headerShown: false }} />
        </TempestProvider>
      );
    }
    ```

## A primeira tela

Crie `src/app/index.tsx`:

```tsx title="src/app/index.tsx"
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from 'tempest-react-native-sdk';

export default function TasksScreen() {
  const theme = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={[theme.typography.title, { color: theme.colors.text }]}>Minhas tarefas</Text>
      <Text style={[theme.typography.default, { color: theme.colors.textSecondary }]}>
        Nada por aqui ainda.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
```

`useTheme()` devolve o tema **resolvido** (claro ou escuro) do provider mais próximo:
cores (`theme.colors`), espaçamentos (`theme.spacing`), raios (`theme.radius`) e a escala
tipográfica (`theme.typography`).

## Rode

```bash
npx expo start
```

Abra no Android, no iOS ou aperte `w` para a web. Mude o tema do sistema para escuro e veja
a tela acompanhar sozinha. 🌙

!!! check "Funcionou?"
    Você deve ver "Minhas tarefas" centralizado, com fundo e texto nas cores do tema.

## Recap

- `AppProviders` vai no `_layout.tsx` raiz, em volta do navegador.
- Ele monta query client, tema, preferências, ponte com o Expo Router e toasts.
- `useTheme()` dá acesso às cores, espaçamentos, raios e tipografia.

Na próxima página você personaliza o tema e coloca um botão de modo escuro:
[Tema](theme.md).
