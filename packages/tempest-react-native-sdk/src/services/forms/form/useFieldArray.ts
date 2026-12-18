import { useId, useState } from 'react';

import type { Control } from './createFormControl';
import { useResolvedControl, useWatch } from './hooks';
import { getPath } from './paths';
import type { FieldPath, FieldValues } from './types';

/** One item of `fields`: the value plus a stable key under `keyName`. */
export type FieldArrayWithId<TItem = Record<string, unknown>> = TItem & Record<string, string>;

/** Options of `useFieldArray`. */
export interface UseFieldArrayProps<TValues extends FieldValues = FieldValues> {
  name: FieldPath<TValues>;
  control?: Control<TValues>;
  keyName?: string;
}

/** What `useFieldArray` returns. Same operations as react-hook-form. */
export interface UseFieldArrayReturn<TItem = Record<string, unknown>> {
  fields: FieldArrayWithId<TItem>[];
  append: (value: TItem | TItem[]) => void;
  prepend: (value: TItem | TItem[]) => void;
  insert: (index: number, value: TItem | TItem[]) => void;
  remove: (index?: number | number[]) => void;
  update: (index: number, value: TItem) => void;
  replace: (values: TItem[]) => void;
  move: (from: number, to: number) => void;
  swap: (a: number, b: number) => void;
}

let nextKey = 0;
const newKey = (): string => `field-${(nextKey += 1)}`;

/**
 * Manages a dynamic list field (`items.0.name`, `items.1.name`...). Each
 * item keeps a stable `id` (or `keyName`) to use as the React `key`.
 *
 * @param props - The array field name, control and key name.
 * @returns The fields and the list operations.
 */
export function useFieldArray<TItem = Record<string, unknown>, TValues extends FieldValues = FieldValues>(
  props: UseFieldArrayProps<TValues>
): UseFieldArrayReturn<TItem> {
  const { name, keyName = 'id' } = props;
  const control = useResolvedControl(props.control);
  const raw = useWatch({ control, name });
  const items = (Array.isArray(raw) ? raw : []) as TItem[];
  const baseId = useId();
  const [storedKeys, setStoredKeys] = useState<string[]>([]);
  const keys = items.map((_, index) => storedKeys[index] ?? `${baseId}-${index}`);

  const commit = (next: TItem[], nextKeys: string[]): void => {
    setStoredKeys(nextKeys);
    control.setValue(name, next, { shouldDirty: true });
  };
  const list = (value: TItem | TItem[]): TItem[] => (Array.isArray(value) ? value : [value]);
  const current = (): TItem[] => {
    const found = getPath(control.getSnapshot().values, name);
    return Array.isArray(found) ? [...(found as TItem[])] : [];
  };

  return {
    fields: items.map((item, index) => ({ ...(item as object), [keyName]: keys[index] }) as FieldArrayWithId<TItem>),
    append: (value) => {
      const added = list(value);
      commit([...current(), ...added], [...keys, ...added.map(newKey)]);
    },
    prepend: (value) => {
      const added = list(value);
      commit([...added, ...current()], [...added.map(newKey), ...keys]);
    },
    insert: (index, value) => {
      const added = list(value);
      const next = current();
      const nextKeys = [...keys];
      next.splice(index, 0, ...added);
      nextKeys.splice(index, 0, ...added.map(newKey));
      commit(next, nextKeys);
    },
    remove: (index) => {
      if (index === undefined) {
        commit([], []);
        return;
      }
      const drop = new Set(Array.isArray(index) ? index : [index]);
      commit(
        current().filter((_, i) => !drop.has(i)),
        keys.filter((_, i) => !drop.has(i))
      );
    },
    update: (index, value) => {
      const next = current();
      next[index] = value;
      commit(next, [...keys]);
    },
    replace: (values) => commit([...values], values.map(newKey)),
    move: (from, to) => {
      const next = current();
      const nextKeys = [...keys];
      next.splice(to, 0, ...next.splice(from, 1));
      nextKeys.splice(to, 0, ...nextKeys.splice(from, 1));
      commit(next, nextKeys);
    },
    swap: (a, b) => {
      const next = current();
      const nextKeys = [...keys];
      [next[a], next[b]] = [next[b], next[a]];
      [nextKeys[a], nextKeys[b]] = [nextKeys[b], nextKeys[a]];
      commit(next, nextKeys);
    },
  };
}
