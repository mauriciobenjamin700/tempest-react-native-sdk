import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { AccessibilityInfo } from 'react-native';

import { TempestProvider } from '@/core/providers/TempestProvider';
import { ToastProvider } from '@/shared/components/ui';
import { createMemoryStorage } from '@/storage';

import { OverlayDialogsDemo } from '../components/demos/OverlayDialogsDemo';
import { ToastNotificationsDemo } from '../components/demos/ToastNotificationsDemo';
import { findShowcaseItem } from '../data/registry';

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);

async function renderDemo(slug: 'overlay-dialogs' | 'toast-notifications') {
  await render(
    <TempestProvider storage={createMemoryStorage()} initialThemePreference="light">
      <ToastProvider position="bottom-center">
        {slug === 'overlay-dialogs' ? <OverlayDialogsDemo /> : <ToastNotificationsDemo />}
      </ToastProvider>
    </TempestProvider>
  );
}

describe('overlay showcase demos', () => {
  it('registers both demos under Overlays & Media', () => {
    expect(findShowcaseItem('overlay-dialogs')?.category).toBe('Overlays & Media');
    expect(findShowcaseItem('toast-notifications')?.category).toBe('Overlays & Media');
  });

  it('opens the ConfirmDialog and the imperative modal', async () => {
    await renderDemo('overlay-dialogs');
    await fireEvent.press(screen.getByRole('button', { name: 'ConfirmDialog' }));
    expect(screen.getByText('Essa ação não pode ser desfeita.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByText('Essa ação não pode ser desfeita.')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'modals.open' }));
    expect(screen.getByText('Aberto com useModals().open, sem estado local.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.getByText('modal imperativo fechado')).toBeOnTheScreen();
  });

  it('shows a toast and feeds the inbox from a simulated push', async () => {
    await renderDemo('toast-notifications');
    await fireEvent.press(screen.getByRole('button', { name: 'Sucesso' }));
    expect(screen.getByText('Alterações salvas.')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Simular push' }));
    expect(screen.getByRole('button', { name: 'Não lida, Nova mensagem, Ana: bora?' })).toBeOnTheScreen();
    expect(screen.getByLabelText('2 não lidas')).toBeOnTheScreen();
  });
});
