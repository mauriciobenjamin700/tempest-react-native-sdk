import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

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
});
