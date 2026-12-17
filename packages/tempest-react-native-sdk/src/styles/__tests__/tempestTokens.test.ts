import {
  AA_TEXT_CONTRAST,
  DEFAULT_CHART_COLORS,
  DEFAULT_INFO_COLORS,
  DEFAULT_NEUTRAL_EXTRAS,
  FOCUS_RING_CANDIDATES,
  INDICATOR_CONTRAST,
  ON_SOLID_INK,
 THEME_STATUSES } from '../tempestColors';
import { contrastRatio } from '../color';
import { darkTheme, lightTheme, type AppTheme } from '../theme';
import { Palette } from '../tokens';

describe('ported web token constants', () => {
  test('pin the web SDK defaults and thresholds', () => {
    expect(THEME_STATUSES).toEqual(['success', 'warning', 'danger', 'info']);
    expect(ON_SOLID_INK).toBe('#1f0606');
    expect(AA_TEXT_CONTRAST).toBe(4.5);
    expect(INDICATOR_CONTRAST).toBe(3);
    expect(FOCUS_RING_CANDIDATES).toEqual([500, 600, 700, 800, 900]);
    expect(DEFAULT_CHART_COLORS.light).toEqual([
      '#2563eb', '#16a34a', '#f59e0b', '#7c3aed', '#ec4899', '#06b6d4', '#ea580c', '#0f766e',
    ]);
    expect(DEFAULT_CHART_COLORS.dark).toEqual([
      '#60a5fa', '#4ade80', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee', '#fb923c', '#2dd4bf',
    ]);
    expect(DEFAULT_INFO_COLORS).toEqual({
      light: { info: '#1d4ed8', infoTint: '#dbeafe' },
      dark: { info: '#60a5fa', infoTint: '#0a1730' },
    });
    expect(DEFAULT_NEUTRAL_EXTRAS).toEqual({
      light: { surface3: '#e4e7ec', borderStrong: '#d0d5dd' },
      dark: { surface3: '#262d3f', borderStrong: '#3a4258' },
    });
  });
});

describe.each<[string, AppTheme, 'light' | 'dark']>([
  ['light', lightTheme, 'light'],
  ['dark', darkTheme, 'dark'],
])('%s theme web aliases', (_name, theme, mode) => {
  const { colors } = theme;

  test('keeps every native token value untouched', () => {
    for (const [key, value] of Object.entries(Palette[mode])) {
      expect(colors[key as keyof typeof colors]).toBe(value);
    }
  });

  test('aliases web names to their native counterparts', () => {
    expect(colors.primary).toBe(colors.accent);
    expect(colors.bg).toBe(colors.background);
    expect(colors.surface2).toBe(colors.surfaceSubtle);
    expect(colors.primarySoft).toBe(colors.accentTint);
    expect(colors.primaryForeground).toBe(colors.accentText);
    expect(colors.textOnPrimary).toBe(colors.accentText);
    expect(colors.textSubtle).toBe(colors.textMuted);
    expect(colors.successBg).toBe(colors.successTint);
    expect(colors.warningBg).toBe(colors.warningTint);
    expect(colors.dangerBg).toBe(colors.dangerTint);
    expect(colors.chartGrid).toBe(colors.border);
  });

  test('exposes the chart cycle as tokens and as a list', () => {
    expect(theme.chart).toEqual(DEFAULT_CHART_COLORS[mode]);
    expect(colors.chart1).toBe(theme.chart[0]);
    expect(colors.chart8).toBe(theme.chart[7]);
  });

  test('derives a focus ring that clears 3:1 on every surface', () => {
    for (const surface of [colors.bg, colors.surface, colors.surface2, colors.surface3]) {
      expect(contrastRatio(colors.focusRingColor, surface)).toBeGreaterThanOrEqual(3);
    }
    expect(colors.selectedIndicator).toBe(colors.focusRingColor);
  });

  test('derives readable text on the primary soft tint', () => {
    expect(contrastRatio(colors.primaryOnSoft, colors.primarySoft)).toBeGreaterThanOrEqual(4.5);
  });

  test('derives readable ink on every status solid fill', () => {
    for (const status of THEME_STATUSES) {
      const solid = colors[`${status}Solid`];
      const onSolid = colors[`${status}OnSolid`];
      expect(contrastRatio(solid, onSolid)).toBeGreaterThanOrEqual(3);
    }
  });
});
