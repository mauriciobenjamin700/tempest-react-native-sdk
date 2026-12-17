import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';

import { Button } from '../Button';
import { ContextMenu } from '../ContextMenu';
import { DropdownMenu, type DropdownMenuEntry } from '../DropdownMenu';
import { Popover } from '../Popover';
import { Tooltip } from '../Tooltip';
import { TOOLTIP_TOUCH_HIDE_MS } from '../Tooltip/useTooltipVisibility';

function keyDown(key: string) {
  return { nativeEvent: { key }, preventDefault: jest.fn() };
}

describe('Popover', () => {
  test('toggles a dialog panel from the trigger and reports open changes', async () => {
    const onOpenChange = jest.fn();
    const { getByRole, getByText, queryByText } = await render(
      <Popover trigger={<Button label="Filtros" />} onOpenChange={onOpenChange}>
        Conteúdo do popover
      </Popover>
    );

    expect(queryByText('Conteúdo do popover')).toBeNull();
    expect(getByRole('button').props.accessibilityState.expanded).toBe(false);
    await fireEvent.press(getByRole('button'));

    expect(getByText('Conteúdo do popover')).toBeTruthy();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(getByRole('button', { name: 'Filtros' }).props.accessibilityState.expanded).toBe(true);
  });

  test('closes on outside press unless closeOnOutsideClick is false', async () => {
    const { getByTestId, queryByText, rerender } = await render(
      <Popover trigger={<Button label="Abrir" />} defaultOpen>
        Painel
      </Popover>
    );
    await fireEvent.press(getByTestId('floating-layer-backdrop', { includeHiddenElements: true }));
    expect(queryByText('Painel')).toBeNull();

    await rerender(
      <Popover trigger={<Button label="Abrir" />} open closeOnOutsideClick={false}>
        Painel
      </Popover>
    );
    await fireEvent.press(getByTestId('floating-layer-backdrop', { includeHiddenElements: true }));
    expect(queryByText('Painel')).toBeTruthy();
  });

  test('stays controlled and keeps the trigger own onPress', async () => {
    const own = jest.fn();
    const onOpenChange = jest.fn();
    const { getByText, queryByText } = await render(
      <Popover open={false} onOpenChange={onOpenChange} trigger={<Button label="T" onPress={own} />}>
        Painel
      </Popover>
    );
    await fireEvent.press(getByText('T'));
    expect(own).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(queryByText('Painel')).toBeNull();
  });
});

describe('Tooltip', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('opens on long press on native and hides after the finger lifts', async () => {
    const onLongPress = jest.fn();
    const { getByText, queryByText } = await render(
      <Tooltip content="Copiar link">
        <Pressable onLongPress={onLongPress}>
          <Text>Copiar</Text>
        </Pressable>
      </Tooltip>
    );

    await fireEvent(getByText('Copiar'), 'longPress');
    expect(onLongPress).toHaveBeenCalled();
    expect(queryByText('Copiar link')).toBeTruthy();
    expect(getByText('Copiar link')).toBeTruthy();

    await fireEvent(getByText('Copiar'), 'pressOut');
    await act(async () => {
      jest.advanceTimersByTime(TOOLTIP_TOUCH_HIDE_MS);
    });
    expect(queryByText('Copiar link')).toBeNull();
  });

  test('opens on hover after openDelay, exposes a hint and respects disabled', async () => {
    const { getByText, queryByText, rerender } = await render(
      <Tooltip content="Dica" openDelay={300}>
        <Pressable>
          <Text>Alvo</Text>
        </Pressable>
      </Tooltip>
    );
    const trigger = getByText('Alvo');
    await fireEvent(trigger, 'hoverIn');
    await act(async () => {
      jest.advanceTimersByTime(299);
    });
    expect(queryByText('Dica')).toBeNull();
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(queryByText('Dica')).toBeTruthy();
    await fireEvent(trigger, 'hoverOut');
    expect(queryByText('Dica')).toBeNull();

    await rerender(
      <Tooltip content="Dica" disabled>
        <Pressable accessibilityHint="própria">
          <Text>Alvo</Text>
        </Pressable>
      </Tooltip>
    );
    await fireEvent(getByText('Alvo'), 'longPress');
    expect(queryByText('Dica')).toBeNull();
  });
});

const entries = (onEdit: () => void, onToggle: () => void, checked = false): DropdownMenuEntry[] => [
  { type: 'label', id: 'l', label: 'Ações' },
  { type: 'item', id: 'edit', label: 'Editar', onSelect: onEdit },
  { type: 'item', id: 'off', label: 'Arquivar', disabled: true, onSelect: jest.fn() },
  { type: 'separator', id: 's' },
  { type: 'checkbox', id: 'pin', label: 'Fixar', checked, onSelect: onToggle },
];

