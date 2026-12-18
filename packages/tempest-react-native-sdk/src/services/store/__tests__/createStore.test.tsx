import { act, render, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { createSelectors } from '../createSelectors';
import { createStore } from '../createStore';
import { createMemoryStorage } from '../../../storage/memoryStorage';

interface CounterState {
  count: number;
  label: string;
  inc: () => void;
  setCount: (n: number) => void;
}

const initializer = (set: (fn: (s: CounterState) => Partial<CounterState>) => void) => ({
  count: 0,
  label: 'a',
  inc: () => set((s) => ({ count: s.count + 1 })),
  setCount: (n: number) => set(() => ({ count: n })),
});

describe('createStore', () => {
  it('updates state through actions and notifies subscribers with the previous state', () => {
    const useStore = createStore<CounterState>(initializer);
    const listener = jest.fn();
    useStore.subscribe(listener);
    useStore.getState().inc();
    expect(useStore.getState().count).toBe(1);
    expect(listener.mock.calls[0][0].count).toBe(1);
    expect(listener.mock.calls[0][1].count).toBe(0);
    expect(useStore.getInitialState().count).toBe(0);
  });

  it('replaces the state when replace is true', () => {
    const useStore = createStore<{ a?: number; b?: number }>(() => ({ a: 1 }));
    useStore.setState({ b: 2 });
    expect(useStore.getState()).toEqual({ a: 1, b: 2 });
    useStore.setState({ b: 3 }, true);
    expect(useStore.getState()).toEqual({ b: 3 });
  });

  it('re-renders a component reading a selected slice', async () => {
    const useStore = createStore<CounterState>(initializer);
    function Counter() {
      const count = useStore((s) => s.count);
      return <Text>count:{count}</Text>;
    }
    await render(<Counter />);
    expect(screen.getByText('count:0')).toBeTruthy();
    await act(async () => useStore.getState().setCount(5));
    expect(screen.getByText('count:5')).toBeTruthy();
  });

  it('persists the partialized state and rehydrates a new instance', async () => {
    const storage = createMemoryStorage();
    const options = {
      persist: { name: 'counter', storage, partialize: (s: CounterState) => ({ count: s.count }) },
    };
    const first = createStore<CounterState>(initializer, options);
    await waitFor(() => expect(first.persist?.hasHydrated()).toBe(true));
    first.getState().setCount(42);
    await waitFor(async () => expect(await storage.getItem('counter')).toBe('{"state":{"count":42},"version":0}'));

    const second = createStore<CounterState>(initializer, options);
    await waitFor(() => expect(second.getState().count).toBe(42));
    expect(second.getState().label).toBe('a');
  });

  it('runs migrate when the stored version differs', async () => {
    const storage = createMemoryStorage({ v: JSON.stringify({ state: { total: 9 }, version: 1 }) });
    const migrate = jest.fn((persisted: unknown) => ({ count: (persisted as { total: number }).total }));
    const useStore = createStore<CounterState>(initializer, {
      persist: { name: 'v', storage, version: 2, migrate },
    });
    const finished = jest.fn();
    useStore.persist?.onFinishHydration(finished);
    await waitFor(() => expect(useStore.getState().count).toBe(9));
    expect(migrate).toHaveBeenCalledWith({ total: 9 }, 1);
    expect(finished).toHaveBeenCalled();
  });

  it('clears the persisted entry', async () => {
    const storage = createMemoryStorage({ k: '{"state":{"count":1},"version":0}' });
    const useStore = createStore<CounterState>(initializer, { persist: { name: 'k', storage } });
    await useStore.persist?.clearStorage();
    expect(await storage.getItem('k')).toBeNull();
  });
});

describe('createSelectors', () => {
  it('exposes a live selector hook per key', async () => {
    const store = createSelectors(createStore<CounterState>(initializer));
    expect(Object.keys(store.use).sort()).toEqual(['count', 'inc', 'label', 'setCount']);
    function Label() {
      return <Text>{store.use.label()}</Text>;
    }
    await render(<Label />);
    await act(async () => store.setState({ label: 'grace' }));
    expect(screen.getByText('grace')).toBeTruthy();
  });
});
