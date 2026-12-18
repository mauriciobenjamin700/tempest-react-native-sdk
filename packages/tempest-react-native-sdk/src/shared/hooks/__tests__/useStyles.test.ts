import { createElement, type PropsWithChildren, useContext, useMemo } from 'react';
import { StyleSheet, Text } from 'react-native';
import { render } from '@testing-library/react-native';

import { ThemeModeContext } from '../useTheme';
import { useStyles } from '../useStyles';
import { type AppTheme, createTheme, darkTheme, lightTheme } from '../../../styles/theme';

function ThemeWrapper({ theme, children }: PropsWithChildren<{ theme: AppTheme }>) {
  const baseContext = useContext(ThemeModeContext);
  const value = useMemo(
    () => ({
      ...baseContext,
      mode: theme.mode,
      theme,
    }),
    [baseContext, theme],
  );

  return createElement(ThemeModeContext.Provider, { value }, children);
}

describe('useStyles', () => {
  test('caches factory output per AppTheme reference and recomputes on theme change', async () => {
    const factory = jest.fn((theme: AppTheme) =>
      StyleSheet.create({
        label: {
          color: theme.colors.text,
          backgroundColor: theme.colors.background,
        },
      }),
    );

    const results: ReturnType<typeof factory>[] = [];

    function Consumer({ id }: { id: string }) {
      const styles = useStyles(factory);
      results.push(styles);
      return createElement(Text, { testID: id, style: styles.label }, id);
    }

    const { rerender } = await render(
      createElement(
        ThemeWrapper,
        { theme: lightTheme },
        createElement(Consumer, { id: 'first' }),
        createElement(Consumer, { id: 'second' }),
      ),
    );

    expect(factory).toHaveBeenCalledTimes(1);
    expect(results).toHaveLength(2);
    expect(results[0]).toBe(results[1]);
    expect(results[0].label.color).toBe(lightTheme.colors.text);

    results.length = 0;

    await rerender(
      createElement(
        ThemeWrapper,
        { theme: darkTheme },
        createElement(Consumer, { id: 'first' }),
        createElement(Consumer, { id: 'second' }),
      ),
    );

    expect(factory).toHaveBeenCalledTimes(2);
    expect(results).toHaveLength(2);
    expect(results[0]).toBe(results[1]);
    expect(results[0].label.color).toBe(darkTheme.colors.text);

    const customTheme = createTheme('light', { colors: { text: '#AA1122' } });
    results.length = 0;

    await rerender(
      createElement(
        ThemeWrapper,
        { theme: customTheme },
        createElement(Consumer, { id: 'first' }),
      ),
    );

    expect(factory).toHaveBeenCalledTimes(3);
    expect(results[0].label.color).toBe('#AA1122');
  });
});
