import { createMemoryStorage } from '../../../storage/memoryStorage';
import type { StorageAdapter } from '../../../storage/types';
import { createStore } from '../createStore';

interface Prefs {
  theme: string;
  locale: string;
}

function gatedStorage(initial: Record<string, string>) {
  const inner = createMemoryStorage(initial);
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const storage: StorageAdapter = {
    ...inner,
    getItem: async (key) => {
      await gate;
      return inner.getItem(key);
    },
  };
  return { storage, inner, release };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('store persistence hydration (#93)', () => {
  it('keeps a change made before hydration finished and persists it', async () => {
    const { storage, inner, release } = gatedStorage({
      prefs: JSON.stringify({ state: { theme: 'dark', locale: 'pt-BR' }, version: 0 }),
    });
    const useStore = createStore<Prefs>(() => ({ theme: 'light', locale: 'en-US' }), {
      persist: { name: 'prefs', storage },
    });

    useStore.setState({ theme: 'sepia' });
    release();
    await flush();

    expect(useStore.persist?.hasHydrated()).toBe(true);
    expect(useStore.getState()).toEqual({ theme: 'sepia', locale: 'pt-BR' });
    await flush();
    expect(JSON.parse((await inner.getItem('prefs')) ?? 'null')).toEqual({
      state: { theme: 'sepia', locale: 'pt-BR' },
      version: 0,
    });
  });

  it('calls an onFinishHydration listener registered after hydration', async () => {
    const storage = createMemoryStorage();
    const useStore = createStore<Prefs>(() => ({ theme: 'light', locale: 'en-US' }), {
      persist: { name: 'late', storage },
    });
    await flush();
    expect(useStore.persist?.hasHydrated()).toBe(true);

    const listener = jest.fn();
    useStore.persist?.onFinishHydration(listener);

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('shares one hydration between concurrent rehydrate calls', async () => {
    const { storage, inner, release } = gatedStorage({
      prefs: JSON.stringify({ state: { theme: 'dark', locale: 'pt-BR' }, version: 0 }),
    });
    const getItem = jest.spyOn(storage, 'getItem');
    const useStore = createStore<Prefs>(() => ({ theme: 'light', locale: 'en-US' }), {
      persist: { name: 'prefs', storage },
    });

    useStore.setState({ theme: 'sepia' });
    const again = useStore.persist?.rehydrate();
    release();
    await again;
    await flush();

    expect(getItem).toHaveBeenCalledTimes(1);
    expect(useStore.getState()).toEqual({ theme: 'sepia', locale: 'pt-BR' });
    expect(JSON.parse((await inner.getItem('prefs')) ?? 'null')).toEqual({
      state: { theme: 'sepia', locale: 'pt-BR' },
      version: 0,
    });
  });
});

