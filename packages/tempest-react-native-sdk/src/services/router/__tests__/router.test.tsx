import { act, fireEvent, render, renderHook } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { RouteGuard } from '../RouteGuard';
import { useReturnTo } from '../useReturnTo';
import { useUrlState } from '../useUrlState';
import { currentLocation, safeReturnPath } from '../returnPath';

const mockRouter = { replace: jest.fn(), push: jest.fn(), setParams: jest.fn() };
const mockNavigation = { setParams: jest.fn() };
let mockParams: Record<string, string | string[]> = {};

jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    useRouter: () => mockRouter,
    useLocalSearchParams: () => mockParams,
    useNavigation: () => mockNavigation,
    useGlobalSearchParams: () => ({ id: '7', page: '2' }),
    usePathname: () => '/orders/7',
    useSegments: () => ['orders', '[id]'],
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
  };
});

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
});

describe('RouteGuard', () => {
  test('renders children, fallback or redirects', async () => {
    const { getByText, rerender } = await render(
      <RouteGuard when="pending" fallback={<Text>carregando</Text>}>
        <Text>área</Text>
      </RouteGuard>
    );
    expect(getByText('carregando')).toBeTruthy();
    await rerender(
      <RouteGuard when>
        <Text>área</Text>
      </RouteGuard>
    );
    expect(getByText('área')).toBeTruthy();
    await rerender(
      <RouteGuard when={false} redirectTo="/login" replace={false}>
        <Text>área</Text>
      </RouteGuard>
    );
    expect(mockRouter.push).toHaveBeenCalledWith('/login');
  });

  test('preserveFrom sends the blocked location as the from param', async () => {
    await render(
      <RouteGuard when={false} redirectTo="/login" preserveFrom>
        <Text>área</Text>
      </RouteGuard>
    );
    expect(mockRouter.replace).toHaveBeenCalledWith({
      pathname: '/login',
      params: { from: '/orders/7?page=2' },
    });
  });
});

describe('return path', () => {
  test('accepts only in-app paths', () => {
    expect(safeReturnPath('/orders?page=2')).toBe('/orders?page=2');
    expect(safeReturnPath('//evil.example')).toBeNull();
    expect(safeReturnPath('/\\evil.example')).toBeNull();
    expect(safeReturnPath('https://evil.example')).toBeNull();
    expect(safeReturnPath(42)).toBeNull();
    expect(currentLocation('/a', ['a'], { q: ['x', 'y z'] })).toBe('/a?q=x&q=y%20z');
  });

  test('useReturnTo validates the from param', async () => {
    mockParams = { from: '/orders' };
    expect((await renderHook(() => useReturnTo('/home'))).result.current).toBe('/orders');
    mockParams = { from: '//evil.example' };
    expect((await renderHook(() => useReturnTo('/home'))).result.current).toBe('/home');
  });
});

describe('useUrlState', () => {
  function Screen() {
    const { state, set, reset } = useUrlState({ busca: '', pagina: 1, ativo: false as boolean });
    return (
      <>
        <Text>{`${state.busca}|${state.pagina}|${state.ativo}`}</Text>
        <Pressable onPress={() => { set({ busca: 'abc' }); set({ pagina: 1, ativo: true }); }}>
          <Text>filtrar</Text>
        </Pressable>
        <Pressable onPress={() => reset(['busca'])}>
          <Text>limpar</Text>
        </Pressable>
      </>
    );
  }

  test('a boolean default is typed boolean, not its literal, so it can be flipped', async () => {
    const { result } = await renderHook(() =>
      useUrlState({ archived: false, sort: 'asc' as 'asc' | 'desc', pagina: 1 })
    );
    const archived: boolean = result.current.state.archived;
    const flipped: boolean extends typeof result.current.state.archived ? true : false = true;
    const sortKeepsUnion: typeof result.current.state.sort extends 'asc' | 'desc' ? true : false = true;
    expect([archived, flipped, sortKeepsUnion]).toEqual([false, true, true]);
    await act(async () => {
      result.current.set({ archived: true, sort: 'desc' });
    });
    expect(mockNavigation.setParams).toHaveBeenCalledWith({ archived: 'true', sort: 'desc' });
  });

  test('parses by default type and merges one tick into one update', async () => {
    mockParams = { pagina: 'abc', ativo: 'true', busca: 'x', other: 'kept' };
    const { getByText } = await render(<Screen />);
    expect(getByText('x|1|true')).toBeTruthy();
    await act(async () => {
      fireEvent.press(getByText('filtrar'));
    });
    expect(mockNavigation.setParams).toHaveBeenCalledTimes(1);
    expect(mockNavigation.setParams).toHaveBeenCalledWith({ busca: 'abc', pagina: undefined, ativo: 'true' });
    await act(async () => {
      fireEvent.press(getByText('limpar'));
    });
    expect(mockNavigation.setParams).toHaveBeenLastCalledWith({ busca: undefined });
    expect(mockRouter.setParams).not.toHaveBeenCalled();
  });
});
