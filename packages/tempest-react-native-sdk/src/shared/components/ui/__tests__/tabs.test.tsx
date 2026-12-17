import { fireEvent, render, renderHook } from '@testing-library/react-native';
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  StyleSheet,
  Text,
} from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { Tabs } from '../Tabs';
import { revealOffset, useRevealActiveTab } from '../Tabs/useRevealActiveTab';

const items = [
  { id: 'info', label: 'Dados', content: <Text>painel dados</Text> },
  { id: 'docs', label: 'Docs', content: 'painel docs' },
  { id: 'off', label: 'Bloqueada', content: <Text>nunca</Text>, disabled: true },
];

describe('Tabs', () => {
  test('uncontrolled: starts on the first enabled tab and switches on press', async () => {
    const onChange = jest.fn();
    const { getByRole, getByText, queryByText } = await render(
      <Tabs items={items} onChange={onChange} />
    );
    expect(getByRole('tab', { name: 'Dados' })).toBeSelected();
    expect(getByText('painel dados')).toBeTruthy();

    await fireEvent.press(getByRole('tab', { name: 'Docs' }));
    expect(onChange).toHaveBeenCalledWith('docs');
    expect(getByRole('tab', { name: 'Docs' })).toBeSelected();
    expect(getByText('painel docs')).toBeTruthy();
    expect(queryByText('painel dados')).toBeNull();
  });

  test('plain-text panel content uses the body text, not the tab label style', async () => {
    const { getByText } = await render(<Tabs items={items} defaultId="docs" />);
    const style = StyleSheet.flatten(getByText('painel docs').props.style);
    expect(style.color).toBe(lightTheme.colors.text);
    expect(style.fontWeight).not.toBe('600');
  });

  test('controlled: activeId wins and a press only notifies', async () => {
    const onChange = jest.fn();
    const { getByRole, getByText } = await render(
      <Tabs items={items} activeId="docs" onChange={onChange} />
    );
    await fireEvent.press(getByRole('tab', { name: 'Dados' }));
    expect(onChange).toHaveBeenCalledWith('info');
    expect(getByRole('tab', { name: 'Docs' })).toBeSelected();
    expect(getByText('painel docs')).toBeTruthy();
  });

  test('defaultId picks the initial tab and disabled tabs do not activate', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(
      <Tabs items={items} defaultId="docs" onChange={onChange} variant="pill" />
    );
    expect(getByRole('tab', { name: 'Docs' })).toBeSelected();
    const off = getByRole('tab', { name: 'Bloqueada' });
    expect(off).toBeDisabled();
    await fireEvent.press(off);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('labels the panel with its tab', async () => {
    const { getByRole, getByText } = await render(<Tabs items={items} />);
    const tabId = getByRole('tab', { name: 'Dados' }).props.nativeID;
    expect(tabId).toMatch(/-tab-info$/);
    const panel = getByText('painel dados').parent;
    expect(panel?.props.role).toBe('tabpanel');
    expect(panel?.props['aria-labelledby']).toBe(tabId);
  });

  test('scrolls the list to reveal the active tab past the visible edge', async () => {
    const scrollTo = jest.fn();
    const { result } = await renderHook(() => useRevealActiveTab('docs', 16));
    Object.assign(result.current.scrollRef, { current: { scrollTo } });
    const layout = (x: number, width: number) =>
      ({ nativeEvent: { layout: { x, y: 0, width, height: 40 } } }) as LayoutChangeEvent;

    result.current.onListLayout(layout(0, 100));
    result.current.onTabLayout('info')(layout(0, 80));
    expect(scrollTo).not.toHaveBeenCalled();
    result.current.onTabLayout('docs')(layout(150, 80));
    expect(scrollTo).toHaveBeenCalledWith({ x: 146, animated: true });
  });

  test('a re-render with the same active tab keeps the user scroll position', async () => {
    const scrollTo = jest.fn();
    const { result, rerender } = await renderHook(
      ({ id }: { id: string }) => useRevealActiveTab(id, 0),
      { initialProps: { id: 'docs' } }
    );
    Object.assign(result.current.scrollRef, { current: { scrollTo } });
    const layout = (x: number, width: number) =>
      ({ nativeEvent: { layout: { x, y: 0, width, height: 40 } } }) as LayoutChangeEvent;
    result.current.onListLayout(layout(0, 100));
    result.current.onTabLayout('docs')(layout(150, 80));
    expect(scrollTo).toHaveBeenCalledTimes(1);

    result.current.onScroll({
      nativeEvent: { contentOffset: { x: 0, y: 0 } },
    } as NativeSyntheticEvent<NativeScrollEvent>);
    await rerender({ id: 'docs' });
    expect(scrollTo).toHaveBeenCalledTimes(1);

    result.current.onTabLayout('info')(layout(400, 80));
    await rerender({ id: 'info' });
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 380, animated: true });
  });

  test('revealOffset leaves visible tabs alone and clamps at the start', () => {
    expect(revealOffset({ x: 20, width: 50 }, 0, 200)).toBeUndefined();
    expect(revealOffset({ x: 10, width: 50 }, 100, 200, 16)).toBe(0);
    expect(revealOffset({ x: 300, width: 50 }, 0, 200)).toBe(150);
  });
});
