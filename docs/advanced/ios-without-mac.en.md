# iOS without a Mac

No Mac, no iPhone and no Apple ID? You can still see your app running on an iOS simulator. 🍎

**Simulator** builds are unsigned: they need no Apple Developer account and no local Xcode.
EAS Build compiles them on a macOS machine in the cloud, and the result runs in the browser
through Appetize.io.

## 1. A simulator profile in `eas.json`

At your app root:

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

## 2. Build it

```bash
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build -p ios --profile simulator
```

- `login` uses a free Expo account (not an Apple ID).
- `init` only the first time: links the project to EAS (commit the `app.json` change).
- In the SDK repository, the showcase app already has this profile:
  `npm run build:ios:simulator` at the root.

## 3. Run the result

The build page on expo.dev lets you download a `.tar.gz` archive (about 40 MB) holding the
simulator bundle `<app-name>.app`. For the SDK showcase: `TempestSDK.app`, about
130 MB extracted. Two ways
to run it:

=== "In the browser, without a Mac"

    Upload the `.zip` or `.tar.gz` archive **without extracting it** to
    [Appetize.io](https://appetize.io), which runs iOS simulators in the cloud. The free
    plan has a limited number of minutes per month.

=== "On a Mac with Xcode"

    ```bash
    npx eas-cli@latest build:run -p ios --latest
    ```

    Installs the latest build on the simulator.

!!! warning "A simulator is not a device"
    A simulator build **cannot** be installed on a physical iPhone, and it cannot go to
    TestFlight or the App Store. Device builds have to be signed, which requires the Apple
    Developer Program. With it, `npx eas-cli@latest build -p ios --profile production` and
    `npx eas-cli@latest submit` also run entirely in the cloud, with no Mac. The free EAS
    plan limits the number of builds per month.

!!! info "What about a local virtual iPhone or macOS?"
    Emulating an iPhone or virtualizing macOS on Linux/WSL was researched and
    **discarded**, for licensing and technical maturity reasons. See the full analysis in
    [Research: virtual iPhone and macOS](ios-virtualization.md).

## Recap

- A `simulator` profile with `"ios": { "simulator": true }` in `eas.json`.
- `npx eas-cli@latest build -p ios --profile simulator` builds in the cloud.
- Run it on Appetize.io in the browser, or on a Mac simulator with `build:run`.
- Free options and automated tests with Maestro: [Test iOS from Windows](ios-from-windows.md).
