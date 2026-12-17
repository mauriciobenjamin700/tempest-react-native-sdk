# Subpaths e peer dependencies

No tutorial você importou de `tempest-react-native-sdk`, `/ui`, `/layouts`, `/http`... Aqui
está o porquê desse desenho e como ele afeta o seu bundle e as suas dependências. 📦

## O problema de um barrel único

Imagine um pacote que exporta tudo de um arquivo só. Para o Metro montar o bundle, ele
precisa **resolver cada import** desse arquivo, inclusive o de um player de vídeo que você
nunca renderiza. Se o `expo-video` não estiver instalado, o bundle quebra com
`Unable to resolve module expo-video`.

Resultado: todo app teria de instalar todos os módulos nativos que o SDK usa em algum
lugar, mesmo os que não usa.

## A solução: um entry por domínio

Cada arquivo `src/sdk/<nome>.ts` do pacote vira um subpath publicado no campo `exports` do
`package.json`:

```json title="package.json (trecho do pacote)"
{
  "exports": {
    ".": {
      "types": "./lib/typescript/sdk/index.d.ts",
      "import": "./lib/module/sdk/index.js",
      "require": "./lib/commonjs/sdk/index.js"
    },
    "./ui": {
      "types": "./lib/typescript/sdk/ui.d.ts",
      "import": "./lib/module/sdk/ui.js",
      "require": "./lib/commonjs/sdk/ui.js"
    }
  }
}
```

Quando você escreve `import { Button } from 'tempest-react-native-sdk/ui'`, o Metro só
segue o grafo de imports de `ui.js`. Os módulos de `/media`, `/camera` ou `/ios` nem
entram na conta: não precisam estar instalados e não vão para o bundle.

- **ESM** (`import`) para o Metro, **CommonJS** (`require`) para o Jest e o Node, e
  **tipos** (`types`) para o TypeScript, um conjunto por subpath.
- `"sideEffects": false` deixa o bundler descartar o que não é usado dentro de um subpath.

## Por que a raiz é mínima

A raiz (`tempest-react-native-sdk`) é importada por **todo** app, então ela só tem o que
todo app precisa: tema e tokens, `TempestProvider`/`AppProviders`, `useTheme`/
`useStyles`/`useThemeMode`, `useUserPreferences` e storage. Por isso as peers obrigatórias
são poucas.

## Peers obrigatórias e opcionais

O pacote declara todos os módulos nativos como `peerDependencies`. Os que só alguns
subpaths usam ficam marcados como opcionais em `peerDependenciesMeta`, então o npm não
reclama se você não instalar. A tabela completa, gerada a partir do código, está em
[Instalação](../installation.md#peer-dependencies-opcionais), e cada seção da
[Referência](../reference/subpaths.md) repete a lista do seu subpath.

!!! tip "Como saber o que instalar"
    Ao importar um subpath novo, confira a linha dele na tabela e rode
    `npx expo install` com os pacotes listados. Se esquecer, o erro do Metro diz o nome
    exato do pacote.

??? info "Como a tabela é gerada"
    `npm run docs:reference` (`scripts/gen-subpath-reference.mjs`) lê cada entry em
    `packages/tempest-react-native-sdk/src/sdk/`, percorre os imports de runtime (imports
    só de tipo não contam, porque o Babel os apaga) e cruza os pacotes externos com as
    peers opcionais do `package.json`. Um teste do Jest falha se a página commitada
    estiver desatualizada.

## Regras para escolher o import

- Importe sempre do subpath do domínio: `/ui` para componentes, `/hooks` para hooks
  utilitários, `/http` para o cliente HTTP.
- Componentes e hooks que dependem de um módulo nativo moram no domínio desse módulo:
  `useGeolocation` em `/geo`, `useClipboard` em `/share`, players em `/media`.
- `/ios` e `/android` são separados de propósito; veja o
  [Contrato de plataforma](platform-contract.md).

## Recap

- Um subpath por domínio: o Metro só resolve e empacota o que você importa.
- A raiz é mínima, então as peers obrigatórias são poucas.
- Peers opcionais só são necessárias para os subpaths que as usam.
