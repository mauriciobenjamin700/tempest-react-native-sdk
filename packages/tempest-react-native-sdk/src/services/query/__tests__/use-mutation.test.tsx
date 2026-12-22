import { act, render, renderHook } from '@testing-library/react-native';
import { useEffect, type ReactNode } from 'react';

import { QueryClient } from '../client/QueryClient';
import { useMutation, type UseMutationOptions } from '../client/useMutation';
import { QueryProvider } from '../QueryProvider';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryProvider client={new QueryClient()}>{children}</QueryProvider>
);

describe('useMutation (#93)', () => {
  test('mutate and mutateAsync keep their identity across renders', async () => {
    const { result, rerender } = await renderHook(
      ({ label }: { label: string }) => useMutation({ mutationFn: async (value: string) => `${label}:${value}` }),
      { wrapper, initialProps: { label: 'a' } },
    );
    const { mutate, mutateAsync } = result.current;
    await rerender({ label: 'b' });

    expect(result.current.mutate).toBe(mutate);
    expect(result.current.mutateAsync).toBe(mutateAsync);
    let data: string | undefined;
    await act(async () => {
      data = await result.current.mutateAsync('x');
    });
    expect(data).toBe('b:x');
  });

  test.each<'onSuccess' | 'onSettled'>(['onSuccess', 'onSettled'])(
    'an error thrown in %s does not call onError and runs onSettled once',
    async (failing) => {
      const boom = new Error(`${failing} failed`);
      const onError = jest.fn();
      const onSettled = jest.fn(() => {
        if (failing === 'onSettled') throw boom;
      });
      const options: UseMutationOptions<string, string> = {
        mutationFn: async (value) => value,
        onSuccess: () => {
          if (failing === 'onSuccess') throw boom;
        },
        onError,
        onSettled,
      };
      const { result } = await renderHook(() => useMutation(options), { wrapper });

      await act(async () => {
        await expect(result.current.mutateAsync('x')).rejects.toBe(boom);
      });

      expect(onError).not.toHaveBeenCalled();
      expect(onSettled).toHaveBeenCalledTimes(1);
      expect(onSettled).toHaveBeenCalledWith('x', null, 'x', undefined);
    },
  );

  test('a child effect in the same commit runs the latest options', async () => {
    const seen: string[] = [];
    const client = new QueryClient();
    const Child = ({ run, label }: { run: (value: string) => Promise<string>; label: string }) => {
      useEffect(() => {
        void run(label).then((value) => seen.push(value));
      }, [run, label]);
      return null;
    };
    const Host = ({ label }: { label: string }) => {
      const mutation = useMutation({ mutationFn: async (value: string) => `${label}:${value}` });
      return <Child run={mutation.mutateAsync} label={label} />;
    };
    const tree = (label: string) => (
      <QueryProvider client={client}>
        <Host label={label} />
      </QueryProvider>
    );

    const screen = await render(tree('a'));
    await screen.rerender(tree('b'));
    await act(async () => undefined);

    expect(seen).toEqual(['a:a', 'b:b']);
  });

  test('an error thrown in onError still runs onSettled and is what rejects and is stored', async () => {
    const failure = new Error('write failed');
    const boom = new Error('onError failed');
    const onSettled = jest.fn();
    const options: UseMutationOptions<string, string> = {
      mutationFn: async () => {
        throw failure;
      },
      onError: () => {
        throw boom;
      },
      onSettled,
    };
    const { result } = await renderHook(() => useMutation(options), { wrapper });

    await act(async () => {
      await expect(result.current.mutateAsync('x')).rejects.toBe(boom);
    });

    expect(onSettled).toHaveBeenCalledTimes(1);
    expect(onSettled).toHaveBeenCalledWith(undefined, failure, 'x', undefined);
    expect(result.current.error).toBe(boom);
    expect(result.current.status).toBe('error');
  });
});

