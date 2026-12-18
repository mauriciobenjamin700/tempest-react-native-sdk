# Testar iOS pelo Windows

Você gerou o build de simulador seguindo [iOS sem Mac](ios-without-mac.md) e tem um
`.tar.gz` na mão. E agora, como **ver e testar** esse app sem Mac e sem gastar? 💸

Esta página compara os caminhos gratuitos e traz duas receitas prontas: uso interativo pelo
navegador e teste automático com prints de cada tela.

!!! info "Por que sempre tem um Mac no meio"
    O simulador de iOS só existe dentro do Xcode, e a licença da Apple só permite macOS em
    hardware Apple. Todo caminho abaixo usa um Mac **de outra pessoa**, na nuvem, pelo
    navegador ou por CI. Rodar macOS numa VM no seu PC foi analisado e descartado em
    [Pesquisa: iPhone e macOS virtuais](ios-virtualization.md).

## Os caminhos gratuitos

| Caminho | Limite grátis | Interativo? | Melhor para |
| --- | --- | --- | --- |
| [Appetize.io](https://appetize.io/pricing) | 30 min por mês, sessão de até 3 min, 2 aparelhos | Sim | Olhar rápido se o app abre |
| [Revyl](https://revyl.com/pricing) | Até 1.200 min de aparelho por mês, 2 aparelhos ao mesmo tempo | Sim | Sessões longas de aprendizado |
| GitHub Actions em repositório **público** | Runners padrão (inclusive macOS) grátis em repositório público | Não (prints e vídeo) | Teste automático a cada push |
| [TestMu AI](https://www.testmuai.com/pricing) (antigo LambdaTest) | Poucas sessões ao vivo em simulador | Sim | Um teste pontual |
| Testes Maestro no EAS Workflows | Fora do plano grátis | Não | — |

Limites conferidos nas páginas de preço em 18/12/2026. Eles mudam: confira antes de
planejar em cima deles.

!!! warning "Revyl ainda não verificado com este SDK"
    A página de preços do Revyl não diz se o plano grátis aceita enviar um `.app` de
    simulador. A página de comparação deles diz que sim, mas o envio ainda não foi testado
    com o showcase deste SDK.

O plano grátis do EAS tem 15 builds de iOS, em fila de baixa prioridade. Um build de
simulador do showcase levou cerca de 2 minutos depois de sair da fila.

## Receita 1: abrir no navegador

1. Baixe o `.tar.gz` na página do build no expo.dev.
2. Envie o arquivo **sem descompactar** no Appetize (ou no Revyl).
3. Abra o link que o serviço gera e use o app no iPhone virtual.

!!! tip "Economize os minutos do Appetize"
    Com sessões de 3 minutos, vá direto à tela que quer ver. O showcase aceita deep link:
    `tempestnativesdk://components/ios-native` abre a demo de iOS sem passar pelo catálogo.

## Receita 2: teste automático com Maestro

O [Maestro](https://maestro.dev) roda roteiros em YAML no simulador: toca, espera, confere
texto e tira print. O CLI é open source e gratuito.

O showcase já traz roteiros em `apps/showcase/.maestro/`:

| Roteiro | O que faz |
| --- | --- |
| `smoke.yaml` | Abre o app, pula o onboarding e tira print de cada aba |
| `ios-native.yaml` | Abre a demo de iOS: Liquid Glass, controles SwiftUI e o `NativeSheet` abrindo e fechando |
| `catalog.yaml` | Abre as 42 demos do catálogo por deep link e tira um print de cada |
| `subflows/onboarding.yaml` | Pula o onboarding quando ele aparece (usado pelos outros) |

Um teste do Jest garante que `catalog.yaml` lista todas as demos do catálogo, na ordem, e que
todo roteiro aponta para o bundle id do `app.json`. Demo nova sem roteiro quebra a suíte.

Para o seu app, copie a ideia: um `appId` igual ao `ios.bundleIdentifier` e um roteiro por
fluxo importante.

```yaml title=".maestro/smoke.yaml"
appId: com.example.myapp
---
- launchApp:
    clearState: true
- extendedWaitUntil:
    visible: "Entrar"
    timeout: 30000
- takeScreenshot: login
```

### Rodando grátis no GitHub Actions

Num repositório **público** seu, os runners macOS padrão do GitHub são gratuitos. O runner
compila o app, sobe o simulador, roda o Maestro e guarda os prints como artefato. Nem o EAS
entra: o build sai do próprio runner.

```yaml title=".github/workflows/ios-maestro.yml"
name: iOS simulator (Maestro)

on:
  workflow_dispatch:

jobs:
  maestro:
    runs-on: macos-15
    timeout-minutes: 60
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - name: Build for the simulator
        run: |
          npx expo prebuild -p ios
          xcodebuild -workspace ios/MyApp.xcworkspace -scheme MyApp \
            -configuration Release -sdk iphonesimulator \
            -destination 'generic/platform=iOS Simulator' \
            -derivedDataPath build
      - name: Boot a simulator and install
        run: |
          xcrun simctl boot "iPhone 16" || true
          xcrun simctl bootstatus "iPhone 16" -b
          xcrun simctl install booted build/Build/Products/Release-iphonesimulator/MyApp.app
      - name: Run Maestro
        run: |
          curl -fsSL "https://get.maestro.mobile.dev" | bash
          "$HOME/.maestro/bin/maestro" test .maestro --test-output-dir maestro-out
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: maestro-screenshots
          path: maestro-out
```

- Troque `MyApp` pelo nome que o `expo prebuild` gerar em `ios/` (o `name` do `app.json`
  sem espaços: `Tempest SDK` vira `TempestSDK`).
- Prefira o EAS se já tiver o `.tar.gz`: extraia o `.app` e pule o passo de `xcodebuild`.
- Os prints ficam no artefato `maestro-screenshots` da execução.

!!! danger "Repositório privado cobra"
    A gratuidade vale só para repositório **público**. Em repositório privado, minuto de
    runner macOS é cobrado (e custa bem mais que Linux). Confira a
    [cobrança do GitHub Actions](https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions)
    antes de ligar.

!!! note "Receita não executada neste repositório"
    O repositório do SDK não roda GitHub Actions, então esta receita é referência e não
    passou por uma execução aqui. Os roteiros `smoke.yaml` e `catalog.yaml` rodaram no
    emulador Android (veja abaixo); `ios-native.yaml` ainda espera um simulador de iOS.

### Ensaiando os roteiros no emulador Android

Os roteiros que não são só de iOS rodam no emulador Android, de graça, no próprio Windows.
Bom para acertar seletores antes de gastar minutos de um Mac na nuvem:

```bash
npm run build:android:emulator
adb install -r showcase.apk
maestro test apps/showcase/.maestro/smoke.yaml --test-output-dir maestro-out
maestro test apps/showcase/.maestro/catalog.yaml --test-output-dir maestro-out
```

- `build:android:emulator` usa o mesmo perfil `simulator` do `eas.json`, que no Android gera
  um `.apk` (cerca de 130 MB) instalável no emulador.
- No WSL, com o emulador do Windows (veja [Emulador Android pelo WSL2](../wsl-android-emulator.md)),
  o Maestro acha o aparelho pelo servidor adb do Windows em `127.0.0.1:5037`, sem
  configuração extra.
- Os prints ficam em `maestro-out/`. No showcase, o `catalog.yaml` gera um print por demo,
  42 no total.

### Rodando num Mac

Com um Mac emprestado, alugado ou de um colega:

```bash
curl -fsSL "https://get.maestro.mobile.dev" | bash
xcrun simctl install booted TempestSDK.app
maestro test apps/showcase/.maestro
```

## Recap

- Simulador de iOS sempre roda num Mac; o truque é usar o Mac de alguém, na nuvem.
- **Olhar rápido:** Appetize, 30 min por mês.
- **Sessões longas:** Revyl, até 1.200 min por mês (envio do `.app` ainda não verificado).
- **Teste automático:** roteiros Maestro + GitHub Actions em repositório público, sem custo.
- O showcase já traz os roteiros em `apps/showcase/.maestro/`; ensaie no emulador Android antes.
