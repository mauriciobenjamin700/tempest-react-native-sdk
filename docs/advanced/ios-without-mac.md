# iOS sem Mac

Sem Mac, sem iPhone e sem Apple ID? Dá para ver o seu app rodando num simulador de iOS
mesmo assim. 🍎

Builds para **simulador** não são assinados: não exigem conta de desenvolvedor da Apple
nem Xcode local. O EAS Build compila numa máquina macOS na nuvem, e o resultado roda no
navegador pelo Appetize.io.

## 1. Um perfil de simulador no `eas.json`

Na raiz do seu app:

```json title="eas.json"
{
  "cli": {
    "appVersionSource": "local"
  },
  "build": {
    "simulator": {
      "ios": {
        "simulator": true
      }
    },
    "production": {}
  }
}
```

## 2. Gere o build

```bash
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build -p ios --profile simulator
```

- `login` usa uma conta Expo gratuita (não é um Apple ID).
- `init` só na primeira vez: liga o projeto ao EAS (commite a mudança no `app.json`).
- No repositório do SDK, o app de showcase já tem esse perfil:
  `npm run build:ios:simulator` na raiz.

## 3. Rode o resultado

A página do build no expo.dev deixa você baixar um arquivo `.tar.gz` (cerca de 40 MB) com o
pacote de simulador `<nome-do-app>.app` dentro. No showcase do SDK: `TempestSDK.app`,
cerca de 130 MB descompactado.
Duas formas de rodar:

=== "No navegador, sem Mac"

    Envie o arquivo `.zip` ou `.tar.gz` **sem descompactar** para o
    [Appetize.io](https://appetize.io), que roda simuladores de iOS na nuvem. O plano
    gratuito tem um número limitado de minutos por mês.

=== "Num Mac com Xcode"

    ```bash
    npx eas-cli@latest build:run -p ios --latest
    ```

    Instala o build mais recente no simulador.

!!! warning "Simulador não é aparelho"
    Um build de simulador **não** instala num iPhone físico e não vai para o TestFlight nem
    para a App Store. Builds para aparelho precisam ser assinados, o que exige o Apple
    Developer Program. Com ele, `npx eas-cli@latest build -p ios --profile production` e
    `npx eas-cli@latest submit` também rodam inteiros na nuvem, sem Mac. O plano gratuito
    do EAS limita o número de builds por mês.

!!! info "E um iPhone ou macOS virtual local?"
    Emular iPhone ou virtualizar macOS no Linux/WSL foi pesquisado e **descartado**, por
    licença e por maturidade técnica. Veja a análise completa em
    [Pesquisa: iPhone e macOS virtuais](ios-virtualization.md).

## Recap

- Perfil `simulator` com `"ios": { "simulator": true }` no `eas.json`.
- `npx eas-cli@latest build -p ios --profile simulator` compila na nuvem.
- Rode no Appetize.io pelo navegador, ou no simulador de um Mac com `build:run`.
- Opções grátis e teste automático com Maestro: [Testar iOS pelo Windows](ios-from-windows.md).
