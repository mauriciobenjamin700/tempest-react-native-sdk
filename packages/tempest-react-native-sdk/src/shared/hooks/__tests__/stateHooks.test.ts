import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useAsync } from '../useAsync';
import { useCounter } from '../useCounter';
import { useDisclosure } from '../useDisclosure';
import { useIsFirstRender } from '../useIsFirstRender';
import { useLatestRef } from '../useLatestRef';
import { usePrevious } from '../usePrevious';
import { useStableCallback } from '../useStableCallback';
import { useToggle } from '../useToggle';

describe('useToggle', () => {
  it('defaults to false and respects the initial value', async () => {
    const off = await renderHook(() => useToggle());
    expect(off.result.current[0]).toBe(false);
    const on = await renderHook(() => useToggle(true));
    expect(on.result.current[0]).toBe(true);
  });

  it('toggle flips the value', async () => {
    const { result } = await renderHook(() => useToggle());
    await act(() => result.current[1].toggle());
    expect(result.current[0]).toBe(true);
    await act(() => result.current[1].toggle());
    expect(result.current[0]).toBe(false);
  });

  it('setTrue / setFalse / set', async () => {
    const { result } = await renderHook(() => useToggle());
    await act(() => result.current[1].setTrue());
    expect(result.current[0]).toBe(true);
    await act(() => result.current[1].setFalse());
    expect(result.current[0]).toBe(false);
    await act(() => result.current[1].set(true));
    expect(result.current[0]).toBe(true);
  });
});

describe('useCounter', () => {
  it('defaults to 0', async () => {
    const { result } = await renderHook(() => useCounter());
    expect(result.current[0]).toBe(0);
  });

  it('increments and decrements', async () => {
    const { result } = await renderHook(() => useCounter(5));
    await act(() => result.current[1].increment());
    expect(result.current[0]).toBe(6);
    await act(() => result.current[1].decrement());
    expect(result.current[0]).toBe(5);
  });

  it('clamps to max and min', async () => {
    const upper = await renderHook(() => useCounter(0, { max: 1 }));
    await act(() => upper.result.current[1].increment());
    await act(() => upper.result.current[1].increment());
    expect(upper.result.current[0]).toBe(1);
    const lower = await renderHook(() => useCounter(0, { min: 0 }));
    await act(() => lower.result.current[1].decrement());
    expect(lower.result.current[0]).toBe(0);
  });

  it('clamps the initial value, set, and reset', async () => {
    const clamped = await renderHook(() => useCounter(100, { min: 0, max: 10 }));
    expect(clamped.result.current[0]).toBe(10);
    const { result } = await renderHook(() => useCounter(5, { min: 0, max: 10 }));
    await act(() => result.current[1].set(50));
    expect(result.current[0]).toBe(10);
    await act(() => result.current[1].reset());
    expect(result.current[0]).toBe(5);
  });
});

describe('useDisclosure', () => {
  it('defaults to closed and respects the initial value', async () => {
    expect((await renderHook(() => useDisclosure())).result.current[0]).toBe(false);
    expect((await renderHook(() => useDisclosure(true))).result.current[0]).toBe(true);
  });

  it('open / close / toggle', async () => {
    const { result } = await renderHook(() => useDisclosure());
    await act(() => result.current[1].open());
    expect(result.current[0]).toBe(true);
    await act(() => result.current[1].close());
    expect(result.current[0]).toBe(false);
    await act(() => result.current[1].toggle());
    expect(result.current[0]).toBe(true);
  });

  it('keeps the handlers stable across renders', async () => {
    const { result, rerender } = await renderHook(() => useDisclosure());
    const first = result.current[1];
    await rerender(undefined);
    expect(result.current[1]).toBe(first);
  });
});

