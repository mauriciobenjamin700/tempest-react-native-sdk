import { act, render } from '@testing-library/react-native';
import { isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { AccessibilityInfo, StyleSheet, Text } from 'react-native';

import { lightTheme } from '../../styles/theme';

import { GlassSurface } from '../GlassSurface';
import { SFSymbol } from '../SFSymbol';

jest.mock('expo-glass-effect', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    GlassView: (props: Record<string, unknown>) =>
      createElement(View, { ...props, testID: 'glass-view' }),
    isGlassEffectAPIAvailable: jest.fn(() => true),
    isLiquidGlassAvailable: jest.fn(() => true),
  };
});

jest.mock('expo-symbols', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    SymbolView: (props: Record<string, unknown>) =>
      createElement(View, { ...props, testID: 'symbol-view' }),
  };
});

describe('GlassSurface', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    (isLiquidGlassAvailable as jest.Mock).mockReturnValue(true);
    (isGlassEffectAPIAvailable as jest.Mock).mockReturnValue(true);
    jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValue(false);
  });

  test('renders Liquid Glass with theme tint and the chosen variant', async () => {
    const { getByTestId, getByText } = await render(
      <GlassSurface variant="clear" tint="accent" interactive>
        <Text>Conteúdo</Text>
      </GlassSurface>
    );
    const glass = getByTestId('glass-view');

    expect(getByText('Conteúdo')).toBeTruthy();
    expect(glass.props.glassEffectStyle).toBe('clear');
    expect(glass.props.tintColor).toBe(lightTheme.colors.accent);
    expect(glass.props.isInteractive).toBe(true);
    expect(glass.props.colorScheme).toBe('light');
  });

  test.each([
    ['iOS < 26', () => (isLiquidGlassAvailable as jest.Mock).mockReturnValue(false)],
    ['an iOS 26 beta without the API', () => (isGlassEffectAPIAvailable as jest.Mock).mockReturnValue(false)],
  ])('falls back to an opaque themed surface on %s', async (_label, arrange) => {
    arrange();

    const { queryByTestId, getByTestId } = await render(<GlassSurface testID="surface" />);

    expect(queryByTestId('glass-view')).toBeNull();
    expect(getByTestId('surface')).toHaveStyle({ backgroundColor: lightTheme.colors.surface });
  });

  test('falls back when Reduce Transparency is on', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValue(true);

    const { queryByTestId } = await render(<GlassSurface testID="surface" />);
    await act(async () => undefined);

    expect(queryByTestId('glass-view')).toBeNull();
    expect(queryByTestId('surface')).toBeTruthy();
  });

  test('keeps the fallback surface clipped and without a shadow iOS would cut off', async () => {
    (isLiquidGlassAvailable as jest.Mock).mockReturnValue(false);

    const { getByTestId } = await render(<GlassSurface testID="surface" />);
    const style = StyleSheet.flatten(getByTestId('surface').props.style);

    expect(style.overflow).toBe('hidden');
    expect(style.shadowOpacity).toBeUndefined();
  });
});

describe('SFSymbol', () => {
  test('tints with theme tokens and is decorative without a label', async () => {
    const { getByTestId } = await render(
      <SFSymbol name="heart.fill" color="danger" type="palette" paletteColors={['accent']} />
    );
    const symbol = getByTestId('symbol-view', { includeHiddenElements: true });

    expect(symbol.props.name).toBe('heart.fill');
    expect(symbol.props.size).toBe(24);
    expect(symbol.props.tintColor).toBe(lightTheme.colors.danger);
    expect(symbol.props.colors).toEqual([lightTheme.colors.accent]);
    expect(symbol.props.accessible).toBe(false);
    expect(symbol.props.accessibilityElementsHidden).toBe(true);
  });

  test('is announced as an image when labelled', async () => {
    const { getByRole } = await render(<SFSymbol name="star" accessibilityLabel="Favorito" />);

    expect(getByRole('image', { name: 'Favorito' })).toBeTruthy();
  });

  test.each([
    ['multicolor', undefined],
    ['palette', ['accent', 'danger']],
  ] as const)('does not flatten %s symbols with a tint', async (type, colors) => {
    const { getByTestId } = await render(
      <SFSymbol name="cloud.sun.fill" type={type} paletteColors={colors ? [...colors] : undefined} />
    );

    const symbol = getByTestId('symbol-view', { includeHiddenElements: true });
    expect(symbol.props.tintColor).toBeUndefined();
  });
});
