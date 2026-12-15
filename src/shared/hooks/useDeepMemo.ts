/* eslint-disable react-hooks/refs -- the structural cache is read and written during render by design (see the JSDoc) */
import { useRef } from 'react';

import { deepEqual } from './deepEqual';

/**
 * Memoizes a value with a structural equality check.
 *
 * Use when an object or array created during render feeds effect
 * dependencies and only its reference changes between renders. `Set`, `Map`,
 * `Date`, `RegExp` and binary buffers compare by content.
 *
 * The cache is a ref read and written during render; the write is idempotent,
 * so a discarded render cannot change the result. Same API as the web SDK's
 * `useDeepMemo`.
 *
 * @param value The value to memoize.
 * @returns The previous reference while `value` is structurally equal to it.
 */
export function useDeepMemo<T>(value: T): T {
  const ref = useRef<T>(value);
  if (!deepEqual(ref.current, value)) {
    ref.current = value;
  }
  return ref.current;
}
