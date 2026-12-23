/**
 * Thrown by a {@link withSession} wrapper when the session changed (logout,
 * another account signed in) while the wrapped operation ran. It is an abort,
 * not a failure: `ErrorState` already renders nothing for it, matched by name.
 */
export class SessionSupersededError extends Error {
  constructor() {
    super('A sessão mudou antes de a operação terminar.');
    this.name = 'SessionSupersededError';
  }
}

/** Anything that can tell which session is current. */
export interface SessionScope {
  /** Key of the current session, or `null` when signed out. */
  sessionKey: () => string | null;
}

function superseded(scope: SessionScope, started: string): boolean {
  try {
    return scope.sessionKey() !== started;
  } catch {
    return true;
  }
}

/**
 * Bind an async operation to the session it started under: when the session
 * key changed by the time it settles, its result (or error) is discarded and
 * {@link SessionSupersededError} is thrown, so a response for account A never
 * lands in account B's screen. Same signature as the web SDK's `withSession`.
 *
 * Pass the `createTempestAuth` preset itself as the scope (its `sessionKey()`
 * changes with every sign-in), or any {@link SessionScope} — e.g. one reading
 * the user id from a hand-built `createAuthStore`. An operation started while
 * signed out is not guarded.
 *
 * @param scope - Reads the current session key.
 * @param fn - The operation to guard.
 * @returns The guarded operation.
 */
export function withSession<TArgs extends unknown[], TResult>(
  scope: SessionScope,
  fn: (...args: TArgs) => TResult | PromiseLike<TResult>
): (...args: TArgs) => Promise<Awaited<TResult>> {
  return async (...args: TArgs): Promise<Awaited<TResult>> => {
    const started = scope.sessionKey();
    let result: Awaited<TResult>;
    try {
      result = await fn(...args);
    } catch (error) {
      if (started !== null && superseded(scope, started)) throw new SessionSupersededError();
      throw error;
    }
    if (started !== null && superseded(scope, started)) throw new SessionSupersededError();
    return result;
  };
}
