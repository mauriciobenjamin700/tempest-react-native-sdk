import { act, render } from '@testing-library/react-native';
import { Dimensions, StyleSheet, Text } from 'react-native';

import { lightTheme } from '@/styles';

import { Container, Grid, Stack } from '../index';
import { resolveGap } from '../Layout/gap';
import { columnWeights } from '../Layout/grid';

async function setWindowWidth(width: number): Promise<void> {
  const metrics = { width, height: 800, scale: 1, fontScale: 1 };
  await act(async () => {
    Dimensions.set({ window: metrics, screen: metrics });
  });
}

describe('Layout (Container, Stack, Grid)', () => {
  afterEach(async () => {
    await setWindowWidth(390);
  });

  test('Container caps the width by size and widens padding on desktop', async () => {
    await setWindowWidth(390);
    const { getByTestId } = await render(<Container testID="c" size="sm" />);
    let style = StyleSheet.flatten(getByTestId('c').props.style);
    expect(style.maxWidth).toBe(640);
    expect(style.paddingHorizontal).toBe(lightTheme.spacing.lg);

    await setWindowWidth(1200);
    style = StyleSheet.flatten(getByTestId('c').props.style);
    expect(style.paddingHorizontal).toBe(lightTheme.spacing.xxl);
  });

  test('Stack resolves responsive direction and the 4dp gap scale', async () => {
    await setWindowWidth(390);
    const { getByTestId } = await render(
      <Stack testID="s" direction={{ mobile: 'vertical', desktop: 'horizontal' }} gap={3} justify="between">
        <Text>a</Text>
      </Stack>
    );
    let style = StyleSheet.flatten(getByTestId('s').props.style);
    expect(style.flexDirection).toBe('column');
    expect(style.gap).toBe(12);
    expect(style.justifyContent).toBe('space-between');

    await setWindowWidth(1200);
    style = StyleSheet.flatten(getByTestId('s').props.style);
    expect(style.flexDirection).toBe('row');
  });

  test('Grid lays children in rows of `columns` cells and pads the last row', async () => {
    const { getByTestId, getByText } = await render(
      <Grid testID="g" columns={2} gap="8px">
        <Text>1</Text>
        <Text>2</Text>
        <Text>3</Text>
      </Grid>
    );
    const grid = getByTestId('g');
    expect(StyleSheet.flatten(grid.props.style).gap).toBe(8);
    expect(grid.children).toHaveLength(2);
    const lastRow = getByText('3').parent?.parent;
    expect(lastRow?.children).toHaveLength(2);
  });

  test('columnWeights and resolveGap port the web semantics', () => {
    expect(columnWeights(3)).toEqual([1, 1, 1]);
    expect(columnWeights('1fr 2fr')).toEqual([1, 2]);
    expect(columnWeights('repeat(3, minmax(0, 1fr))')).toEqual([1, 1, 1]);
    expect(columnWeights('200px 1fr')).toEqual([1, 1]);
    expect(resolveGap('Stack', 6)).toBe(24);
    expect(resolveGap('Stack', '1.5rem')).toBe(24);
    expect(resolveGap('Stack', '50%')).toBeUndefined();
  });

  test('warns once for pixel-like numeric gaps', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    resolveGap('Grid', 24);
    resolveGap('Stack', 24);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});
