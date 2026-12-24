import { render, screen } from '@testing-library/react-native';

import { ConfirmDialog, type ConfirmDialogProps } from '../ConfirmDialog';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

const dialog = (props: Partial<ConfirmDialogProps> = {}) => (
  <ConfirmDialog open title="Delete?" onConfirm={jest.fn()} onCancel={jest.fn()} {...props} />
);

describe('ConfirmDialog i18n', () => {
  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en-US', dialog()));
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  it('lets the app catalog override tempest.confirmDialog keys', async () => {
    await render(
      withLocale('es', dialog(), {
        es: { 'tempest.confirmDialog.confirm': 'Confirmar ya', 'tempest.confirmDialog.cancel': 'Volver' },
      })
    );
    expect(screen.getByRole('button', { name: 'Confirmar ya' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Volver' })).toBeTruthy();
  });

  it('gives the locale prop and the label props precedence', async () => {
    await render(withLocale('pt-BR', dialog({ locale: 'en' })));
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
    await render(withLocale('en', dialog({ confirmLabel: 'Apagar', cancelLabel: 'Manter' })));
    expect(screen.getByRole('button', { name: 'Apagar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Manter' })).toBeTruthy();
  });
});