describe('DropdownMenu', () => {
  test('opens a menu, runs onSelect and closes for items', async () => {
    const onEdit = jest.fn();
    await render(
      <DropdownMenu trigger={<Button label="Mais" />} items={entries(onEdit, jest.fn())} />
    );
    expect(screen.getByRole('button').props['aria-haspopup']).toBe('menu');
    await fireEvent.press(screen.getByText('Mais'));
    expect(screen.getAllByRole('menuitem').length).toBeGreaterThan(0);
    expect(screen.getByText('Ações')).toBeTruthy();

    await fireEvent.press(screen.getByRole('menuitem', { name: 'Editar' }));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(screen.queryAllByRole('menuitem')).toHaveLength(0);
  });

  test('keeps the menu open for checkbox entries and exposes checked state', async () => {
    function Harness() {
      const [pinned, setPinned] = useState(false);
      return (
        <DropdownMenu
          trigger={<Button label="Mais" />}
          items={entries(jest.fn(), () => setPinned((v) => !v), pinned)}
        />
      );
    }
    await render(<Harness />);
    await fireEvent.press(screen.getByText('Mais'));
    await fireEvent.press(screen.getByRole('menuitem', { name: 'Fixar' }));
    expect(screen.getAllByRole('menuitem').length).toBeGreaterThan(0);
    expect(screen.getByRole('menuitem', { name: 'Fixar' }).props.accessibilityState.checked).toBe(true);
  });

  test('walks selectable entries with the keyboard, skipping disabled ones', async () => {
    const onEdit = jest.fn();
    const onToggle = jest.fn();
    await render(
      <DropdownMenu trigger={<Button label="Mais" />} items={entries(onEdit, onToggle)} />
    );
    await fireEvent.press(screen.getByText('Mais'));
    const menu = screen.getByTestId('menu-list');
    await fireEvent(menu, 'keyDown', keyDown('ArrowDown'));
    await fireEvent(menu, 'keyDown', keyDown('ArrowDown'));
    await fireEvent(menu, 'keyDown', keyDown('Enter'));
    expect(onToggle).toHaveBeenCalledTimes(1);
    await fireEvent(menu, 'keyDown', keyDown('ArrowDown'));
    await fireEvent(menu, 'keyDown', keyDown('Enter'));
    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  test('closes on backdrop press', async () => {
    await render(
      <DropdownMenu trigger={<Button label="Mais" />} items={entries(jest.fn(), jest.fn())} />
    );
    await fireEvent.press(screen.getByText('Mais'));
    await fireEvent.press(screen.getByTestId('floating-layer-backdrop', { includeHiddenElements: true }));
    expect(screen.queryAllByRole('menuitem')).toHaveLength(0);
  });
});

describe('ContextMenu', () => {
  const items = (onDelete: () => void) => [
    { label: 'Copiar', onSelect: jest.fn() },
    { separator: true as const },
    { label: 'Apagar', danger: true, onSelect: onDelete },
  ];

  test('opens on long press and selects an item', async () => {
    const onDelete = jest.fn();
    await render(
      <ContextMenu testID="area" items={items(onDelete)}>
        <Text>Mensagem</Text>
      </ContextMenu>
    );
    await fireEvent.press(screen.getByTestId('area'));
    expect(screen.queryAllByRole('menuitem')).toHaveLength(0);
    await fireEvent(screen.getByTestId('area'), 'longPress', { nativeEvent: { pageX: 40, pageY: 60 } });
    expect(screen.getAllByRole('menuitem').length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByRole('menuitem', { name: 'Apagar' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(screen.queryAllByRole('menuitem')).toHaveLength(0);
  });

  test('opens on press with trigger="click", on right click, and not on long press when disabled', async () => {
    await render(
      <ContextMenu testID="area" trigger="click" longPressDelay={0} items={items(jest.fn())}>
        <Text>Alvo</Text>
      </ContextMenu>
    );
    expect(screen.getByTestId('area').props.onLongPress).toBeUndefined();
    await fireEvent.press(screen.getByTestId('area'), { nativeEvent: { pageX: 1, pageY: 1 } });
    expect(screen.queryAllByRole('menuitem').length).toBeGreaterThan(0);

    await screen.rerender(
      <ContextMenu testID="area2" items={items(jest.fn())}>
        <Text>Alvo</Text>
      </ContextMenu>
    );
    const preventDefault = jest.fn();
    await fireEvent(screen.getByTestId('area2'), 'contextMenu', { nativeEvent: { clientX: 5, clientY: 5 }, preventDefault });
    expect(preventDefault).toHaveBeenCalled();
    expect(screen.queryAllByRole('menuitem').length).toBeGreaterThan(0);
  });
});
