let configuredDevBuild: boolean | undefined;

/**
 * Overrides whether the SDK treats the build as development, which turns its
 * once-per-cause `console.warn` diagnostics (withheld credential, missing CSRF
 * token) on or off. `undefined` restores detection. Same contract as the web
 * SDK; detection reads React Native's `__DEV__` instead of `NODE_ENV`.
 *
 * @param value - `true`/`false` to force, `undefined` to detect.
 */
export function setDevBuild(value: boolean | undefined): void {
  configuredDevBuild = value;
}

/**
 * Whether SDK diagnostics should print.
 *
 * @returns The override from {@link setDevBuild}, else `__DEV__`.
 */
export function isDevBuild(): boolean {
  if (configuredDevBuild !== undefined) return configuredDevBuild;
  return typeof __DEV__ !== 'undefined' && __DEV__;
}
