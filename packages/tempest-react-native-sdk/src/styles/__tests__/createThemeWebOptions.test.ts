import { Breakpoints, FocusRing, Motion, SpaceScale, ZIndex } from '../scales';
import { contrastRatio } from '../color';
import { createTheme, darkTheme, lightTheme } from '../theme';
import { getThemePreset, themePresets } from '../themePresets';
import { RADIUS_PRESETS, themeContrast } from '../generateTheme';
import { Radius, Shadows } from '../tokens';

describe('createTheme with the web SDK options shape', () => {
  test('generates both schemes from a brand description', () => {
    const generated = createTheme({ primary: '#7c3aed' });

    expect(generated.light.mode).toBe('light');
    expect(generated.dark.mode).toBe('dark');
    expect(generated.light.colors.primary).toBe('#7c3aed');
    expect(generated.light.colors.accent).toBe('#7c3aed');
    expect(generated.light.colors.accentText).toBe('#ffffff');
    expect(generated.light.colors.primaryHover).not.toBe(lightTheme.colors.primaryHover);
    expect(generated.dark.colors.primary).toBe('#7c3aed');
    expect(generated.light.colors.background).toBe(lightTheme.colors.background);
  });

  test('returns the base themes when called without options', () => {
    const generated = createTheme();
    expect(generated.light).toBe(lightTheme);
    expect(generated.dark).toBe(darkTheme);
  });

  test('picks a dark foreground for a light brand', () => {
    const theme = createTheme('light', { primary: '#facc15' });
    expect(theme.colors.primaryForeground).toBe('#101828');
    expect(contrastRatio(theme.colors.primary, theme.colors.primaryForeground)).toBeGreaterThan(4.5);
  });

  test('repaints surfaces from gray and re-measures the focus ring against them', () => {
    const theme = createTheme('dark', { gray: '#64748b' });
    expect(theme.colors.background).not.toBe(darkTheme.colors.background);
    expect(theme.colors.bg).toBe(theme.colors.background);
    expect(theme.colors.surface2).toBe(theme.colors.surfaceSubtle);
    expect(theme.colors.accent).toBe(darkTheme.colors.accent);
    for (const surface of [theme.colors.bg, theme.colors.surface, theme.colors.surface2]) {
      expect(contrastRatio(theme.colors.focusRingColor, surface)).toBeGreaterThanOrEqual(3);
    }
    expect(contrastRatio(theme.colors.text, theme.colors.surface3)).toBeGreaterThan(4.5);
  });

  test('regenerates a status family', () => {
    const theme = createTheme('light', { danger: '#e11d48' });
    expect(theme.colors.danger).not.toBe(lightTheme.colors.danger);
    expect(theme.colors.dangerTint).toBe(theme.colors.dangerBg);
    expect(theme.colors.success).toBe(lightTheme.colors.success);
    expect(contrastRatio(theme.colors.dangerSolid, theme.colors.dangerOnSolid)).toBeGreaterThan(3);
  });

  test('cycles a short chart palette over all eight slots', () => {
    const theme = createTheme('light', { chart: ['#111111', '#222222', '#333333'] });
    expect(theme.chart).toEqual(['#111111', '#222222', '#333333']);
    expect(theme.colors.chart3).toBe('#333333');
    expect(theme.colors.chart4).toBe('#111111');
    expect(theme.colors.chart8).toBe('#222222');
  });

  test('applies radius presets and web step strings', () => {
    expect(createTheme('light', { radius: 'none' }).radius).toEqual({ ...Radius, ...RADIUS_PRESETS.none });
    const custom = createTheme('light', { radius: { md: '10px', lg: '1rem', xl: 'bad' } });
    expect(custom.radius.md).toBe(10);
    expect(custom.radius.lg).toBe(16);
    expect(custom.radius.xl).toBe(Radius.xl);
  });

  test('makes the focus ring translucent on request and warns in development', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const theme = createTheme('light', { primary: '#0066ff', focusRingAlpha: 0.35 });
    expect(theme.colors.focusRingColor).toMatch(/^rgb\(\d+ \d+ \d+ \/ 0\.35\)$/);
    expect(theme.colors.selectedIndicator).toMatch(/^#[0-9a-f]{6}$/);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('focusRingAlpha: 0.35'));
    warn.mockRestore();
  });

  test('lets native overrides win over web options in the same object', () => {
    const theme = createTheme('light', { primary: '#7c3aed', colors: { accent: '#010203' } });
    expect(theme.colors.accent).toBe('#010203');
    expect(theme.colors.primary).toBe('#010203');
    expect(theme.colors.primaryHover).toBe(createTheme('light', { primary: '#7c3aed' }).colors.primaryHover);
  });

  test('keeps an explicit alias override over the native sync', () => {
    const theme = createTheme('light', { colors: { accent: '#010203', primary: '#0a0b0c' } });
    expect(theme.colors.accent).toBe('#010203');
    expect(theme.colors.primary).toBe('#0a0b0c');
  });

  test('a web token name in colors updates the native token and its other names', () => {
    const { colors } = createTheme('light', {
      colors: { primary: '#112233', bg: '#eeeeee', textOnPrimary: '#fafafa', infoTint: '#ddeeff' },
    });
    expect(colors.accent).toBe('#112233');
    expect(colors.background).toBe('#eeeeee');
    expect(colors.accentText).toBe('#fafafa');
    expect(colors.primaryForeground).toBe('#fafafa');
    expect(colors.infoBg).toBe('#ddeeff');
  });

  test('a web token name in colors wins over the generated brand', () => {
    const { colors } = createTheme('dark', { primary: '#7c3aed', colors: { primary: '#112233' } });
    expect(colors.accent).toBe('#112233');
    expect(colors.primary).toBe('#112233');
  });

  test('chart colors follow the native tokens but never change them', () => {
    const chart = createTheme('light', { colors: { chartGrid: '#111111', chartAxis: '#222222' } });
    expect(chart.colors.border).toBe(lightTheme.colors.border);
    expect(chart.colors.textMuted).toBe(lightTheme.colors.textMuted);

    const muted = createTheme('light', { colors: { textSubtle: '#333333' } });
    expect(muted.colors.textMuted).toBe('#333333');
    expect(muted.colors.chartAxis).toBe('#333333');
  });
});

