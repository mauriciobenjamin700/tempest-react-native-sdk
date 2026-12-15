import { fireEvent, render, screen } from '@testing-library/react-native';
import { Platform, Text, View } from 'react-native';

import { Button } from '../Button';
import { ContextMenu } from '../ContextMenu';
import { DropdownMenu } from '../DropdownMenu';
import { FloatingActionButton } from '../FloatingActionButton';
import { Tour, TourTarget } from '../Tour';

type MeasureCallback = (x: number, y: number, width: number, height: number) => void;
type Instance = { props: { role?: string; accessibilityLabel?: string } };
const hostMethods = (View as unknown as { prototype: { measureInWindow: jest.Mock; focus: jest.Mock } })
  .prototype;

function focused(): Instance[] {
  return hostMethods.focus.mock.contexts as Instance[];
}

function keyDown(key: string) {
  return { nativeEvent: { key }, preventDefault: jest.fn() };
}

const originalOS = Platform.OS;

afterEach(() => {
  Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  hostMethods.focus.mockClear();
  hostMethods.measureInWindow.mockReset();
});

describe('text icons', () => {
  test('a FloatingActionButton renders a string icon inside a Text', async () => {
    await render(<FloatingActionButton icon="+" aria-label="Adicionar" />);
    expect(screen.getByText('+', { includeHiddenElements: true })).toBeTruthy();
  });

  test('a menu row renders a string icon inside a Text', async () => {
    await render(
      <DropdownMenu
        trigger={<Button label="Mais" />}
        items={[{ type: 'item', id: 'a', label: 'Editar', icon: '✎', onSelect: jest.fn() }]}
      />
    );
    await fireEvent.press(screen.getByText('Mais'));
    expect(screen.getByText('✎', { includeHiddenElements: true })).toBeTruthy();
  });
});

describe('menu focus on web', () => {
  test('DOM focus follows the active row with a roving tabIndex', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    await render(
      <DropdownMenu
        trigger={<Button label="Mais" />}
        items={[
          { type: 'item', id: 'a', label: 'Editar', onSelect: jest.fn() },
          { type: 'item', id: 'b', label: 'Copiar', onSelect: jest.fn() },
        ]}
      />
    );
    await fireEvent.press(screen.getByText('Mais'));
    await fireEvent(screen.getByTestId('menu-list'), 'keyDown', keyDown('ArrowDown'));
    await fireEvent(screen.getByTestId('menu-list'), 'keyDown', keyDown('ArrowDown'));
    const last = focused()[focused().length - 1];
    expect(last.props.role).toBe('menuitem');
    expect(last.props.accessibilityLabel).toBe('Copiar');
    expect(screen.getByRole('menuitem', { name: 'Copiar' }).props.tabIndex).toBe(0);
    expect(screen.getByRole('menuitem', { name: 'Editar' }).props.tabIndex).toBe(-1);
  });
});

describe('ContextMenu accessibility action', () => {
  test('the longpress action opens the menu at the trigger rect', async () => {
    hostMethods.measureInWindow.mockImplementation((callback: MeasureCallback) => callback(10, 20, 100, 40));
    await render(
      <ContextMenu testID="area" items={[{ label: 'Apagar', onSelect: jest.fn() }]}>
        <Text>Mensagem</Text>
      </ContextMenu>
    );
    await fireEvent(screen.getByTestId('area'), 'accessibilityAction', {
      nativeEvent: { actionName: 'activate' },
    });
    expect(screen.queryAllByRole('menuitem')).toHaveLength(0);
    await fireEvent(screen.getByTestId('area'), 'accessibilityAction', {
      nativeEvent: { actionName: 'longpress' },
    });
    expect(screen.getByRole('menuitem', { name: 'Apagar' })).toBeTruthy();
  });
});

describe('Tour focus on web', () => {
  test('the card takes focus on open and on every step change', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const steps = [
      { target: 'a', title: 'Um', body: 'Primeiro' },
      { target: 'a', title: 'Dois', body: 'Segundo' },
    ];
    await render(
      <View>
        <TourTarget name="a">
          <Text>Alvo</Text>
        </TourTarget>
        <Tour open steps={steps} onClose={jest.fn()} />
      </View>
    );
    const dialogFocus = () => focused().filter((instance) => instance.props.role === 'dialog');
    expect(dialogFocus()).toHaveLength(1);
    await fireEvent(screen.getByText('Primeiro'), 'keyDown', keyDown('ArrowRight'));
    expect(screen.getByText('Segundo')).toBeTruthy();
    expect(dialogFocus()).toHaveLength(2);
  });
});
