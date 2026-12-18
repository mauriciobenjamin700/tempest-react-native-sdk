import { act, renderHook } from '@testing-library/react-native';
import { usePagination } from '../usePagination';

describe('usePagination', () => {
  it('starts at page 1 with size 50 by default', async () => {
    const { result } = await renderHook(() => usePagination());
    expect(result.current.page).toBe(1);
    expect(result.current.size).toBe(50);
  });

  it('respects initial values', async () => {
    const { result } = await renderHook(() => usePagination(3, 25));
    expect(result.current.page).toBe(3);
    expect(result.current.size).toBe(25);
  });

  it('setPage / setSize update state', async () => {
    const { result } = await renderHook(() => usePagination());
    await act(() => result.current.setPage(5));
    await act(() => result.current.setSize(10));
    expect(result.current.page).toBe(5);
    expect(result.current.size).toBe(10);
  });

  it('reset returns page to 1, keeps size', async () => {
    const { result } = await renderHook(() => usePagination(1, 25));
    await act(() => result.current.setPage(7));
    await act(() => result.current.reset());
    expect(result.current.page).toBe(1);
    expect(result.current.size).toBe(25);
  });
});
