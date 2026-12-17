import { fireEvent, render } from '@testing-library/react-native';
import { useState } from 'react';
import { Text } from 'react-native';

import { Carousel } from '../Carousel';
import { Pagination } from '../Pagination';
import { buildRange, mergePageSizes } from '../Pagination/buildRange';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    width: 1024,
    height: 768,
    scale: 2,
    fontScale: 1,
  })),
}));

const useWindowDimensions = jest.requireMock(
  'react-native/Libraries/Utilities/useWindowDimensions'
).default as jest.Mock;

describe('Pagination', () => {
  test('buildRange keeps first/last and gaps like the web SDK', () => {
    expect(buildRange(1, 5, 3)).toEqual([1, 2, 3, 4, 5]);
    expect(buildRange(10, 20, 3)).toEqual([1, '...', 9, 10, 11, '...', 20]);
    expect(buildRange(1, 20, 3)).toEqual([1, 2, 3, 4, '...', 20]);
    expect(mergePageSizes(20, [10, 25])).toEqual([10, 20, 25]);
    expect(mergePageSizes(10, [10, 25])).toEqual([10, 25]);
  });

  test('pages through numbers and arrows and shows the summary', async () => {
    const onPageChange = jest.fn();
    const { getByText, getByRole } = await render(
      <Pagination page={1} totalPages={20} onPageChange={onPageChange} />
    );

    expect(getByText('Página 1 de 20')).toBeTruthy();
    expect(
      getByRole('button', { name: 'Página anterior' }).props.accessibilityState.disabled
    ).toBe(true);
    expect(
      getByRole('button', { name: 'Página 1' }).props.accessibilityState.selected
    ).toBe(true);

    await fireEvent.press(getByRole('button', { name: 'Página 20' }));
    await fireEvent.press(getByRole('button', { name: 'Próxima página' }));

    expect(onPageChange.mock.calls).toEqual([[20], [2]]);
  });

  test('pluralizes totalItems, picks English and offers the merged page sizes', async () => {
    const onPageSizeChange = jest.fn();
    const { getByText, getByRole, rerender } = await render(
      <Pagination
        page={2}
        totalPages={3}
        onPageChange={jest.fn()}
        totalItems={1}
        pageSize={20}
        onPageSizeChange={onPageSizeChange}
        locale="en"
      />
    );
    expect(getByText('1 result')).toBeTruthy();
    expect(
      getByRole('radio', { name: '20 / page' }).props.accessibilityState.checked
    ).toBe(true);

    await fireEvent.press(getByRole('radio', { name: '50 / page' }));
    expect(onPageSizeChange).toHaveBeenCalledWith(50);

    await rerender(
      <Pagination page={2} totalPages={3} onPageChange={jest.fn()} totalItems={42} />
    );
    expect(getByText('42 resultados')).toBeTruthy();
  });

  test('renders nothing for a single page without a size control', async () => {
    const { toJSON } = await render(
      <Pagination page={1} totalPages={1} onPageChange={jest.fn()} />
    );
    expect(toJSON()).toBeNull();
  });

  test('compactOnMobile hides the numbers on narrow screens only when on', async () => {
    useWindowDimensions.mockReturnValue({
      width: 360,
      height: 640,
      scale: 2,
      fontScale: 1,
    });
    const props = { page: 3, totalPages: 9, onPageChange: jest.fn() };
    const { queryByRole, rerender } = await render(<Pagination {...props} />);
    expect(queryByRole('button', { name: 'Página 3' })).toBeNull();
    expect(queryByRole('button', { name: 'Próxima página' })).toBeTruthy();

    await rerender(<Pagination {...props} compactOnMobile={false} />);
    expect(queryByRole('button', { name: 'Página 3' })).toBeTruthy();
    useWindowDimensions.mockReturnValue({
      width: 1024,
      height: 768,
      scale: 2,
      fontScale: 1,
    });
  });
});

describe('Carousel', () => {
  const slides = [<Text key="a">Slide A</Text>, 'Slide B', <Text key="c">Slide C</Text>];

  test('arrows move the uncontrolled index and stop at the ends', async () => {
    const onIndexChange = jest.fn();
    const { getByRole } = await render(
      <Carousel onIndexChange={onIndexChange}>{slides}</Carousel>
    );

    const prev = getByRole('button', { name: 'Slide anterior' });
    expect(prev.props.accessibilityState.disabled).toBe(true);
    expect(
      getByRole('tab', { name: 'Ir para o slide 1' }).props.accessibilityState.selected
    ).toBe(true);

    await fireEvent.press(getByRole('button', { name: 'Próximo slide' }));
    await fireEvent.press(getByRole('tab', { name: 'Ir para o slide 3' }));

    expect(onIndexChange.mock.calls).toEqual([[1], [2]]);
    expect(
      getByRole('tab', { name: 'Ir para o slide 3' }).props.accessibilityState.selected
    ).toBe(true);
    expect(
      getByRole('button', { name: 'Próximo slide' }).props.accessibilityState.disabled
    ).toBe(true);
  });

  test('loop wraps and a controlled index only moves through the parent', async () => {
    function Controlled() {
      const [index, setIndex] = useState(0);
      return (
        <Carousel loop index={index} onIndexChange={setIndex} locale="en">
          {slides}
        </Carousel>
      );
    }
    const { getByRole } = await render(<Controlled />);

    await fireEvent.press(getByRole('button', { name: 'Previous slide' }));

    expect(
      getByRole('tab', { name: 'Go to slide 3' }).props.accessibilityState.selected
    ).toBe(true);
  });

  test('a settled swipe reports the page it landed on', async () => {
    const onIndexChange = jest.fn();
    const { getByTestId } = await render(
      <Carousel onIndexChange={onIndexChange}>{slides}</Carousel>
    );

    await fireEvent(getByTestId('carousel-viewport'), 'layout', {
      nativeEvent: { layout: { width: 300, height: 200, x: 0, y: 0 } },
    });
    await fireEvent(getByTestId('carousel-track'), 'scrollBeginDrag');
    await fireEvent(getByTestId('carousel-track'), 'momentumScrollEnd', {
      nativeEvent: { contentOffset: { x: 600, y: 0 } },
    });

    expect(onIndexChange).toHaveBeenCalledWith(2);
  });

  test('hides arrows and dots for a single slide', async () => {
    const { queryByRole } = await render(
      <Carousel>{[<Text key="only">Só</Text>]}</Carousel>
    );
    expect(queryByRole('tab')).toBeNull();
    expect(queryByRole('button')).toBeNull();
  });
});
