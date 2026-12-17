import { fireEvent, render } from '@testing-library/react-native';
import { useState } from 'react';
import { Platform, Pressable, Text } from 'react-native';

import { Tabs } from '../index';

function CounterPanel({ label }: { label: string }) {
  const [count, setCount] = useState(0);
  return (
    <Pressable accessibilityRole="button" onPress={() => setCount((c) => c + 1)}>
      <Text>{`${label}:${count}`}</Text>
    </Pressable>
  );
}

const items = [
  { id: 'info', label: 'Dados', content: <Text>painel dados</Text> },
  { id: 'off', label: 'Bloqueada', content: <Text>nunca</Text>, disabled: true },
  { id: 'docs', label: 'Docs', content: <Text>painel docs</Text> },
];

describe('Tabs accessibility and keyboard', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  test('marks active tab selected and others unselected', async () => {
    const { getByRole } = await render(<Tabs items={items} defaultId="docs" />);
    expect(getByRole('tab', { name: 'Docs' })).toBeSelected();
    expect(getByRole('tab', { name: 'Dados' })).not.toBeSelected();
    expect(getByRole('tab', { name: 'Bloqueada' })).not.toBeSelected();
  });

  test('native: no tab receives tabIndex', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    const { getByRole } = await render(<Tabs items={items} />);
    expect(getByRole('tab', { name: 'Dados' }).props.tabIndex).toBeUndefined();
    expect(getByRole('tab', { name: 'Docs' }).props.tabIndex).toBeUndefined();
  });

  test('web: only active tab has tabIndex 0; falls back to first enabled if active is disabled', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const { getByRole, rerender } = await render(<Tabs items={items} activeId="docs" />);
    expect(getByRole('tab', { name: 'Docs' }).props.tabIndex).toBe(0);
    expect(getByRole('tab', { name: 'Dados' }).props.tabIndex).toBe(-1);
    expect(getByRole('tab', { name: 'Bloqueada' }).props.tabIndex).toBe(-1);

    await rerender(<Tabs items={items} activeId="off" />);
    expect(getByRole('tab', { name: 'Dados' }).props.tabIndex).toBe(0);
    expect(getByRole('tab', { name: 'Docs' }).props.tabIndex).toBe(-1);
    expect(getByRole('tab', { name: 'Bloqueada' }).props.tabIndex).toBe(-1);
  });

  test('web: ArrowRight wraps skipping disabled tabs and activates in automatic mode', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const onChange = jest.fn();
    const { getByRole } = await render(
      <Tabs items={items} defaultId="docs" onChange={onChange} />
    );
    const docsTab = getByRole('tab', { name: 'Docs' });
    const preventDefault = jest.fn();
    await fireEvent(docsTab, 'keyDown', {
      nativeEvent: { key: 'ArrowRight' },
      preventDefault,
    });
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('info');
  });

  test('web: manual activation moves tabIndex 0 without calling onChange, and blur restores active tab', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const onChange = jest.fn();
    const { getByRole } = await render(
      <Tabs items={items} defaultId="info" activation="manual" onChange={onChange} />
    );
    const infoTab = getByRole('tab', { name: 'Dados' });
    const docsTab = getByRole('tab', { name: 'Docs' });
    const preventDefault = jest.fn();

    await fireEvent(infoTab, 'keyDown', {
      nativeEvent: { key: 'ArrowRight' },
      preventDefault,
    });
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();
    expect(docsTab.props.tabIndex).toBe(0);
    expect(infoTab.props.tabIndex).toBe(-1);

    await fireEvent(docsTab, 'blur');
    expect(infoTab.props.tabIndex).toBe(0);
    expect(docsTab.props.tabIndex).toBe(-1);
  });

  test('web: an arrow key with a single enabled tab does not notify again', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const onChange = jest.fn();
    const { getByRole } = await render(<Tabs items={items.slice(0, 2)} onChange={onChange} />);
    await fireEvent(getByRole('tab', { name: 'Dados' }), 'keyDown', {
      nativeEvent: { key: 'ArrowRight' },
      preventDefault: jest.fn(),
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  test('web: ignores arrow keys when modifier keys are pressed', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const onChange = jest.fn();
    const { getByRole } = await render(<Tabs items={items} onChange={onChange} />);
    const infoTab = getByRole('tab', { name: 'Dados' });

    for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey'] as const) {
      const preventDefault = jest.fn();
      await fireEvent(infoTab, 'keyDown', {
        nativeEvent: { key: 'ArrowRight', [modifier]: true },
        preventDefault,
      });
      expect(preventDefault).not.toHaveBeenCalled();
    }
    expect(onChange).not.toHaveBeenCalled();
  });

  test('two Tabs instances with the same ids generate distinct nativeIDs and panel aria-labelledby', async () => {
    const { getAllByRole, getAllByText } = await render(
      <>
        <Tabs items={items} />
        <Tabs items={items} />
      </>
    );
    const tabs = getAllByRole('tab', { name: 'Dados' });
    expect(tabs).toHaveLength(2);
    expect(tabs[0].props.nativeID).not.toBe(tabs[1].props.nativeID);

    const panels = getAllByText('painel dados').map((node) => node.parent);
    expect(panels[0]?.props['aria-labelledby']).toBe(tabs[0].props.nativeID);
    expect(panels[1]?.props['aria-labelledby']).toBe(tabs[1].props.nativeID);
  });

  test('web: only active tab has aria-controls matching the mounted panel nativeID', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const { getByRole, getByText } = await render(<Tabs items={items} />);
    const panel = getByText('painel dados').parent;
    const activeTab = getByRole('tab', { name: 'Dados' });
    const inactiveTab = getByRole('tab', { name: 'Docs' });

    expect(activeTab.props['aria-controls']).toBe(panel?.props.nativeID);
    expect(inactiveTab.props['aria-controls']).toBeUndefined();
  });

  test('switching between tabs with the same component type resets local state', async () => {
    const sameTypeItems = [
      { id: 'a', label: 'A', content: <CounterPanel label="A" /> },
      { id: 'b', label: 'B', content: <CounterPanel label="B" /> },
    ];
    const { getByRole, getByText } = await render(<Tabs items={sameTypeItems} />);
    await fireEvent.press(getByRole('button'));
    expect(getByText('A:1')).toBeTruthy();

    await fireEvent.press(getByRole('tab', { name: 'B' }));
    expect(getByText('B:0')).toBeTruthy();
  });
});
