# Emulador Android do Windows a partir do WSL2

Quem desenvolve no WSL2 não precisa instalar um Android SDK nem um emulador dentro
do Linux. O emulador do Android Studio já instalado no Windows serve: o WSL só
comanda o servidor `adb` do Windows, e o Metro continua rodando no Linux.

```text
WSL2 (Linux)                                  Windows
┌───────────────────────────┐                ┌──────────────────────────────┐
│ npx expo start --android  │                │ Android Studio / SDK         │
│   │                       │  127.0.0.1:5037│  adb.exe (servidor)          │
│   └─ adb (cliente Linux) ─┼───────────────▶│   └─ emulator.exe (AVD)      │
│ Metro :8081 ◀─────────────┼────────────────┼── app (IP da rede/10.0.2.2) │
└───────────────────────────┘                └──────────────────────────────┘
```

- **adb**: o cliente Linux não sobe servidor próprio; ele fala com o `adb.exe` do
  Windows em `127.0.0.1:5037` (sobe o servidor do Windows se estiver parado).
- **Emulador**: roda no Windows, com a aceleração nativa (WHPX/Hyper-V).
- **Metro**: o app no emulador baixa o bundle do WSL pelo IP da rede (modo padrão
  do Expo) ou por `10.0.2.2`.

## Requisitos

1. **Windows**: Android Studio com pelo menos um AVD criado no *Device Manager*.
   O SDK fica, por padrão, em `C:\Users\<você>\AppData\Local\Android\Sdk`.
2. **WSL2 com rede espelhada**. No `C:\Users\<você>\.wslconfig`:

   ```ini
   [wsl2]
   networkingMode=mirrored

   [experimental]
   hostAddressLoopback=true
   ```

   Depois rode `wsl --shutdown` no PowerShell e abra o WSL de novo. Confira com
   `wslinfo --networking-mode` (deve imprimir `mirrored`).
3. **Cliente adb no Linux** (é a única dependência no WSL, poucos MB):

   ```bash
   sudo apt install adb
   ```

!!! note "Por que o cliente Linux e não só o `adb.exe`?"
    O Expo instala APKs (por exemplo o Expo Go) passando caminhos do Linux para o
    `adb install`. O `adb.exe` não entende `/home/...`; o cliente Linux envia o arquivo
    pelo protocolo para o servidor do Windows.

## Instalação

!!! info "Script do repositório"
    A ponte é o script `scripts/wsl/android-wsl.sh` do repositório do SDK. Para usá-la no
    seu próprio app, clone o repositório (ou copie o script) e rode-o com
    `bash scripts/wsl/android-wsl.sh install`.

Na raiz do repositório:

```bash
npm run wsl:android -- install
```

Isso cria, apontando para `scripts/wsl/android-wsl.sh`:

- `~/.local/bin/android-wsl`, `~/.local/bin/adb` e `~/.local/bin/emulator`;
- um `ANDROID_HOME` de ponte em `~/.local/share/android-wsl/sdk`
  (`platform-tools/adb` e `emulator/emulator`).

O Expo procura o adb em `$ANDROID_HOME/platform-tools`, então aponte a variável
para a ponte no `~/.bashrc`:

```bash
export ANDROID_HOME="$HOME/.local/share/android-wsl/sdk"
```

Se o SDK do Windows estiver fora do caminho padrão, defina também
`WIN_ANDROID_SDK=/mnt/<drive>/<caminho>/Android/Sdk`.

## Uso

```bash
android-wsl list              # AVDs do Windows
android-wsl up Pixel_7_Pro    # sobe o adb do Windows, inicia o AVD e espera o boot
npx expo start --android      # instala o Expo Go (se faltar) e abre o app
android-wsl status            # servidor adb e aparelhos conectados
android-wsl down              # desliga o emulador e o servidor adb do Windows
```

Sem argumento, `android-wsl up` usa o primeiro AVD da lista. Se o emulador já
estiver ligado, ele só espera o boot.

## Limites

- **Não use `--localhost` nem `adb reverse`.** O `adb reverse` faz o servidor do
  Windows conectar em `localhost` pelo IPv6 (`::1`), e o modo espelhado não leva
  esse endereço até o WSL: a conexão some sem erro. O modo padrão do Expo (IP da
  rede) funciona.
- **Expo Go** tem só os módulos nativos embutidos nele (push remoto, por exemplo,
  não funciona). Para um *development build*, gere o APK pelo EAS
  (`npx eas-cli@latest build -p android --profile development`) e instale com
  `adb install <arquivo>.apk`; a ponte instala normalmente.
- **`npx expo run:android`** compila com Gradle no Linux e precisa de um Android
  SDK de verdade no WSL; a ponte não cobre esse caso.

## Problemas comuns

| Sintoma | Causa | Saída |
| --- | --- | --- |
| `adb devices` vazio com o emulador aberto | Cliente falando com outro servidor | `android-wsl down` e `android-wsl up` de novo |
| App fica em "Downloading bundle" para sempre | Expo em `--localhost`, ou firewall do Windows bloqueando a porta 8081 | Rode sem `--localhost`; libere a 8081 para redes privadas |
| `KO: authentication token does not match` no `down` | Token do console diferente do Windows | O script copia `%USERPROFILE%\.emulator_console_auth_token`; se persistir, ele cai para `adb shell reboot -p` |
| `Linux adb client not found` | Falta o cliente Linux | `sudo apt install adb` |
| `wslinfo --networking-mode` diferente de `mirrored` | `.wslconfig` sem `networkingMode=mirrored` | Ajuste o arquivo e rode `wsl --shutdown` |
