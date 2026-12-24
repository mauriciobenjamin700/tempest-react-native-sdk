# tempest-react-native-sdk

**App shell, design system e adapters nativos para Expo / React Native** — o espelho do
[`tempest-react-sdk`](https://github.com/mauriciobenjamin700/tempest-react-sdk) para
**Android, iOS e web**, com a mesma API sempre que a plataforma permite. 📱

Se você já usa o `tempest-react-sdk` na web, vai se sentir em casa: os mesmos nomes de
componentes, hooks, cliente HTTP, query client, formulários e tema, agora rodando em cima
de Expo SDK 58, Expo Router, React Native 0.88 e React 19.

## O que vem na caixa

- **Tema semântico** claro/escuro/sistema, com `createTheme`, `useTheme` e `useStyles`
  (estilos em cache por tema).
- **Design system** em `tempest-react-native-sdk/ui`: `Button`, `Card`, `Input`,
  `ListTile`, `Toast` e mais de cem outros componentes.
- **Fluxos prontos**: `AppTabs`, `ScreenLayout`, onboarding, telas de configurações.
- **Dados**: cliente HTTP tipado (`/http`), query client com cache e mutações (`/query`),
  formulários com validação (`/forms`).
- **APIs nativas de verdade**: controles SwiftUI, Liquid Glass e haptics em `/ios`;
  Jetpack Compose e Material You em `/android`.
- **Testes**: `renderWithTempestProviders` em `/testing`.

## Instalação rápida

=== "npm"

    ```bash
    npm install tempest-react-native-sdk
    npx expo install react-native-safe-area-context react-native-gesture-handler react-native-svg @react-native-async-storage/async-storage expo-router expo-localization expo-status-bar expo-image-picker expo-image expo-clipboard expo-web-browser @solar-icons/react-native
    ```

=== "bun"

    ```bash
    bun add tempest-react-native-sdk
    bunx expo install react-native-safe-area-context react-native-gesture-handler react-native-svg @react-native-async-storage/async-storage expo-router expo-localization expo-status-bar expo-image-picker expo-image expo-clipboard expo-web-browser @solar-icons/react-native
    ```

Os detalhes (peers opcionais, TypeScript) estão em [Instalação](installation.md).

## Um pacote, vários subpaths

A raiz do pacote é pequena de propósito: só tema, providers, preferências e storage.
Todo o resto vive em **subpaths** por domínio:

```tsx title="src/app/index.tsx"
import { Text } from 'react-native';

import { useTheme } from 'tempest-react-native-sdk';
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import { Button, Card } from 'tempest-react-native-sdk/ui';

export default function Home() {
  const theme = useTheme();

  return (
    <ScreenLayout>
      <Card>
        <Text style={{ color: theme.colors.text }}>Olá, Tempest!</Text>
        <Button label="Começar" onPress={() => {}} />
      </Card>
    </ScreenLayout>
  );
}
```

Cada subpath só exige as dependências nativas que ele mesmo usa, e o Metro só empacota o
que você importa. O porquê está em [Subpaths e peer dependencies](advanced/subpaths.md).

!!! tip "Por onde começar"
    Siga o [Tutorial - Guia do usuário](tutorial/index.md): em oito páginas curtas você
    monta um app de tarefas completo, com tema, abas, dados remotos, formulário,
    preferências salvas e APIs específicas de cada plataforma. 🚀

## Links

- [Componentes](components/inputs.md): um guia por categoria, de entrada de dados a telas de app
- [Módulos](modules/http.md): um guia por subpath, de `/http` a `/vision`
- [Referência de todos os subpaths](reference/subpaths.md)
- [Matriz de paridade com o `tempest-react-sdk`](parity.md)
- [Código no GitHub](https://github.com/mauriciobenjamin700/tempest-react-native-sdk)
- [Pacote no npm](https://www.npmjs.com/package/tempest-react-native-sdk)

Licença MIT · Mauricio Benjamin
