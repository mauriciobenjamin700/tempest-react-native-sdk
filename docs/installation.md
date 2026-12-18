# Instalação

Nesta página você instala o pacote, as dependências nativas obrigatórias e entende como
funcionam as opcionais. Leva dois minutos. ⏱️

## Requisitos

- Um app **Expo SDK 58** (React Native 0.88, React 19). Ainda não tem um? Crie com
  `npx create-expo-app@latest meu-app`.
- **Expo Router** como navegação (o template padrão do Expo já vem com ele).

## Instale o pacote

=== "npm"

    ```bash
    npm install tempest-react-native-sdk
    ```

=== "bun"

    ```bash
    bun add tempest-react-native-sdk
    ```

=== "yarn"

    ```bash
    yarn add tempest-react-native-sdk
    ```

## Instale as peer dependencies obrigatórias

O SDK não traz cópias próprias de `react`, `react-native` nem dos módulos nativos do Expo:
ele usa os do seu app (são *peer dependencies*). As obrigatórias são as que a raiz do
pacote usa:

```bash
npx expo install react-native-safe-area-context react-native-gesture-handler react-native-svg @react-native-async-storage/async-storage expo-router expo-localization expo-status-bar expo-image-picker expo-image expo-clipboard expo-web-browser @solar-icons/react-native
```

`react`, `react-native` e `expo` já estão no seu app. O design system (`/ui`), os hooks
utilitários (`/hooks`), os layouts, formulários e o query client funcionam só com essas.

!!! tip "Sempre `npx expo install`"
    Use `npx expo install` em vez de `npm install` para módulos nativos: ele escolhe a
    versão compatível com o seu Expo SDK. Em projetos com Bun, `bunx expo install`.

## Peer dependencies opcionais

Cada subpath só precisa das dependências nativas que ele mesmo usa. Quando você importar
um dos subpaths abaixo, instale também os pacotes da segunda coluna:

--8<-- "docs/_generated/peers.md"

Os subpaths que não aparecem na tabela (`/ui`, `/layouts`, `/forms`, `/query`, `/router`,
`/charts`, `/i18n`, ...) não pedem nada além das obrigatórias.

Por exemplo, para usar os players e o upload de arquivos de `/media`:

```bash
npx expo install expo-audio expo-document-picker expo-image-manipulator expo-video
```

!!! warning "Esqueceu um peer?"
    O Metro resolve os imports na hora de montar o bundle. Se um subpath que você importa
    usa um pacote que não está instalado, o bundle falha com
    `Unable to resolve module <pacote>`. A correção é só `npx expo install <pacote>`.

??? info "E o `react-dom`?"
    `react-dom` também é um peer opcional, usado só no build **web** (o portal dos
    seletores). Apps Expo que rodam na web já o têm instalado junto com
    `react-native-web`.

!!! note "Módulos nativos e o Expo Go"
    O Expo Go só traz os módulos nativos embutidos nele. Se um peer que você instalou não
    estiver no Expo Go da sua versão, o app precisa de um *development build*
    (`npx expo run:android|ios` ou `npx eas-cli@latest build --profile development`).

### Chamadas com `/webrtc`

A captura de câmera e microfone (`getUserMedia`, `useUserMedia`), o `MediaStreamView` e a
malha de conexões (`createPeerMesh`) rodam sobre o `react-native-webrtc`. Ele é um peer
opcional **carregado sob demanda**: quem só usa os helpers puros de `/webrtc`
(`tuneOpus`, `setSenderBitrate`, `createLinkStatsSampler`, `scaleForRoom`) não precisa
instalá-lo, e o bundle monta sem ele. Para fazer chamadas, são três passos:

1. Instale o binding e o config plugin dele:

    ```bash
    npx expo install react-native-webrtc @config-plugins/react-native-webrtc
    ```

2. Registre o plugin no `app.json` (é ele que declara as permissões de câmera e
   microfone no Android e no iOS):

    ```json
    {
      "expo": {
        "plugins": ["@config-plugins/react-native-webrtc"]
      }
    }
    ```

3. Gere um *development build* (`npx expo run:android|ios` ou
   `npx eas-cli@latest build --profile development`). O Expo Go não traz esse módulo.

Sem o pacote, capturar ou conectar lança `WebRtcUnavailableError` com esses mesmos passos
na mensagem, e o `useUserMedia` devolve `error.kind === "unsupported"`. Use
`isWebRtcAvailable()` para esconder o botão de chamada em vez de mostrar o erro.

```tsx
import { createPeerMesh, isWebRtcAvailable, MediaStreamView, useUserMedia } from 'tempest-react-native-sdk/webrtc';
```

## TypeScript

Os tipos vêm no próprio pacote (`lib/typescript`), um por subpath. Não há `@types/...`
para instalar. O `tsconfig.json` padrão do Expo (`"extends": "expo/tsconfig.base"`) já usa
`"moduleResolution": "bundler"`, que entende o campo `exports` do pacote, então
`import { Button } from 'tempest-react-native-sdk/ui'` é tipado sem configuração extra.

## Recap

- `npm install tempest-react-native-sdk` + `npx expo install` das peers obrigatórias.
- Cada subpath lista suas peers opcionais; instale só as dos subpaths que você importa.
- Tipos inclusos, sem configuração.

Próximo passo: [Primeiro app](tutorial/index.md). 👉
