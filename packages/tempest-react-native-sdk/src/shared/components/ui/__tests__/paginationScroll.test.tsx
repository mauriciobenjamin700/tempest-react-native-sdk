import { fireEvent, render } from '@testing-library/react-native';
import { createRef } from 'react';
import { ScrollView, type ScrollViewInstance } from 'react-native';

import { Pagination } from '../Pagination';

async function scrollToMock(): Promise<jest.Mock> {
  const probe = createRef<ScrollViewInstance>();
  const { unmount } = await render(<ScrollView ref={probe} />);
  const mock = probe.current?.scrollTo as unknown as jest.Mock;
  await unmount();
  return mock;
}

const layoutAt = (x: number) => ({
  nativeEvent: { layout: { x, y: 0, width: 36, height: 36 } },
});

describe('Pagination scrollable numbers', () => {
  test('scrolls the current page into view on first mount', async () => {
    const scrollTo = await scrollToMock();
    scrollTo.mockClear();
    const { getByRole } = await render(
      <Pagination
        page={7}
        totalPages={9}
        onPageChange={jest.fn()}
        compactOnMobile={false}
      />
    );

    await fireEvent(getByRole('button', { name: 'Página 6' }), 'layout', layoutAt(200));
    expect(scrollTo).not.toHaveBeenCalled();

    await fireEvent(getByRole('button', { name: 'Página 7' }), 'layout', layoutAt(240));
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 192, animated: false });
  });
});
