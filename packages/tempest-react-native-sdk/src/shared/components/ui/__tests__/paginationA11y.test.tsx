import { fireEvent, render } from '@testing-library/react-native';
import { Platform, Pressable, Text } from 'react-native';

import { Pagination } from '../Pagination';
import { useRovingOptions } from '../internal/useRovingOptions';

function keyEvent(
  key: string,
  options: {
    repeat?: boolean;
    altKey?: boolean;
    ctrlKey?: boolean;
    metaKey?: boolean;
    shiftKey?: boolean;
  } = {}
) {
  const preventDefault = jest.fn();
  return {
    event: {
      nativeEvent: {
        key,
        repeat: options.repeat ?? false,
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

function RovingHarness({
  count = 4,
  selectedIndex = 1,
  disabledIndices = [] as number[],
  selectOnArrow = true,
  onSelect = jest.fn(),
}: {
  count?: number;
  selectedIndex?: number;
  disabledIndices?: number[];
  selectOnArrow?: boolean;
  onSelect?: (index: number) => void;
}) {
  const getOptionProps = useRovingOptions({
    count,
    selectedIndex,
    isDisabled: (i) => disabledIndices.includes(i),
    selectOnArrow,
    onSelect,
  });

  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <Pressable
          key={i}
          role="radio"
          accessibilityLabel={`Option ${i}`}
          disabled={disabledIndices.includes(i)}
          {...getOptionProps(i)}>
          <Text>{`Option ${i}`}</Text>
        </Pressable>
      ))}
    </>
  );
}

describe('useRovingOptions', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  test('places a single tab stop on focused, then selected, then first enabled option', async () => {
    const { getByRole, rerender } = await render(
      <RovingHarness selectedIndex={2} disabledIndices={[0]} />
    );

    expect(getByRole('radio', { name: 'Option 0' }).props.tabIndex).toBe(-1);
    expect(getByRole('radio', { name: 'Option 1' }).props.tabIndex).toBe(-1);
    expect(getByRole('radio', { name: 'Option 2' }).props.tabIndex).toBe(0);
    expect(getByRole('radio', { name: 'Option 3' }).props.tabIndex).toBe(-1);

    await fireEvent(getByRole('radio', { name: 'Option 1' }), 'focus');
    expect(getByRole('radio', { name: 'Option 1' }).props.tabIndex).toBe(0);
    expect(getByRole('radio', { name: 'Option 2' }).props.tabIndex).toBe(-1);

    await fireEvent(getByRole('radio', { name: 'Option 1' }), 'blur');
    expect(getByRole('radio', { name: 'Option 2' }).props.tabIndex).toBe(0);

    await rerender(<RovingHarness selectedIndex={-1} disabledIndices={[0]} />);
    expect(getByRole('radio', { name: 'Option 0' }).props.tabIndex).toBe(-1);
    expect(getByRole('radio', { name: 'Option 1' }).props.tabIndex).toBe(0);
  });

  test('Arrow keys navigate skipping disabled options, wrap around, and respect selectOnArrow', async () => {
    const onSelect = jest.fn();
    const { getByRole, rerender } = await render(
      <RovingHarness
        count={4}
        selectedIndex={1}
        disabledIndices={[2]}
        selectOnArrow
        onSelect={onSelect}
      />
    );

    const opt1 = getByRole('radio', { name: 'Option 1' });
    const arrowRight = keyEvent('ArrowRight');
    await fireEvent(opt1, 'keyDown', arrowRight.event);
    expect(arrowRight.preventDefault).toHaveBeenCalled();
    expect(onSelect).toHaveBeenCalledWith(3);
    expect(getByRole('radio', { name: 'Option 3' }).props.tabIndex).toBe(0);

    const arrowDown = keyEvent('ArrowDown');
    await fireEvent(getByRole('radio', { name: 'Option 3' }), 'keyDown', arrowDown.event);
    expect(onSelect).toHaveBeenCalledWith(0);

    const arrowUp = keyEvent('ArrowUp');
    await fireEvent(getByRole('radio', { name: 'Option 0' }), 'keyDown', arrowUp.event);
    expect(onSelect).toHaveBeenCalledWith(3);

    onSelect.mockClear();
    await rerender(
      <RovingHarness
        count={4}
        selectedIndex={0}
        selectOnArrow={false}
        onSelect={onSelect}
      />
    );
    await fireEvent(
      getByRole('radio', { name: 'Option 0' }),
      'keyDown',
      keyEvent('ArrowLeft').event
    );
    expect(onSelect).not.toHaveBeenCalled();
    expect(getByRole('radio', { name: 'Option 3' }).props.tabIndex).toBe(0);
  });

  test('Space selects once without repeat, Enter is left to Pressable, and modifiers are ignored', async () => {
    const onSelect = jest.fn();
    const { getByRole } = await render(
      <RovingHarness selectedIndex={0} onSelect={onSelect} />
    );
    const opt2 = getByRole('radio', { name: 'Option 2' });

    const spaceRepeat = keyEvent(' ', { repeat: true });
    await fireEvent(opt2, 'keyDown', spaceRepeat.event);
    expect(spaceRepeat.preventDefault).toHaveBeenCalled();
    expect(onSelect).not.toHaveBeenCalled();

    const space = keyEvent(' ');
    await fireEvent(opt2, 'keyDown', space.event);
    expect(space.preventDefault).toHaveBeenCalled();
    expect(onSelect).toHaveBeenCalledWith(2);

    const enter = keyEvent('Enter');
    await fireEvent(opt2, 'keyDown', enter.event);
    expect(enter.preventDefault).not.toHaveBeenCalled();
    expect(onSelect).toHaveBeenCalledTimes(1);

    for (const mod of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey'] as const) {
      const ev = keyEvent('ArrowRight', { [mod]: true });
      await fireEvent(opt2, 'keyDown', ev.event);
      expect(ev.preventDefault).not.toHaveBeenCalled();
    }
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  test('returns empty props on native platforms', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const { getByRole } = await render(<RovingHarness selectedIndex={1} />);

    expect(getByRole('radio', { name: 'Option 0' }).props.tabIndex).toBeUndefined();
    expect(getByRole('radio', { name: 'Option 1' }).props.tabIndex).toBeUndefined();
    expect(getByRole('radio', { name: 'Option 0' }).props.onKeyDown).toBeUndefined();
  });
});

