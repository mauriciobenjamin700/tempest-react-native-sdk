import { fireEvent, render } from '@testing-library/react-native';
import { Platform, StyleSheet, Text } from 'react-native';

import { Carousel } from '../Carousel';

const slides = [<Text key="a">Slide A</Text>, 'Slide B', <Text key="c">Slide C</Text>];

function keyEvent(
  key: string,
  options: {
    defaultPrevented?: boolean;
    altKey?: boolean;
    ctrlKey?: boolean;
    metaKey?: boolean;
    shiftKey?: boolean;
    target?: { tagName?: string; isContentEditable?: boolean };
  } = {}
) {
  const preventDefault = jest.fn();
  return {
    event: {
      defaultPrevented: options.defaultPrevented ?? false,
      target: options.target,
      nativeEvent: {
        key,
        altKey: options.altKey ?? false,
        ctrlKey: options.ctrlKey ?? false,
        metaKey: options.metaKey ?? false,
        shiftKey: options.shiftKey ?? false,
      },
      preventDefault,
    },
    preventDefault,
  };
}

describe('Carousel accessibility and edge cases', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  test('ignores modified, defaultPrevented, and editable-target Arrow keys on web', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const onIndexChange = jest.fn();
    const { getByLabelText } = await render(
      <Carousel onIndexChange={onIndexChange}>{slides}</Carousel>
    );
    const region = getByLabelText('Carrossel');

    const cases = [
      keyEvent('ArrowRight', { defaultPrevented: true }),
      keyEvent('ArrowRight', { altKey: true }),
      keyEvent('ArrowRight', { ctrlKey: true }),
      keyEvent('ArrowRight', { metaKey: true }),
      keyEvent('ArrowRight', { shiftKey: true }),
      keyEvent('ArrowRight', { target: { tagName: 'INPUT' } }),
      keyEvent('ArrowRight', { target: { tagName: 'textarea' } }),
      keyEvent('ArrowRight', { target: { tagName: 'SELECT' } }),
      keyEvent('ArrowRight', { target: { tagName: 'DIV', isContentEditable: true } }),
    ];

    for (const { event, preventDefault } of cases) {
      await fireEvent(region, 'keyDown', event);
      expect(preventDefault).not.toHaveBeenCalled();
    }
    expect(onIndexChange).not.toHaveBeenCalled();

    const valid = keyEvent('ArrowRight');
    await fireEvent(region, 'keyDown', valid.event);
    expect(valid.preventDefault).toHaveBeenCalled();
    expect(onIndexChange).toHaveBeenCalledWith(1);
  });

  test('clamps out-of-bounds index when slides shrink and navigates from the last slide', async () => {
    const onIndexChange = jest.fn();
    const { getByRole, rerender } = await render(
      <Carousel index={2} onIndexChange={onIndexChange}>
        {slides}
      </Carousel>
    );

    await rerender(
      <Carousel index={2} onIndexChange={onIndexChange}>
        {[<Text key="a">Slide A</Text>, 'Slide B']}
      </Carousel>
    );

    expect(
      getByRole('tab', { name: 'Ir para o slide 2' }).props.accessibilityState.selected
    ).toBe(true);
    expect(
      getByRole('button', { name: 'Próximo slide' }).props.accessibilityState.disabled
    ).toBe(true);

    await fireEvent.press(getByRole('button', { name: 'Slide anterior' }));
    expect(onIndexChange).toHaveBeenCalledWith(0);
  });

  test('dots have 24x24 min target, vertical hitSlop=10, flexWrap wrap, no gap, and arrows have hitSlop=4', async () => {
    const { getByRole, getByLabelText } = await render(<Carousel>{slides}</Carousel>);

    const tab1 = getByRole('tab', { name: 'Ir para o slide 1' });
    const tab2 = getByRole('tab', { name: 'Ir para o slide 2' });
    expect(tab1.props.accessibilityState.selected).toBe(true);
    expect(tab2.props.accessibilityState.selected).toBe(false);
    expect(tab1.props.hitSlop).toEqual({ top: 10, bottom: 10 });
    expect(StyleSheet.flatten(tab1.props.style)).toMatchObject({
      minWidth: 24,
      minHeight: 24,
    });

    const tablist = getByLabelText('Slides');
    expect(StyleSheet.flatten(tablist.props.style).flexWrap).toBe('wrap');
    expect(StyleSheet.flatten(tablist.props.style).gap).toBeUndefined();

    expect(getByRole('button', { name: 'Slide anterior' }).props.hitSlop).toBe(4);
    expect(getByRole('button', { name: 'Próximo slide' }).props.hitSlop).toBe(4);
  });
});
