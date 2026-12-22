import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { Divider } from '../Divider';

const HIDDEN = { includeHiddenElements: true };
const styleOf = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID, HIDDEN).props.style);

describe('Divider', () => {
  it('keeps the default hairline with separator semantics and no focus stop', async () => {
    await render(<Divider testID="d" />);
    const line = screen.getByTestId('d', HIDDEN);
    expect(line.props.role).toBe('separator');
    expect(line.props['aria-orientation']).toBe('horizontal');
    expect(line.props.accessible).not.toBe(true);
    expect(styleOf('d')).toMatchObject({
      height: StyleSheet.hairlineWidth,
      width: '100%',
      backgroundColor: lightTheme.colors.border,
      marginVertical: lightTheme.spacing.md,
    });
  });

  it('draws a vertical line with horizontal spacing', async () => {
    await render(<Divider testID="d" orientation="vertical" spacing="sm" />);
    expect(screen.getByTestId('d', HIDDEN).props['aria-orientation']).toBe('vertical');
    expect(styleOf('d')).toMatchObject({
      width: StyleSheet.hairlineWidth,
      alignSelf: 'stretch',
      marginHorizontal: lightTheme.spacing.sm,
    });
  });

  it('draws dashed lines', async () => {
    await render(<Divider testID="d" variant="dashed" />);
    expect(styleOf('d-dash')).toMatchObject({ borderStyle: 'dashed' });
  });

  it('splits around a label and aligns it', async () => {
    await render(<Divider testID="d" label="ou" align="start" />);
    expect(screen.getByText('ou')).toBeTruthy();
    expect(styleOf('d-before').flexGrow).toBe(0);
    expect(styleOf('d-after').flexGrow).toBe(1);
    await render(<Divider testID="d" label={<Text>fim</Text>} align="end" />);
    expect(screen.getByText('fim')).toBeTruthy();
    expect(styleOf('d-after').flexGrow).toBe(0);
  });
});
