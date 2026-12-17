import type { ReactNode } from 'react';

/**
 * Props of {@link ConditionalWrapper}. Same API as the web SDK.
 */
export type ConditionalWrapperProps = {
  /** When `true`, the children are passed through `wrapper`. */
  condition: boolean;
  /** Wrapping function applied to the children when `condition` is `true`. */
  wrapper: (children: ReactNode) => ReactNode;
  /** Content that may be wrapped. */
  children: ReactNode;
};

/**
 * Conditionally wraps its children with `wrapper`: renders `wrapper(children)`
 * when `condition` is `true`, otherwise the children unchanged. Avoids
 * duplicating a subtree just to add an optional wrapper (a `Pressable`, a
 * `Card`). Renders no host view of its own, so text children still need a
 * `Text` around them on native, as anywhere in React Native.
 *
 * @example
 * <ConditionalWrapper condition={Boolean(onPress)} wrapper={(c) => <Pressable onPress={onPress}>{c}</Pressable>}>
 *   <Avatar name="Ada" />
 * </ConditionalWrapper>
 */
export function ConditionalWrapper({
  condition,
  wrapper,
  children,
}: ConditionalWrapperProps): ReactNode {
  return condition ? wrapper(children) : <>{children}</>;
}
