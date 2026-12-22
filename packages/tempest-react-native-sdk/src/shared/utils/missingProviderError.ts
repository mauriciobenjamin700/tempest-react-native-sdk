/**
 * A hook that needs a provider was called outside of it.
 *
 * React Native only: the web SDK throws a plain `Error` with the same
 * message. The class and its `hook`/`provider` fields let an error boundary
 * or a test tell a wiring mistake apart from a runtime failure without
 * parsing the message. `name` is a literal string: minifiers rename classes.
 */
export class MissingProviderError extends Error {
  /** The hook that was called, e.g. `"useToast"`. */
  readonly hook: string;
  /** The provider it needs, e.g. `"ToastProvider"`. */
  readonly provider: string;

  /**
   * @param hook The hook that was called.
   * @param provider The provider component it must be rendered under.
   */
  constructor(hook: string, provider: string) {
    super(`${hook} must be used inside a <${provider}>`);
    this.name = 'MissingProviderError';
    this.hook = hook;
    this.provider = provider;
  }
}
