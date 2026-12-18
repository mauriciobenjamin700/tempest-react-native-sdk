import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { createGrowthBookFeatureFlagsAdapter } from '../growthbookAdapter';
import { createInMemoryFlags } from '../inMemoryAdapter';
import { createLaunchDarklyFeatureFlagsAdapter } from '../launchdarklyAdapter';
import { FeatureFlagsProvider } from '../FeatureFlagsProvider';
import { useFeatureFlag } from '../../../shared/hooks/useFeatureFlag';
import { useFlagValue } from '../../../shared/hooks/useFlagValue';

function Probe({ onToggle }: { onToggle: () => void }) {
  const beta = useFeatureFlag('beta');
  const variant = useFlagValue<string>('variant', 'a');
  return (
    <Pressable accessibilityRole="button" onPress={onToggle}>
      <Text>{`beta:${beta} variant:${variant}`}</Text>
    </Pressable>
  );
}

describe('feature flags', () => {
  it('re-renders consumers when the in-memory adapter changes', async () => {
    const flags = createInMemoryFlags({ initial: { beta: false } });
    await render(
      <FeatureFlagsProvider adapter={flags}>
        <Probe onToggle={() => flags.set('beta', true)} />
      </FeatureFlagsProvider>
    );
    expect(screen.getByText('beta:false variant:a')).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByRole('button'));
    });
    expect(screen.getByText('beta:true variant:a')).toBeTruthy();
    await act(async () => {
      flags.set('variant', 'b');
    });
    expect(screen.getByText('beta:true variant:b')).toBeTruthy();
  });

  it('throws a clear error without a provider', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(render(<Probe onToggle={() => undefined} />)).rejects.toThrow(
      'useFeatureFlag requires <FeatureFlagsProvider>'
    );
    spy.mockRestore();
  });

  it('ignores prototype keys in the in-memory adapter', () => {
    const flags = createInMemoryFlags();
    expect(flags.isEnabled('toString')).toBe(false);
    expect(flags.get('constructor', 'x')).toBe('x');
  });

  it('routes GrowthBook lookups and fans out its single renderer', () => {
    let renderer: (() => void) | undefined;
    const adapter = createGrowthBookFeatureFlagsAdapter({
      growthbook: {
        isOn: (key) => key === 'on',
        getFeatureValue: (key, fallback) => (key === 'n' ? (7 as never) : fallback),
        setRenderer: (fn) => {
          renderer = fn;
        },
      },
    });
    const first = jest.fn();
    const second = jest.fn();
    adapter.onChange?.(first);
    const off = adapter.onChange?.(second);
    off?.();
    renderer?.();
    expect(adapter.isEnabled('on')).toBe(true);
    expect(adapter.get('n', 0)).toBe(7);
    expect(adapter.get('missing', 'd')).toBe('d');
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
  });

  it('maps LaunchDarkly variation and change events', () => {
    const handlers = new Set<() => void>();
    const client = {
      variation: jest.fn((key: string, fallback: unknown) => (key === 'beta' ? true : fallback)),
      on: (_event: string, handler: () => void) => handlers.add(handler),
      off: (_event: string, handler: () => void) => handlers.delete(handler),
    };
    const adapter = createLaunchDarklyFeatureFlagsAdapter({ client: client as never });
    const listener = jest.fn();
    const off = adapter.onChange?.(listener);
    handlers.forEach((handler) => handler());
    off?.();
    expect(handlers.size).toBe(0);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(adapter.isEnabled('beta')).toBe(true);
    expect(adapter.isEnabled('other', true)).toBe(true);
    expect(adapter.get('x', 3)).toBe(3);
  });
});
