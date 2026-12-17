type KeyBuilder = (...args: never[]) => readonly unknown[];

/** Key factory output: `all` plus one entry per builder, all prefixed by the scope. */
export type QueryKeys<TKey extends string, TEntries> = { all: readonly [TKey] } & {
  [K in keyof TEntries]: TEntries[K] extends (...args: infer A) => infer R
    ? R extends readonly unknown[]
      ? (...args: A) => readonly [TKey, ...R]
      : never
    : TEntries[K] extends readonly unknown[]
      ? readonly [TKey, ...TEntries[K]]
      : never;
};

/**
 * Builds a typed query-key factory scoped by `scope`, so every key of a
 * resource shares a prefix that `invalidateQueries({ queryKey: keys.all })`
 * hits at once.
 *
 * @example
 * const users = createQueryKeys('users', { list: (page: number) => ['list', page], me: ['me'] });
 * users.list(2); // ['users', 'list', 2]
 *
 * @param scope - The resource prefix.
 * @param entries - Builders or static tails.
 * @returns The key factory.
 */
export function createQueryKeys<TKey extends string, TEntries extends Record<string, KeyBuilder | readonly unknown[]>>(
  scope: TKey,
  entries: TEntries
): QueryKeys<TKey, TEntries> {
  const output: Record<string, unknown> = { all: [scope] };
  for (const [name, entry] of Object.entries(entries)) {
    output[name] =
      typeof entry === 'function'
        ? (...args: unknown[]) => [scope, ...(entry as (...a: unknown[]) => readonly unknown[])(...args)]
        : [scope, ...entry];
  }
  return output as QueryKeys<TKey, TEntries>;
}
