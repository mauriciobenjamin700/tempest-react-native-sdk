import type { CreateThemeOptions } from './generateTheme';

/**
 * Name of a bundled theme preset.
 */
export type ThemePresetName = 'tempest' | 'violet' | 'emerald' | 'rose' | 'slate' | 'amber';

/**
 * Ready-made brand descriptions for `createTheme`. Each preset is plain data,
 * so an app can spread one and override a field
 * (`{ ...themePresets.violet, radius: 'full' }`).
 *
 * `tempest` restates the web SDK's brand, which differs from this SDK's
 * built-in native palette: use it to match a web app, not to reset to default.
 *
 * Ported from tempest-react-sdk's `themePresets`.
 */
export const themePresets: Readonly<Record<ThemePresetName, CreateThemeOptions>> = {
  tempest: {
    primary: '#0066ff',
    gray: '#667085',
    chart: ['#2563eb', '#16a34a', '#f59e0b', '#7c3aed', '#ec4899', '#06b6d4'],
  },
  violet: {
    primary: '#7c3aed',
    gray: '#6b7280',
    chart: ['#7c3aed', '#0ea5e9', '#22c55e', '#f59e0b', '#ec4899', '#14b8a6'],
  },
  emerald: {
    primary: '#059669',
    gray: '#64748b',
    chart: ['#059669', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ef4444', '#14b8a6'],
  },
  rose: {
    primary: '#e11d48',
    gray: '#71717a',
    chart: ['#e11d48', '#7c3aed', '#0ea5e9', '#16a34a', '#f59e0b', '#06b6d4'],
  },
  slate: {
    primary: '#475569',
    gray: '#64748b',
    chart: ['#475569', '#0ea5e9', '#16a34a', '#f59e0b', '#a855f7', '#06b6d4'],
  },
  amber: {
    primary: '#d97706',
    gray: '#78716c',
    chart: ['#d97706', '#0284c7', '#16a34a', '#7c3aed', '#dc2626', '#0891b2'],
  },
};

/**
 * Looks up a preset by name.
 *
 * @param name - Preset name, possibly from storage or a deep link.
 * @returns The preset options, or `undefined` for an unknown name (so an
 *   untrusted value cannot crash boot).
 */
export function getThemePreset(name: string): CreateThemeOptions | undefined {
  return Object.prototype.hasOwnProperty.call(themePresets, name)
    ? themePresets[name as ThemePresetName]
    : undefined;
}
