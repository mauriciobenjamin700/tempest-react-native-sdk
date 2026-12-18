#!/usr/bin/env bash
#
# Drive the Android Studio emulator installed on Windows from WSL2.
#
# One file, three roles picked by the name it is called with:
#   android-wsl  - the helper (install, list, up, status, down)
#   adb          - Linux adb client talking to the Windows adb server
#   emulator     - forwards to emulator.exe on Windows
#
# Requirements: WSL2 with networkingMode=mirrored, Android Studio + an AVD on
# Windows, and the Linux adb client (`sudo apt install adb`).
# Guide: docs/wsl-android-emulator.md
set -euo pipefail

LINUX_ADB="${ANDROID_WSL_LINUX_ADB:-/usr/bin/adb}"
SHIM_HOME="${ANDROID_WSL_HOME:-$HOME/.local/share/android-wsl/sdk}"
BIN_DIR="${ANDROID_WSL_BIN:-$HOME/.local/bin}"

win_sdk() {
  if [ -n "${WIN_ANDROID_SDK:-}" ]; then
    printf '%s\n' "$WIN_ANDROID_SDK"
    return
  fi
  local user
  user="$(cmd.exe /c 'echo %USERNAME%' 2>/dev/null | tr -d '\r')"
  printf '/mnt/c/Users/%s/AppData/Local/Android/Sdk\n' "$user"
}

server_up() {
  (echo > /dev/tcp/127.0.0.1/5037) 2>/dev/null
}

run_adb() {
  local win_adb
  win_adb="$(win_sdk)/platform-tools/adb.exe"
  export ADB_SERVER_SOCKET="tcp:127.0.0.1:5037"
  case "${1:-}" in
    start-server|kill-server) exec "$win_adb" "$@" ;;
  esac
  if [ ! -x "$LINUX_ADB" ]; then
    echo "android-wsl: Linux adb client not found at $LINUX_ADB (sudo apt install adb)" >&2
    exit 1
  fi
  server_up || "$win_adb" start-server >/dev/null 2>&1
  exec "$LINUX_ADB" "$@"
}

run_emulator() {
  "$(win_sdk)/emulator/emulator.exe" "$@" | tr -d '\r'
}

usage() {
  cat <<'USAGE'
android-wsl: usa o emulador do Android Studio (Windows) a partir do WSL2.

  android-wsl install         cria os atalhos adb/emulator em ~/.local/bin e um
                              ANDROID_HOME de ponte em ~/.local/share/android-wsl/sdk
  android-wsl list            lista os AVDs do Windows
  android-wsl up [AVD]        sobe o servidor adb do Windows, inicia o AVD
                              (padrão: o primeiro) e espera o boot
  android-wsl status          servidor adb e aparelhos conectados
  android-wsl down            desliga os emuladores e o servidor adb do Windows

Depois do "up": npx expo start --android  (sem --localhost)
O emulador alcança o Metro do WSL pelo IP da rede ou por 10.0.2.2.

Variáveis: WIN_ANDROID_SDK (SDK do Windows), ANDROID_WSL_LINUX_ADB (cliente adb Linux).
USAGE
}

cmd_install() {
  local self
  self="$(readlink -f "$0")"
  mkdir -p "$BIN_DIR" "$SHIM_HOME/platform-tools" "$SHIM_HOME/emulator"
  ln -sf "$self" "$BIN_DIR/android-wsl"
  ln -sf "$self" "$BIN_DIR/adb"
  ln -sf "$self" "$BIN_DIR/emulator"
  ln -sf "$self" "$SHIM_HOME/platform-tools/adb"
  ln -sf "$self" "$SHIM_HOME/emulator/emulator"
  echo "atalhos criados em $BIN_DIR e $SHIM_HOME"
  [ -d "$(win_sdk)" ] || echo "aviso: SDK do Windows não encontrado em $(win_sdk); defina WIN_ANDROID_SDK" >&2
  [ -x "$LINUX_ADB" ] || echo "aviso: falta o cliente adb Linux: sudo apt install adb" >&2
  if [ "${ANDROID_HOME:-}" != "$SHIM_HOME" ]; then
    echo
    echo "O Expo procura o adb em \$ANDROID_HOME/platform-tools. Adicione ao ~/.bashrc:"
    echo "  export ANDROID_HOME=\"$SHIM_HOME\""
  fi
}

cmd_up() {
  local adb="$BIN_DIR/adb" avd emu
  "$adb" start-server >/dev/null 2>&1
  avd="${1:-$(run_emulator -list-avds | head -1)}"
  if [ -z "$avd" ]; then
    echo "nenhum AVD no Windows; crie um no Device Manager do Android Studio" >&2
    exit 1
  fi
  if ! "$adb" devices | awk 'NR>1 && $2=="device"' | grep -q '^emulator-'; then
    echo "iniciando $avd no Windows..."
    emu="$(wslpath -w "$(win_sdk)/emulator/emulator.exe")"
    cmd.exe /c start "" /b "$emu" -avd "$avd" >/dev/null 2>&1 &
  fi
  "$adb" wait-for-device
  until [ "$("$adb" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ]; do sleep 2; done
  echo "boot concluído. Metro no WSL: npx expo start --android"
}

cmd_status() {
  if server_up; then
    echo "servidor adb do Windows: ativo em 127.0.0.1:5037"
  else
    echo "servidor adb do Windows: parado"
  fi
  "$BIN_DIR/adb" devices -l
}

cmd_down() {
  local adb="$BIN_DIR/adb" serial token
  token="$(dirname "$(dirname "$(dirname "$(dirname "$(win_sdk)")")")")/.emulator_console_auth_token"
  [ -f "$token" ] && cp "$token" "$HOME/.emulator_console_auth_token"
  for serial in $("$adb" devices | awk 'NR>1 && $1 ~ /^emulator-/ {print $1}'); do
    "$adb" -s "$serial" emu kill 2>/dev/null | grep -q '^OK' || "$adb" -s "$serial" shell reboot -p || true
  done
  "$adb" kill-server || true
}

case "$(basename "$0")" in
  adb) run_adb "$@" ;;
  emulator) run_emulator "$@"; exit ;;
esac

case "${1:-}" in
  install) cmd_install ;;
  list) run_emulator -list-avds ;;
  up) shift; cmd_up "$@" ;;
  status) cmd_status ;;
  down) cmd_down ;;
  *) usage ;;
esac
