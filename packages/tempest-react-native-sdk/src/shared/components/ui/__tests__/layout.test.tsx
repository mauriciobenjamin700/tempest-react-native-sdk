import { act, fireEvent, render } from '@testing-library/react-native';
import { Dimensions, StyleSheet, Text } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { Container, Stack } from '../Layout';
import { For } from '../For';
import { Grid } from '../Layout/Grid';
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

  test('Grid spreads the items of a For and of a Fragment over the columns', async () => {
    const { getByTestId, getByText } = await render(
      <Grid testID="g" columns={3}>
        <For each={['a', 'b', 'c', 'd']}>{(cell) => <Text>{cell}</Text>}</For>
        <>
          <Text>e</Text>
        </>
      </Grid>
    );
    expect(getByTestId('g').children).toHaveLength(2);
    expect(getByText('a').parent?.parent).toBe(getByText('c').parent?.parent);
    expect(getByText('d').parent?.parent).toBe(getByText('e').parent?.parent);
    expect(getByText('a').parent).not.toBe(getByText('b').parent);
  });

  test('Grid renders the For fallback in one cell when the list is empty', async () => {
    const { getByText } = await render(
      <Grid columns={2}>
        <For each={[]} fallback={<Text>vazio</Text>}>
          {() => <Text>item</Text>}
        </For>
      </Grid>
    );
    expect(getByText('vazio').parent?.parent?.children).toHaveLength(2);
  });

  test('Grid and Stack wrap plain-text children in themed text', async () => {
    const n = 3;
    const { getByText } = await render(
      <>
        <Stack>Total: {n}</Stack>
        <Container>Rodapé</Container>
        <Grid columns={2}>
          célula
          <Text>b</Text>
        </Grid>
      </>
    );
    for (const text of ['Total: 3', 'Rodapé', 'célula']) {
      expect(StyleSheet.flatten(getByText(text).props.style).color).toBe(lightTheme.colors.text);
    }
  });

  test('columnWeights fits auto-fill and auto-fit tracks to the available width', () => {
    expect(columnWeights('repeat(auto-fill, minmax(200px, 1fr))', 650, 16)).toEqual([1, 1, 1]);
    expect(columnWeights('repeat(auto-fit, 120px)', 500, 0)).toEqual([1, 1, 1, 1]);
    expect(columnWeights('repeat(auto-fill, minmax(200px, 1fr))', 100, 0)).toEqual([1]);
    expect(columnWeights('repeat(auto-fill, minmax(200px, 1fr))')).toEqual([1]);
  });

  test('Grid resolves auto-fill columns from its measured width', async () => {
    const { getByTestId } = await render(
      <Grid testID="g" columns="repeat(auto-fill, minmax(100px, 1fr))" gap={0}>
        {['a', 'b', 'c', 'd'].map((cell) => (
          <Text key={cell}>{cell}</Text>
        ))}
      </Grid>
    );
    expect(getByTestId('g').children).toHaveLength(4);
    await fireEvent(getByTestId('g'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 420, height: 100 } },
    });
    expect(getByTestId('g').children).toHaveLength(1);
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
