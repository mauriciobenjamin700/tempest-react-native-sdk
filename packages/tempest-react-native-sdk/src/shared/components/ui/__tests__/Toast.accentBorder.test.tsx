import { act, renderHook, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { AccessibilityInfo, StyleSheet, type ViewStyle } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { type ToastApi, type ToastVariant, useToast } from '../Toast/context';
import { ToastProvider, type ToastProviderProps } from '../Toast';

jest.mock('../internal/picker/PickerPortal', () => ({
  PickerPortal: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);

const VARIANTS: [ToastVariant, string][] = [
  ['info', lightTheme.colors.infoSolid],
  ['success', lightTheme.colors.successSolid],
  ['warning', lightTheme.colors.warningSolid],
  ['error', lightTheme.colors.dangerSolid],
  ['danger', lightTheme.colors.dangerSolid],
];

async function renderToast(props: Omit<ToastProviderProps, 'children'> = {}): Promise<ToastApi> {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ToastProvider {...props}>{children}</ToastProvider>
  );
  const { result } = await renderHook(() => useToast(), { wrapper });
  return result.current;
}

function toastStyle(id: string): ViewStyle {
  return StyleSheet.flatten(screen.getByTestId(`toast-${id}`).props.style);
}

describe('ToastProvider showAccentBorder', () => {
  it.each(VARIANTS)('draws the 4px %s accent by default', async (variant, color) => {
    const toast = await renderToast();
    await act(async () => {
      toast.show({ id: 'a', description: 'Oi', variant });
    });
    expect(toastStyle('a')).toMatchObject({ borderLeftWidth: 4, borderLeftColor: color });
  });

  it.each(VARIANTS)('matches the other sides for %s when disabled', async (variant) => {
    const toast = await renderToast({ showAccentBorder: false });
    await act(async () => {
      toast.show({ id: 'a', description: 'Oi', variant });
    });
    expect(toastStyle('a')).toMatchObject({
      borderWidth: 1,
      borderLeftWidth: 1,
      borderColor: lightTheme.colors.border,
      borderLeftColor: lightTheme.colors.border,
    });
  });

  it('lets one toast override the provider default', async () => {
    const toast = await renderToast({ showAccentBorder: false });
    await act(async () => {
      toast.error('Falhou', { id: 'on', showAccentBorder: true });
      toast.success('Salvo', { id: 'off' });
    });
    expect(toastStyle('on')).toMatchObject({
      borderLeftWidth: 4,
      borderLeftColor: lightTheme.colors.dangerSolid,
    });
    expect(toastStyle('off')).toMatchObject({
      borderLeftWidth: 1,
      borderLeftColor: lightTheme.colors.border,
    });
  });

  it('lets one toast hide the accent under the default provider', async () => {
    const toast = await renderToast();
    await act(async () => {
      toast.warning('Cuidado', { id: 'w', showAccentBorder: false });
    });
    expect(toastStyle('w')).toMatchObject({
      borderLeftWidth: 1,
      borderLeftColor: lightTheme.colors.border,
    });
  });
});
