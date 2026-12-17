import { render, type RenderOptions } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { createTempestWrapper, type TempestTestProvidersOptions } from './TempestTestProviders';

/** Options of {@link renderWithTempestProviders}. */
export type RenderWithTempestProvidersOptions = RenderOptions & {
  /** Overrides for the providers (see `createTempestWrapper`). */
  providers?: TempestTestProvidersOptions;
};

/**
 * `render` from `@testing-library/react-native`, inside `TempestProvider` with
 * in-memory storage and a mock camera, so components that call `useTheme`,
 * `useStyles` or `useUserPreferences` render without hand-written providers.
 * A `wrapper` passed in `options` is mounted inside the providers.
 *
 * Native-only addition (the web SDK's `testing` subpath ships only
 * `createMockHandlers`). It is exported from the `testing` entry, never from the
 * root, so app bundles do not pull in the testing library. The host's Jest
 * setup must still mock `react-native-gesture-handler` and
 * `react-native-safe-area-context` (their own `jestSetup` / mocks do it).
 *
 * @param ui The element under test.
 * @param options RNTL render options plus `providers`.
 * @returns RNTL's render result (a promise, as `render` is async in RNTL 14).
 *
 * @example
 * const { getByText } = await renderWithTempestProviders(<Badge label="Novo" />, {
 *   providers: { initialThemePreference: 'dark' },
 * });
 */
export function renderWithTempestProviders(
  ui: ReactElement,
  { providers, wrapper: Inner, ...options }: RenderWithTempestProvidersOptions = {}
): ReturnType<typeof render> {
  const Providers = createTempestWrapper(providers);
  const Wrapper = Inner
    ? function TempestNestedWrapper({ children }: { children: ReactElement }) {
        return (
          <Providers>
            <Inner>{children}</Inner>
          </Providers>
        );
      }
    : Providers;
  return render(ui, { ...options, wrapper: Wrapper });
}
