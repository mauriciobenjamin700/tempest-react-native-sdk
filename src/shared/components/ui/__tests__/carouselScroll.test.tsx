import { fireEvent, render } from '@testing-library/react-native';
import { Platform, Text } from 'react-native';

import { Carousel } from '../index';

const slides = [<Text key="a">Slide A</Text>, 'Slide B', <Text key="c">Slide C</Text>];
const layout = { nativeEvent: { layout: { width: 300, height: 200, x: 0, y: 0 } } };
const settleAt = (x: number) => ({ nativeEvent: { contentOffset: { x, y: 0 } } });

describe('Carousel scroll sync', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  test('a momentum end left over from an arrow scroll does not pull the index back', async () => {
    const onIndexChange = jest.fn();
    const { getByRole, getByTestId } = await render(
      <Carousel onIndexChange={onIndexChange}>{slides}</Carousel>
    );
    await fireEvent(getByTestId('carousel-viewport'), 'layout', layout);

    await fireEvent.press(getByRole('button', { name: 'Próximo slide' }));
    await fireEvent.press(getByRole('button', { name: 'Próximo slide' }));
    await fireEvent(getByTestId('carousel-track'), 'momentumScrollEnd', settleAt(300));
    await fireEvent(getByTestId('carousel-track'), 'momentumScrollEnd', settleAt(600));

    expect(onIndexChange.mock.calls).toEqual([[1], [2]]);
    expect(
      getByRole('tab', { name: 'Ir para o slide 3' }).props.accessibilityState.selected
    ).toBe(true);
  });

  test('a drag after an arrow scroll still reports where it settled', async () => {
    const onIndexChange = jest.fn();
    const { getByRole, getByTestId } = await render(
      <Carousel onIndexChange={onIndexChange}>{slides}</Carousel>
    );
    await fireEvent(getByTestId('carousel-viewport'), 'layout', layout);
    await fireEvent.press(getByRole('button', { name: 'Próximo slide' }));

    await fireEvent(getByTestId('carousel-track'), 'scrollBeginDrag', settleAt(300));
    await fireEvent(getByTestId('carousel-track'), 'momentumScrollEnd', settleAt(0));

    expect(onIndexChange.mock.calls).toEqual([[1], [0]]);
  });

  test('swiping is off on web, where momentum end never fires', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const { getByTestId } = await render(<Carousel>{slides}</Carousel>);
    expect(getByTestId('carousel-track').props.scrollEnabled).toBe(false);

    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const native = await render(<Carousel>{slides}</Carousel>);
    expect(native.getAllByTestId('carousel-track').at(-1)?.props.scrollEnabled).not.toBe(
      false
    );
  });
});
