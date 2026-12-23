import { act, fireEvent, renderHook, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { toastStackPosition } from '../Toast/position';
import { type ToastApi, useToast } from '../Toast/context';
import { ToastProvider, type ToastProviderProps } from '../Toast';

jest.mock('../internal/picker/PickerPortal', () => {
  const { View: MockView } = jest.requireActual('react-native');
  return {
    PickerPortal: ({ children }: { children: ReactNode }) => (
      <MockView testID="picker-portal">{children}</MockView>
    ),
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 40, right: 0, bottom: 20, left: 0 }),
}));

const reduceMotionSpy = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled');
const announceSpy = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
const HIDDEN = { includeHiddenElements: true };
const originalOS = Platform.OS;

beforeEach(() => {
  jest.useFakeTimers();
  reduceMotionSpy.mockReset();
  reduceMotionSpy.mockResolvedValue(true);
  announceSpy.mockReset();
});

afterEach(() => {
  jest.useRealTimers();
  Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
});

async function renderToast(props: Omit<ToastProviderProps, 'children'> = {}): Promise<ToastApi> {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ToastProvider {...props}>{children}</ToastProvider>
  );
  const { result } = await renderHook(() => useToast(), { wrapper });
  return result.current;
}

describe('ToastProvider / useToast', () => {
  it('throws outside the provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(renderHook(() => useToast())).rejects.toThrow(
      'useToast must be used inside a <ToastProvider>'
    );
  });

  it('shows a variant toast and auto-dismisses after the default duration', async () => {
    const toast = await renderToast({ defaultDuration: 1000 });
    let id = '';
    await act(async () => {
      id = toast.success('Salvo com sucesso', { title: 'Pronto' });
    });
    expect(id).toBe('toast-1');
    expect(screen.getByText('Pronto')).toBeOnTheScreen();
    expect(screen.getByText('Salvo com sucesso')).toBeOnTheScreen();
    expect(StyleSheet.flatten(screen.getByTestId('toast-toast-1').props.style).borderLeftColor).toBe(
      lightTheme.colors.successSolid
    );

    await act(async () => jest.advanceTimersByTime(1000));
    expect(screen.queryByText('Salvo com sucesso')).toBeNull();
  });

  it('keeps a toast with duration 0 until the close button is pressed', async () => {
    const toast = await renderToast();
    await act(async () => {
      toast.error('Falhou', { duration: 0 });
    });
    await act(async () => jest.advanceTimersByTime(60_000));
    expect(screen.getByText('Falhou')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Fechar notificação' }));
    expect(screen.queryByText('Falhou')).toBeNull();
  });

  it('dismisses by id and replaces a toast shown again with the same id', async () => {
    const toast = await renderToast();
    await act(async () => {
      toast.info('Enviando…', { id: 'upload', duration: 0 });
      toast.info('Enviado', { id: 'upload', duration: 0 });
    });
    expect(screen.queryByText('Enviando…')).toBeNull();
    expect(screen.getAllByText('Enviado')).toHaveLength(1);
    await act(async () => toast.dismiss('upload'));
    expect(screen.queryByText('Enviado')).toBeNull();
  });

  it('restarts the auto-dismiss timer when a toast is replaced by id', async () => {
    const toast = await renderToast({ defaultDuration: 4000 });
    await act(async () => {
      toast.info('Enviando…', { id: 'upload' });
    });
    await act(async () => jest.advanceTimersByTime(3900));
    await act(async () => {
      toast.info('Enviado', { id: 'upload' });
    });
    await act(async () => jest.advanceTimersByTime(3900));
    expect(screen.getByText('Enviado')).toBeOnTheScreen();
    await act(async () => jest.advanceTimersByTime(100));
    expect(screen.queryByText('Enviado')).toBeNull();
  });

  it('counts generated ids only, like the web SDK', async () => {
    const toast = await renderToast();
    let ids: string[] = [];
    await act(async () => {
      ids = [toast.info('Fixo', { id: 'fixed' }), toast.info('Gerado')];
    });
    expect(ids).toEqual(['fixed', 'toast-1']);
  });

  it('skips a toast with no text and no renderable icon', async () => {
    const toast = await renderToast();
    await act(async () => {
      toast.error('');
      toast.show({ icon: <></> });
    });
    expect(screen.queryByTestId(/^toast-/)).toBeNull();
  });

  it('hides a decorative icon and labels a meaningful one', async () => {
    const toast = await renderToast();
    await act(async () => {
      toast.warning('Atenção', { icon: <Text>deco</Text>, duration: 0 });
      toast.show({ title: 'Conquista', icon: <Text>badge</Text>, iconLabel: 'Medalha', duration: 0 });
    });
    expect(screen.queryByText('deco')).toBeNull();
    expect(screen.getByText('deco', HIDDEN)).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Medalha' })).toBeOnTheScreen();
  });

  it('announces the text on iOS', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const toast = await renderToast();
    await act(async () => {
      toast.show({ title: 'Pronto', description: 'Arquivo salvo' });
    });
    expect(announceSpy).toHaveBeenCalledWith('Pronto. Arquivo salvo');
  });

  it('announces twice on iOS when the same id and text are shown again', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const toast = await renderToast();
    await act(async () => {
      toast.show({ id: 'x', title: 'Pronto' });
    });
    await act(async () => {
      toast.show({ id: 'x', title: 'Pronto' });
    });
    expect(announceSpy).toHaveBeenCalledTimes(2);
  });

  it('portals the live stack on web with fixed position above modals', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const toast = await renderToast();
    await act(async () => {
      toast.success('Salvo');
    });
    const portal = screen.getByTestId('picker-portal');
    const stack = portal.children[0];
    if (typeof stack === 'string' || !stack) {
      throw new Error('Expected live stack View inside PickerPortal');
    }
    expect(stack.props['aria-live']).toBe('polite');
    const stackStyle = StyleSheet.flatten(stack.props.style);
    expect(stackStyle.position).toBe('fixed');
    expect(stackStyle.zIndex).toBeGreaterThan(10000);
    expect(screen.getByText('Salvo')).toBeOnTheScreen();
  });

  it('keeps the stack non-fixed on native and renders the toast', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const toast = await renderToast();
    await act(async () => {
      toast.success('Salvo');
    });
    const portal = screen.getByTestId('picker-portal');
    const stack = portal.children[0];
    if (typeof stack === 'string' || !stack) {
      throw new Error('Expected live stack View inside PickerPortal');
    }
    expect(stack.props['aria-live']).toBe('polite');
    const stackStyle = StyleSheet.flatten(stack.props.style);
    expect(stackStyle.position).not.toBe('fixed');
    expect(screen.getByText('Salvo')).toBeOnTheScreen();
  });
});

describe('toastStackPosition', () => {
  const insets = { top: 40, right: 2, bottom: 20, left: 4 };

  it('places top stacks under the top inset and aligns by corner', () => {
    expect(toastStackPosition('top-right', insets, 16)).toMatchObject({
      top: 56,
      left: 20,
      right: 18,
      alignItems: 'flex-end',
    });
    expect(toastStackPosition('top-center', insets, 16).alignItems).toBe('center');
  });

  it('places bottom stacks above the bottom inset', () => {
    const style = toastStackPosition('bottom-left', insets, 16);
    expect(style).toMatchObject({ bottom: 36, alignItems: 'flex-start' });
    expect(style.top).toBeUndefined();
  });
});
