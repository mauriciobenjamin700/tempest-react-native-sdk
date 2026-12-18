import { renderHook } from '@testing-library/react-native';
import { useClientFilter } from '../useClientFilter';

type Item = { name: string; email: string };
const items: Item[] = [
  { name: 'Alice', email: 'a@b.com' },
  { name: 'Bob', email: 'bob@x.com' },
  { name: 'Carol', email: 'carol@x.com' },
];

describe('useClientFilter', () => {
  it('returns full list when search is empty', async () => {
    const { result } = await renderHook(() => useClientFilter(items, '', ['name']));
    expect(result.current).toHaveLength(3);
  });

  it('filters by keys (case-insensitive)', async () => {
    const { result } = await renderHook(() => useClientFilter(items, 'BOB', ['name', 'email']));
    expect(result.current).toEqual([items[1]]);
  });

  it('supports custom predicates', async () => {
    const { result } = await renderHook(() =>
      useClientFilter(items, 'x.com', (item, term) => item.email.includes(term))
    );
    expect(result.current).toHaveLength(2);
  });

  it("finds accented values from an unaccented term, so 'joao' finds 'João'", async () => {
    const people = [{ name: 'João' }, { name: 'Usuários' }, { name: 'Ana' }];
    const { result } = await renderHook(() => useClientFilter(people, 'joao', ['name']));
    expect(result.current).toEqual([people[0]]);
    const back = await renderHook(() => useClientFilter(people, 'USUÁRIOS', ['name']));
    expect(back.result.current).toEqual([people[1]]);
  });
});
