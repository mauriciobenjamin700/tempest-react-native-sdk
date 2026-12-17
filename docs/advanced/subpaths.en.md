# Subpaths and peer dependencies

In the tutorial you imported from `tempest-react-native-sdk`, `/ui`, `/layouts`,
`/http`... Here is why the package is shaped like that and how it affects your bundle and
your dependencies. 📦

## The problem with a single barrel

Picture a package that exports everything from one file. To build the bundle, Metro has
to **resolve every import** of that file, including the one for a video player you never
render. If `expo-video` isn't installed, the bundle breaks with
`Unable to resolve module expo-video`.

Result: every app would have to install every native module the SDK uses somewhere, even
the ones it doesn't use.

## The solution: one entry per domain

Each `src/sdk/<name>.ts` file in the package becomes a subpath published in the
`package.json` `exports` field:

```json title="package.json (package excerpt)"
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

When you write `import { Button } from 'tempest-react-native-sdk/ui'`, Metro only follows
the import graph of `ui.js`. The modules of `/media`, `/camera` or `/ios` don't even come
into play: they don't need to be installed and don't go into the bundle.

- **ESM** (`import`) for Metro, **CommonJS** (`require`) for Jest and Node, and **types**
  (`types`) for TypeScript, one set per subpath.
- `"sideEffects": false` lets the bundler drop what isn't used inside a subpath.

## Why the root is minimal

The root (`tempest-react-native-sdk`) is imported by **every** app, so it only holds what
every app needs: theme and tokens, `TempestProvider`/`AppProviders`, `useTheme`/
`useStyles`/`useThemeMode`, `useUserPreferences` and storage. That's why the required
peers are few.

## Required and optional peers

The package declares every native module as a `peerDependency`. Those used by only some
subpaths are marked optional in `peerDependenciesMeta`, so npm doesn't complain if you
don't install them. The full table, generated from the code, is in
[Installation](../installation.md#optional-peer-dependencies), and each section of the
[Reference](../reference/subpaths.md) repeats its subpath's list.

!!! tip "How to know what to install"
    When you import a new subpath, check its row in the table and run `npx expo install`
    with the listed packages. If you forget, the Metro error names the exact package.

??? info "How the table is generated"
    `npm run docs:reference` (`scripts/gen-subpath-reference.mjs`) reads each entry in
    `packages/tempest-react-native-sdk/src/sdk/`, walks the runtime imports (type-only
    imports don't count, since Babel erases them) and matches the external packages
    against the optional peers in `package.json`. A Jest test fails if the committed page
    is out of date.

## Rules for picking the import

- Always import from the domain subpath: `/ui` for components, `/hooks` for utility
  hooks, `/http` for the HTTP client.
- Components and hooks that depend on a native module live in that module's domain:
  `useGeolocation` in `/geo`, `useClipboard` in `/share`, players in `/media`.
- `/ios` and `/android` are separate on purpose; see the
  [Platform contract](platform-contract.md).

## Recap

- One subpath per domain: Metro only resolves and bundles what you import.
- The root is minimal, so the required peers are few.
- Optional peers are only needed for the subpaths that use them.
