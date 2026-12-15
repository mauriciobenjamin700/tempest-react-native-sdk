import { fireEvent, render } from '@testing-library/react-native';

import { Pagination } from '../index';
import { buildRange, mergePageSizes } from '../Pagination/buildRange';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(() => ({ width: 1024, height: 768, scale: 2, fontScale: 1 })),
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
    expect(getByRole('button', { name: 'Página anterior' }).props.accessibilityState.disabled).toBe(true);
    expect(getByRole('button', { name: 'Página 1' }).props.accessibilityState.selected).toBe(true);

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
    expect(getByRole('radio', { name: '20 / page' }).props.accessibilityState.checked).toBe(true);

    await fireEvent.press(getByRole('radio', { name: '50 / page' }));
    expect(onPageSizeChange).toHaveBeenCalledWith(50);

    await rerender(<Pagination page={2} totalPages={3} onPageChange={jest.fn()} totalItems={42} />);
    expect(getByText('42 resultados')).toBeTruthy();
  });

  test('renders nothing for a single page without a size control', async () => {
    const { toJSON } = await render(<Pagination page={1} totalPages={1} onPageChange={jest.fn()} />);
    expect(toJSON()).toBeNull();
  });

  test('compactOnMobile hides the numbers on narrow screens only when on', async () => {
    useWindowDimensions.mockReturnValue({ width: 360, height: 640, scale: 2, fontScale: 1 });
    const props = { page: 3, totalPages: 9, onPageChange: jest.fn() };
    const { queryByRole, rerender } = await render(<Pagination {...props} />);
    expect(queryByRole('button', { name: 'Página 3' })).toBeNull();
    expect(queryByRole('button', { name: 'Próxima página' })).toBeTruthy();

    await rerender(<Pagination {...props} compactOnMobile={false} />);
    expect(queryByRole('button', { name: 'Página 3' })).toBeTruthy();
    useWindowDimensions.mockReturnValue({ width: 1024, height: 768, scale: 2, fontScale: 1 });
  });
});
