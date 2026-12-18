import { createTheme, darkTheme, lightTheme } from '../theme';
import { Fonts, Palette, Radius, Shadows, Spacing, TypographyScale } from '../tokens';

describe('createTheme', () => {
  test('preserves base tokens when overriding only colors.accent', () => {
    const custom = createTheme('light', { colors: { accent: '#112233' } });

    expect(custom.mode).toBe('light');
    expect(custom.colors.accent).toBe('#112233');
    expect(custom.colors.background).toBe(Palette.light.background);
    expect(custom.colors.text).toBe(Palette.light.text);
    expect(custom.spacing.lg).toBe(Spacing.lg);
    expect(custom.radius.md).toBe(Radius.md);
    expect(custom.typography).toBe(TypographyScale);
    expect(custom.fonts).toBe(Fonts);
    expect(custom.shadows).toBe(Shadows);
    expect(lightTheme.colors.accent).toBe(Palette.light.accent);
  });

  test('supports dark mode overrides independently', () => {
    const custom = createTheme('dark', {
      colors: { surface: '#222831' },
      spacing: { md: 14 },
      radius: { md: 10 },
    });

    expect(custom.mode).toBe('dark');
    expect(custom.colors.surface).toBe('#222831');
    expect(custom.colors.background).toBe(Palette.dark.background);
    expect(custom.spacing.md).toBe(14);
    expect(custom.spacing.lg).toBe(Spacing.lg);
    expect(custom.radius.md).toBe(10);
    expect(custom.radius.lg).toBe(Radius.lg);
    expect(darkTheme.radius.md).toBe(Radius.md);
  });

  test('returns base theme reference when overrides are omitted', () => {
    expect(createTheme('light')).toBe(lightTheme);
    expect(createTheme('dark')).toBe(darkTheme);
  });
});