describe('Pagination accessibility', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  test('exposes aria-current="page" only on the active page and aria-checked on page sizes on web', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const onPageSizeChange = jest.fn();
    const { getByRole } = await render(
      <Pagination
        page={2}
        totalPages={5}
        onPageChange={jest.fn()}
        pageSize={25}
        onPageSizeChange={onPageSizeChange}
      />
    );

    expect(getByRole('button', { name: 'Página 2' }).props['aria-current']).toBe('page');
    expect(getByRole('button', { name: 'Página 1' }).props['aria-current']).toBeUndefined();
    expect(getByRole('button', { name: 'Página anterior' }).props['aria-current']).toBeUndefined();

    const size25 = getByRole('radio', { name: '25 / página' });
    const size10 = getByRole('radio', { name: '10 / página' });
    expect(size25.props.accessibilityState.checked).toBe(true);
    expect(size10.props.accessibilityState.checked).toBe(false);
    expect(size25.props.tabIndex).toBe(0);
    expect(size10.props.tabIndex).toBe(-1);

    await fireEvent(size25, 'keyDown', keyEvent('ArrowRight').event);
    expect(onPageSizeChange).toHaveBeenCalledWith(50);
  });

  test('omits tabIndex on native platforms and applies hitSlop to page buttons', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const { getByRole } = await render(
      <Pagination
        page={2}
        totalPages={5}
        onPageChange={jest.fn()}
        pageSize={25}
        onPageSizeChange={jest.fn()}
      />
    );

    const size25 = getByRole('radio', { name: '25 / página' });
    expect(size25.props.tabIndex).toBeUndefined();
    expect(size25.props.hitSlop).toBe(4);
    expect(getByRole('button', { name: 'Página 2' }).props.hitSlop).toBe(4);
  });
});
