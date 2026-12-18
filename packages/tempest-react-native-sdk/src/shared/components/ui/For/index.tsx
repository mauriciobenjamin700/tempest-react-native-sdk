import { Fragment, type ReactNode } from 'react';

/**
 * Props of {@link For}. Same API as the web SDK.
 */
export type ForProps<T> = {
  /** The collection to iterate over. */
  each: readonly T[];
  /** Render function called for each item with its index. */
  children: (item: T, index: number) => ReactNode;
  /** Rendered when `each` is empty. Defaults to `null`. */
  fallback?: ReactNode;
};

/**
 * Typed, JSX-friendly list renderer: calls `children(item, index)` for every
 * entry of `each`, or renders `fallback` when it is empty. Items are keyed by
 * index, like the web SDK; for long or reorderable lists prefer `FlatList`,
 * which virtualizes and keys by id.
 *
 * @example
 * <For each={users} fallback={<EmptyState title="Ninguém aqui" />}>
 *   {(user) => <ListTile title={user.name} />}
 * </For>
 */
export function For<T>({ each, children, fallback = null }: ForProps<T>): ReactNode {
  if (each.length === 0) {
    return <>{fallback}</>;
  }
  return (
    <>
      {each.map((item, index) => (
        <Fragment key={index}>{children(item, index)}</Fragment>
      ))}
    </>
  );
}