describe('useAsync', () => {
  it('starts idle', async () => {
    const { result } = await renderHook(() => useAsync(async () => 1));
    expect(result.current.status).toBe('idle');
    expect(result.current.isPending).toBe(false);
  });

  it('resolves to success with data', async () => {
    const { result } = await renderHook(() => useAsync(async () => 42));
    await act(async () => {
      await result.current.run();
    });
    expect(result.current.status).toBe('success');
    expect(result.current.isSuccess).toBe(true);
    expect(result.current.data).toBe(42);
  });

  it('captures an error', async () => {
    const err = new Error('boom');
    const { result } = await renderHook(() =>
      useAsync(async () => {
        throw err;
      })
    );
    await act(async () => {
      await result.current.run().catch(() => undefined);
    });
    expect(result.current.status).toBe('error');
    expect(result.current.isError).toBe(true);
    expect(result.current.error).toBe(err);
  });

  it('runs on mount with immediate and captures a rejection', async () => {
    const ok = await renderHook(() => useAsync(async () => 'x', [], { immediate: true }));
    await waitFor(() => expect(ok.result.current.status).toBe('success'));
    expect(ok.result.current.data).toBe('x');

    const failing = await renderHook(() =>
      useAsync(
        async () => {
          throw new Error('caiu no mount');
        },
        [],
        { immediate: true }
      )
    );
    await waitFor(() => expect(failing.result.current.status).toBe('error'));
    expect((failing.result.current.error as Error).message).toBe('caiu no mount');
  });

  it('reset returns to idle and discards an in-flight run', async () => {
    let resolve: (value: number) => void = () => undefined;
    const { result } = await renderHook(() =>
      useAsync(() => new Promise<number>((done) => (resolve = done)))
    );
    let pending: Promise<number> = Promise.resolve(0);
    await act(() => {
      pending = result.current.run();
    });
    expect(result.current.isPending).toBe(true);
    await act(() => result.current.reset());
    await act(async () => {
      resolve(7);
      await pending;
    });
    expect(result.current.status).toBe('idle');
    expect(result.current.data).toBeUndefined();
  });
});

describe('useLatestRef', () => {
  it('tracks the newest value and keeps the same ref object', async () => {
    const { result, rerender } = await renderHook(
      ({ value }: { value: number }) => useLatestRef(value),
      { initialProps: { value: 1 } }
    );
    const first = result.current;
    expect(first.current).toBe(1);
    await rerender({ value: 2 });
    expect(result.current).toBe(first);
    expect(result.current.current).toBe(2);
  });

  it('is current when a closure created on mount reads it later', async () => {
    let read: (() => number) | undefined;
    const { rerender } = await renderHook(
      ({ value }: { value: number }) => {
        const ref = useLatestRef(value);
        read ??= () => ref.current;
        return null;
      },
      { initialProps: { value: 10 } }
    );
    expect(read?.()).toBe(10);
    await rerender({ value: 20 });
    expect(read?.()).toBe(20);
  });
});

describe('useStableCallback', () => {
  it('keeps the identity stable and invokes the latest callback', async () => {
    const { result, rerender } = await renderHook(
      ({ fn }: { fn: () => number }) => useStableCallback(fn),
      { initialProps: { fn: () => 1 } }
    );
    const first = result.current;
    expect(first()).toBe(1);
    await rerender({ fn: () => 99 });
    expect(result.current).toBe(first);
    expect(result.current()).toBe(99);
  });
});

describe('usePrevious', () => {
  it('returns undefined first, then the previous value', async () => {
    const a = { id: 1 };
    const b = { id: 2 };
    const { result, rerender } = await renderHook(
      ({ value }: { value: { id: number } }) => usePrevious(value),
      { initialProps: { value: a } }
    );
    expect(result.current).toBeUndefined();
    await rerender({ value: b });
    expect(result.current).toBe(a);
    await rerender({ value: { id: 3 } });
    expect(result.current).toBe(b);
  });
});

describe('useIsFirstRender', () => {
  it('is true on the first render and false after', async () => {
    const { result, rerender } = await renderHook(() => useIsFirstRender());
    expect(result.current).toBe(true);
    await rerender(undefined);
    expect(result.current).toBe(false);
    await rerender(undefined);
    expect(result.current).toBe(false);
  });
});
