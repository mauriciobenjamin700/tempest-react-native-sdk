import { renderHook } from '@testing-library/react-native';

import { useDeepMemo } from '@/shared/hooks';
import { deepEqual } from '@/shared/hooks/deepEqual';

async function memoAcross(first: unknown, second: unknown): Promise<boolean> {
  const { result, rerender } = await renderHook(
    ({ value }: { value: unknown }) => useDeepMemo(value),
    { initialProps: { value: first } }
  );
  const initial = result.current;
  await rerender({ value: second });
  return result.current === initial;
}

describe('useDeepMemo', () => {
  it('keeps the reference while structurally equal', async () => {
    expect(await memoAcross({ a: 1, b: [1, 2] }, { a: 1, b: [1, 2] })).toBe(true);
  });

  it('hands a new reference when the structure changes', async () => {
    expect(await memoAcross({ a: 1 }, { a: 2 })).toBe(false);
    expect(await memoAcross([1, 2], { 0: 1, 1: 2 })).toBe(false);
    expect(await memoAcross([1, 2], [1, 2, 3])).toBe(false);
    expect(await memoAcross({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(await memoAcross({ a: 1 }, 5)).toBe(false);
    expect(await memoAcross(new Set(['ovino']), new Set(['caprino']))).toBe(false);
    expect(await memoAcross({ a: undefined }, { b: undefined })).toBe(false);
    expect(await memoAcross(new Array<unknown>(1), ['x'])).toBe(false);
  });
});

describe('deepEqual', () => {
  it('compares Sets by membership, any order, SameValueZero', () => {
    expect(deepEqual(new Set(['a']), new Set(['a', 'b']))).toBe(false);
    expect(deepEqual(new Set(['a', 'b']), new Set(['b', 'a']))).toBe(true);
    expect(deepEqual(new Set([NaN]), new Set([NaN]))).toBe(true);
    expect(deepEqual(new Set([{ a: 1 }]), new Set([{ a: 1 }]))).toBe(false);
  });

  it('compares Maps by keys and structural values', () => {
    expect(deepEqual(new Map([['a', 1]]), new Map())).toBe(false);
    expect(deepEqual(new Map([['a', 1]]), new Map([['b', 1]]))).toBe(false);
    expect(deepEqual(new Map([['a', 1]]), new Map([['a', 2]]))).toBe(false);
    expect(deepEqual(new Map([['a', { x: [1] }]]), new Map([['a', { x: [1] }]]))).toBe(true);
  });

  it('compares Dates, RegExps and binary data by content', () => {
    expect(deepEqual(new Date(0), new Date(1))).toBe(false);
    expect(deepEqual(new Date(0), new Date(0))).toBe(true);
    expect(deepEqual(new Date(Number.NaN), new Date(Number.NaN))).toBe(true);
    expect(deepEqual(/a/g, /a/i)).toBe(false);
    expect(deepEqual(/a/g, /a/g)).toBe(true);
    expect(deepEqual(new Uint8Array([1]).buffer, new Uint8Array([2]).buffer)).toBe(false);
    expect(
      deepEqual(new DataView(new Uint8Array([1]).buffer), new DataView(new Uint8Array([2]).buffer))
    ).toBe(false);
    expect(deepEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2]))).toBe(true);
  });

  it('never treats values of different types as equal', () => {
    expect(deepEqual(new Set(), {})).toBe(false);
    expect(deepEqual(new Map(), new Set())).toBe(false);
    expect(deepEqual(new Date(0), {})).toBe(false);
    expect(deepEqual(new Uint8Array([1]), new Int8Array([1]))).toBe(false);
  });

  it('compares keyless instances by identity and classes with fields structurally', () => {
    class Point {
      constructor(
        public x: number,
        public y: number
      ) {}
    }
    expect(deepEqual(new URL('https://a.test'), new URL('https://b.test'))).toBe(false);
    expect(deepEqual(new Point(1, 2), new Point(1, 2))).toBe(true);
    expect(deepEqual(new Point(1, 2), new Point(1, 3))).toBe(false);
  });

  it('compares key sets, not key counts', () => {
    expect(deepEqual({ a: 1, b: undefined }, { a: 1, c: undefined })).toBe(false);
    expect(deepEqual({ a: 1, b: { c: [1] } }, { b: { c: [1] }, a: 1 })).toBe(true);
  });

  it('tells array holes from values, symmetrically', () => {
    const holed: unknown[] = new Array<unknown>(2);
    holed[1] = 1;
    expect(deepEqual(['x'], new Array<unknown>(1))).toBe(false);
    expect(deepEqual(holed, [undefined, 1])).toBe(false);
    expect(deepEqual([undefined, 1], holed)).toBe(false);
    expect(deepEqual(new Array<unknown>(3), new Array<unknown>(3))).toBe(true);
  });
});
