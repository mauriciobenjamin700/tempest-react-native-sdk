import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, View } from 'react-native';

import { Button } from '../Button';
import { DropdownMenu } from '../DropdownMenu';
import { Popover } from '../Popover';

type MeasureCallback = (x: number, y: number, width: number, height: number) => void;
const measureInWindow = (View as unknown as { prototype: { measureInWindow: jest.Mock } }).prototype
  .measureInWindow;

function layout(testID: string, width: number, height: number) {
  return fireEvent(screen.getByTestId(testID), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width, height } },
  });
}

function panelStyle(testID: string) {
  return StyleSheet.flatten(screen.getByTestId(testID).props.style);
}

describe('anchored panels are measured whenever they open', () => {
  beforeEach(() => {
    measureInWindow.mockImplementation((callback: MeasureCallback) => callback(100, 20, 80, 30));
  });
  afterEach(() => measureInWindow.mockReset());

  test('a Popover opened with defaultOpen is positioned and visible', async () => {
    await render(
      <Popover testID="pop" defaultOpen trigger={<Button label="Abrir" />}>
        Painel
      </Popover>
    );
    await layout('pop', 100, 50);
    const style = panelStyle('pop');
    expect(style.opacity).not.toBe(0);
    expect(style.top).toBe(58);
    expect(style.left).toBe(90);
  });

  test('a controlled Popover opened from code is positioned and visible', async () => {
    const tree = (open: boolean) => (
      <Popover testID="pop" open={open} trigger={<Button label="Abrir" />}>
        Painel
      </Popover>
    );
    await render(tree(false));
    await screen.rerender(tree(true));
    await layout('pop', 100, 50);
    const style = panelStyle('pop');
    expect(style.opacity).not.toBe(0);
    expect(style.top).toBe(58);
  });

  test('a reopened panel stays hidden until it is measured again', async () => {
    await render(
      <Popover testID="pop" trigger={<Button label="Abrir" />}>
        Painel
      </Popover>
    );
    await fireEvent.press(screen.getByText('Abrir'));
    await layout('pop', 100, 50);
    expect(panelStyle('pop').opacity).not.toBe(0);
    await fireEvent.press(screen.getByTestId('floating-layer-backdrop', { includeHiddenElements: true }));
    measureInWindow.mockImplementation(() => undefined);
    await fireEvent.press(screen.getByText('Abrir'));
    await layout('pop', 100, 50);
    expect(panelStyle('pop').opacity).toBe(0);
  });

  test('a DropdownMenu opened by its trigger is positioned and visible', async () => {
    await render(
      <DropdownMenu
        testID="menu"
        trigger={<Button label="Mais" />}
        items={[{ type: 'item', id: 'a', label: 'Editar', onSelect: jest.fn() }]}
      />
    );
    await fireEvent.press(screen.getByText('Mais'));
    await layout('menu', 120, 40);
    const style = panelStyle('menu');
    expect(style.opacity).not.toBe(0);
    expect(style.top).toBe(54);
    expect(style.left).toBe(100);
  });
});
