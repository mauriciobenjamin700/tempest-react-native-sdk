import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Tour, TourTarget } from '../Tour';

type MeasureCallback = (x: number, y: number, width: number, height: number) => void;
const measureInWindow = (View as unknown as { prototype: { measureInWindow: jest.Mock } }).prototype
  .measureInWindow;

const steps = [{ target: '#novo', title: 'Novo', body: 'Crie aqui' }];

function spotlight() {
  return StyleSheet.flatten(screen.getByTestId('tour-spotlight', { includeHiddenElements: true }).props.style);
}

describe('Tour target resolution', () => {
  let rect = { x: 100, y: 20, width: 80, height: 30 };

  beforeEach(() => {
    rect = { x: 100, y: 20, width: 80, height: 30 };
    measureInWindow.mockImplementation((callback: MeasureCallback) =>
      callback(rect.x, rect.y, rect.width, rect.height)
    );
  });
  afterEach(() => measureInWindow.mockReset());

  test('spotlights a target rendered after the Tour that opens on mount', async () => {
    await render(
      <View>
        <Tour open steps={steps} onClose={jest.fn()} />
        <TourTarget name="novo">
          <Text>Botão</Text>
        </TourTarget>
      </View>
    );
    const style = spotlight();
    expect(style.top).toBe(16);
    expect(style.left).toBe(96);
    expect(style.width).toBe(88);
    expect(style.height).toBe(38);
  });

  test('spotlights a target that mounts after the step is active and follows its layout', async () => {
    function Harness() {
      const [loaded, setLoaded] = useState(false);
      return (
        <View>
          <Tour open steps={steps} onClose={jest.fn()} />
          <Pressable testID="load" onPress={() => setLoaded(true)} />
          {loaded ? (
            <TourTarget name="novo">
              <Text>Botão</Text>
            </TourTarget>
          ) : null}
        </View>
      );
    }
    await render(<Harness />);
    expect(screen.queryByTestId('tour-spotlight', { includeHiddenElements: true })).toBeNull();
    await fireEvent.press(screen.getByTestId('load'));
    expect(spotlight().top).toBe(16);

    rect = { x: 10, y: 200, width: 50, height: 50 };
    await act(async () => {
      fireEvent(screen.getByText('Botão', { includeHiddenElements: true }), 'layout', {
        nativeEvent: { layout: { x: 10, y: 200, width: 50, height: 50 } },
      });
    });
    expect(spotlight().top).toBe(196);
    expect(spotlight().left).toBe(6);
  });
});
