import type { AppTheme } from '../../../../styles/theme';

/**
 * Scrim color behind the SDK's modal overlays (Modal, Drawer, ConfirmDialog).
 *
 * The palette has no overlay token, so this keeps the same values as
 * `BottomSheet`: a slate wash in the light theme (the web SDK's
 * `rgba(15, 23, 42, …)`) and a deeper black in the dark theme, where the
 * slate tint would read as grey over a dark surface.
 *
 * @param theme - Active theme.
 * @returns The backdrop color for the theme's mode.
 */
export function overlayBackdropColor(theme: AppTheme): string {
  return theme.mode === 'dark' ? 'rgba(0, 0, 0, 0.56)' : 'rgba(15, 23, 42, 0.36)';
}

/**
 * Close handler that ignores the request, for `onRequestClose` when a dialog
 * must stay open (e.g. `closeOnEsc={false}` or a confirmation in flight).
 * React Native's `Modal` expects the prop on Android, so it is never omitted.
 */
export function ignoreCloseRequest(): void {}