describe('themeContrast', () => {
  test('measures the foreground over the brand, null without primary', () => {
    expect(themeContrast({})).toBeNull();
    expect(themeContrast({ primary: '#0066ff' })).toBeGreaterThan(4.5);
  });
});

describe('theme presets', () => {
  test('pin the ported web presets', () => {
    expect(Object.keys(themePresets)).toEqual(['tempest', 'violet', 'emerald', 'rose', 'slate', 'amber']);
    expect(themePresets.tempest).toEqual({
      primary: '#0066ff',
      gray: '#667085',
      chart: ['#2563eb', '#16a34a', '#f59e0b', '#7c3aed', '#ec4899', '#06b6d4'],
    });
    expect(themePresets.amber.primary).toBe('#d97706');
  });

  test('looks presets up safely', () => {
    expect(getThemePreset('violet')).toBe(themePresets.violet);
    expect(getThemePreset('nope')).toBeUndefined();
    expect(getThemePreset('toString')).toBeUndefined();
  });

  test('feeds createTheme', () => {
    const { light } = createTheme(themePresets.rose);
    expect(light.colors.primary).toBe('#e11d48');
    expect(light.chart).toEqual(themePresets.rose.chart);
  });
});

describe('ported scales', () => {
  test('pin radius presets', () => {
    expect(RADIUS_PRESETS.md).toEqual({ xs: 2, sm: 4, md: 8, lg: 12, xl: 16, '2xl': 24 });
    expect(RADIUS_PRESETS.full).toEqual({ xs: 4, sm: 8, md: 9999, lg: 9999, xl: 9999, '2xl': 9999 });
    expect(RADIUS_PRESETS.xl['2xl']).toBe(44);
  });

  test('pin space, z-index, breakpoints, focus ring and motion', () => {
    expect(SpaceScale).toEqual({
      0: 0, 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 7: 28, 8: 32, 10: 40, 12: 48, 16: 64, 20: 80, 24: 96,
    });
    expect(ZIndex).toEqual({
      base: 0, raised: 10, dropdown: 1000, sticky: 1020, overlay: 1050, modal: 1100, popover: 1150, toast: 1200, tooltip: 1300,
    });
    expect(Breakpoints).toEqual({ xs: 480, sm: 640, md: 768, lg: 1024, xl: 1280, '2xl': 1536 });
    expect(FocusRing).toEqual({ width: 3, offset: 2 });
    expect(Motion.duration).toEqual({ instant: 0, fast: 120, base: 180, slow: 280, slower: 420 });
    expect(Motion.easing.inOut).toEqual([0.4, 0, 0.2, 1]);
    expect(Motion.easing.bounce).toEqual([0.34, 1.56, 0.64, 1]);
  });

  test('add the web radius and shadow steps without changing the native ones', () => {
    expect(Radius).toEqual({ xs: 4, sm: 8, md: 12, lg: 16, xl: 20, '2xl': 28, full: 9999 });
    expect(Object.keys(Shadows)).toEqual(['none', 'xs', 'sm', 'md', 'lg', 'xl']);
    expect(Shadows.sm.shadowRadius).toBe(8);
    expect(Shadows.lg.shadowOffset.height).toBeGreaterThan(Shadows.md.shadowOffset.height);
  });

  test('halve the web blur in the ported shadow steps', () => {
    expect(Shadows.xs.shadowRadius).toBe(1);
    expect(Shadows.lg.shadowRadius).toBe(16);
    expect(Shadows.xl.shadowRadius).toBe(24);
  });
});
