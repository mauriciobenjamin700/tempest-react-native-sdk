# Test iOS from Windows

You produced the simulator build by following [iOS without a Mac](ios-without-mac.md) and you
have a `.tar.gz` in hand. Now, how do you **see and test** that app with no Mac and no
spending? 💸

This page compares the free options and gives two ready recipes: interactive use in the
browser and automated testing with a screenshot of every screen.

!!! info "Why there is always a Mac involved"
    The iOS simulator only exists inside Xcode, and Apple's license only allows macOS on
    Apple hardware. Every option below uses **someone else's** Mac in the cloud, through the
    browser or through CI. Running macOS in a VM on your PC was analysed and dropped in
    [Research: virtual iPhone and macOS](ios-virtualization.md).

## The free options

| Option | Free limit | Interactive? | Best for |
| --- | --- | --- | --- |
| [Appetize.io](https://appetize.io/pricing) | 30 min a month, sessions up to 3 min, 2 devices | Yes | A quick check that the app opens |
| [Revyl](https://revyl.com/pricing) | Up to 1,200 device minutes a month, 2 devices at once | Yes | Long learning sessions |
| GitHub Actions on a **public** repository | Standard runners (macOS included) are free on public repositories | No (screenshots and video) | Automated tests on every push |
| [TestMu AI](https://www.testmuai.com/pricing) (formerly LambdaTest) | A few live simulator sessions | Yes | A one-off test |
| Maestro tests on EAS Workflows | Not on the free plan | No | — |

Limits checked on the pricing pages on 2026-12-18. They change: check them before you plan
around them.

!!! warning "Revyl not yet verified with this SDK"
    Revyl's pricing page does not say whether the free plan accepts a simulator `.app`
    upload. Their comparison page says it does, but the upload has not been tried with this
    SDK's showcase yet.

The free EAS plan includes 15 iOS builds, in a low-priority queue. A showcase simulator build
took about 2 minutes once it left the queue.

## Recipe 1: open it in the browser

1. Download the `.tar.gz` from the build page on expo.dev.
2. Upload the file **without extracting it** to Appetize (or Revyl).
3. Open the link the service gives you and use the app on the virtual iPhone.

!!! tip "Save your Appetize minutes"
    With 3-minute sessions, go straight to the screen you want. The showcase accepts deep
    links: `tempestnativesdk://components/ios-native` opens the iOS demo without going
    through the catalog.

## Recipe 2: automated tests with Maestro

[Maestro](https://maestro.dev) runs YAML flows on the simulator: it taps, waits, checks text
and takes screenshots. The CLI is open source and free.

The showcase ships flows in `apps/showcase/.maestro/`:

| Flow | What it does |
| --- | --- |
| `smoke.yaml` | Opens the app, skips onboarding and screenshots every tab |
| `ios-native.yaml` | Opens the iOS demo: Liquid Glass, SwiftUI controls and `NativeSheet` opening and closing |
| `catalog.yaml` | Opens the 42 catalog demos by deep link and screenshots each one |
| `subflows/onboarding.yaml` | Skips onboarding when it shows (used by the others) |

A Jest test checks that `catalog.yaml` lists every catalog demo, in order, and that every
flow targets the bundle id in `app.json`. A new demo without a flow fails the suite.

For your own app, copy the idea: an `appId` equal to `ios.bundleIdentifier` and one flow per
important journey.

```yaml title=".maestro/smoke.yaml"
appId: com.example.myapp
---
- launchApp:
    clearState: true
- extendedWaitUntil:
    visible: "Sign in"
    timeout: 30000
- takeScreenshot: login
```

### Running for free on GitHub Actions

On a **public** repository of yours, GitHub's standard macOS runners are free. The runner
builds the app, boots the simulator, runs Maestro and keeps the screenshots as an artifact.
EAS is not involved: the build comes from the runner itself.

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

- Replace `MyApp` with the name `expo prebuild` generates under `ios/` (the `app.json`
  `name` without spaces: `Tempest SDK` becomes `TempestSDK`).
- Prefer EAS if you already have the `.tar.gz`: extract the `.app` and skip the `xcodebuild`
  step.
- The screenshots end up in the run's `maestro-screenshots` artifact.

!!! danger "Private repositories are billed"
    It is free only on a **public** repository. On a private one, macOS runner minutes are
    billed (and cost much more than Linux). Check
    [GitHub Actions billing](https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions)
    before you turn it on.

!!! note "Recipe not run in this repository"
    The SDK repository does not run GitHub Actions, so this recipe is a reference and has not
    been run here. The `smoke.yaml` and `catalog.yaml` flows ran on the Android emulator (see
    below); `ios-native.yaml` still waits for an iOS simulator.

### Rehearsing the flows on the Android emulator

The flows that are not iOS-only run on the Android emulator, for free, on Windows itself.
Handy for getting selectors right before you spend minutes of a cloud Mac:

```bash
npm run build:android:emulator
adb install -r showcase.apk
maestro test apps/showcase/.maestro/smoke.yaml --test-output-dir maestro-out
maestro test apps/showcase/.maestro/catalog.yaml --test-output-dir maestro-out
```

- `build:android:emulator` uses the same `simulator` profile in `eas.json`, which on Android
  produces an `.apk` (about 130 MB) you can install on the emulator.
- On WSL, with the Windows emulator (see [Android emulator from WSL2](../wsl-android-emulator.md)),
  Maestro finds the device through the Windows adb server on `127.0.0.1:5037`, with no extra
  setup.
- Screenshots land in `maestro-out/`. In the showcase, `catalog.yaml` takes one per demo, 42
  in total.

### Running on a Mac

With a borrowed, rented or friend's Mac:

```bash
curl -fsSL "https://get.maestro.mobile.dev" | bash
xcrun simctl install booted TempestSDK.app
maestro test apps/showcase/.maestro
```

## Recap

- The iOS simulator always runs on a Mac; the trick is to use someone's Mac in the cloud.
- **Quick check:** Appetize, 30 min a month.
- **Long sessions:** Revyl, up to 1,200 min a month (`.app` upload not verified yet).
- **Automated tests:** Maestro flows + GitHub Actions on a public repository, at no cost.
- The showcase already ships the flows in `apps/showcase/.maestro/`; rehearse them on the Android emulator first.
