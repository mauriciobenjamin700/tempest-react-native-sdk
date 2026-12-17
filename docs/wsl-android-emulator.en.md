# Windows Android emulator from WSL2

If you develop inside WSL2, you don't need to install an Android SDK or an emulator inside
Linux. The Android Studio emulator already installed on Windows does the job: WSL only
drives the Windows `adb` server, and Metro keeps running on Linux.

```text
WSL2 (Linux)                                  Windows
┌───────────────────────────┐                ┌──────────────────────────────┐
│ npx expo start --android  │                │ Android Studio / SDK         │
│   │                       │  127.0.0.1:5037│  adb.exe (server)            │
│   └─ adb (Linux client) ──┼───────────────▶│   └─ emulator.exe (AVD)      │
│ Metro :8081 ◀─────────────┼────────────────┼── app (LAN IP/10.0.2.2)     │
└───────────────────────────┘                └──────────────────────────────┘
```

- **adb**: the Linux client doesn't start its own server; it talks to the Windows
  `adb.exe` on `127.0.0.1:5037` (and starts the Windows server if it is stopped).
- **Emulator**: runs on Windows, with native acceleration (WHPX/Hyper-V).
- **Metro**: the app on the emulator downloads the bundle from WSL through the LAN IP
  (Expo's default mode) or through `10.0.2.2`.

## Requirements

1. **Windows**: Android Studio with at least one AVD created in the *Device Manager*.
   By default the SDK lives in `C:\Users\<you>\AppData\Local\Android\Sdk`.
2. **WSL2 with mirrored networking**. In `C:\Users\<you>\.wslconfig`:

   ```ini
   [wsl2]
   networkingMode=mirrored

   [experimental]
   hostAddressLoopback=true
   ```

   Then run `wsl --shutdown` in PowerShell and open WSL again. Check it with
   `wslinfo --networking-mode` (it should print `mirrored`).
3. **Linux adb client** (the only dependency inside WSL, a few MB):

   ```bash
   sudo apt install adb
   ```

!!! note "Why the Linux client and not just `adb.exe`?"
    Expo installs APKs (Expo Go, for instance) by passing Linux paths to `adb install`.
    `adb.exe` doesn't understand `/home/...`; the Linux client sends the file through the
    protocol to the Windows server.

## Installation

!!! info "Repository script"
    The bridge is the `scripts/wsl/android-wsl.sh` script from the SDK repository. To use
    it in your own app, clone the repository (or copy the script) and run it with
    `bash scripts/wsl/android-wsl.sh install`.

At the repository root:

```bash
npm run wsl:android -- install
```

That creates, pointing at `scripts/wsl/android-wsl.sh`:

- `~/.local/bin/android-wsl`, `~/.local/bin/adb` and `~/.local/bin/emulator`;
- a bridge `ANDROID_HOME` in `~/.local/share/android-wsl/sdk`
  (`platform-tools/adb` and `emulator/emulator`).

Expo looks for adb in `$ANDROID_HOME/platform-tools`, so point the variable at the bridge
in `~/.bashrc`:

```bash
export ANDROID_HOME="$HOME/.local/share/android-wsl/sdk"
```

If the Windows SDK is outside the default path, also set
`WIN_ANDROID_SDK=/mnt/<drive>/<path>/Android/Sdk`.

## Usage

```bash
android-wsl list              # Windows AVDs
android-wsl up Pixel_7_Pro    # starts the Windows adb, boots the AVD and waits for it
npx expo start --android      # installs Expo Go (if missing) and opens the app
android-wsl status            # adb server and connected devices
android-wsl down              # shuts down the emulator and the Windows adb server
```

Without an argument, `android-wsl up` uses the first AVD in the list. If the emulator is
already running, it only waits for the boot.

## Limits

- **Don't use `--localhost` or `adb reverse`.** `adb reverse` makes the Windows server
  connect to `localhost` over IPv6 (`::1`), and mirrored mode doesn't carry that address
  to WSL: the connection disappears silently. Expo's default mode (LAN IP) works.
- **Expo Go** only has its bundled native modules (remote push, for instance, doesn't
  work). For a *development build*, build the APK with EAS
  (`npx eas-cli@latest build -p android --profile development`) and install it with
  `adb install <file>.apk`; the bridge installs it normally.
- **`npx expo run:android`** compiles with Gradle on Linux and needs a real Android SDK in
  WSL; the bridge doesn't cover that case.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `adb devices` empty with the emulator open | Client talking to another server | `android-wsl down` and `android-wsl up` again |
| App stuck on "Downloading bundle" forever | Expo in `--localhost`, or the Windows firewall blocking port 8081 | Run without `--localhost`; allow 8081 on private networks |
| `KO: authentication token does not match` on `down` | Console token differs from Windows | The script copies `%USERPROFILE%\.emulator_console_auth_token`; if it persists, it falls back to `adb shell reboot -p` |
| `Linux adb client not found` | Missing Linux client | `sudo apt install adb` |
| `wslinfo --networking-mode` other than `mirrored` | `.wslconfig` without `networkingMode=mirrored` | Fix the file and run `wsl --shutdown` |
