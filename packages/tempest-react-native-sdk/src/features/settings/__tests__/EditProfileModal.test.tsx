import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { type ReactNode, useEffect } from 'react';

import { TempestProvider } from '../../../core/providers/TempestProvider';
import { createMemoryStorage } from '../../../storage/memoryStorage';
import { useUserPreferences, type UserPreferencesContextValue } from '../../../store/preferences';

import { withLocale } from '../../../shared/components/ui/__testUtils__/i18n';

import { EditProfileModal, type EditProfileModalProps } from '../components/EditProfileModal';

jest.mock('react-native-gesture-handler', () => ({
  GestureHandlerRootView: jest.requireActual<typeof import('react-native')>(
    'react-native'
  ).View,
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: unknown }) => children,
}));

jest.mock('../../../shared/components/BottomSheet', () => ({
  BottomSheet: ({
    visible,
    children,
    footer,
  }: {
    visible: boolean;
    children: ReactNode;
    footer?: ReactNode;
  }) =>
    visible ? (
      <>
        {children}
        {footer}
      </>
    ) : null,
}));

const latest: { preferences: UserPreferencesContextValue | null } = {
  preferences: null,
};

function PreferencesProbe() {
  const value = useUserPreferences();
  useEffect(() => {
    latest.preferences = value;
  }, [value]);
  return null;
}

function ui(visible: boolean) {
  return (
    <TempestProvider
      storage={createMemoryStorage()}
      defaultProfile={{ displayName: 'Ana' }}>
      <PreferencesProbe />
      <EditProfileModal visible={visible} onClose={jest.fn()} />
    </TempestProvider>
  );
}

async function renderModal(visible: boolean) {
  const view = await render(ui(visible));
  await waitFor(() => {
    expect(latest.preferences?.isHydrated).toBe(true);
  });
  return view;
}

describe('EditProfileModal', () => {
  beforeEach(() => {
    latest.preferences = null;
  });

  test('discards unsaved edits when the modal is reopened', async () => {
    const view = await renderModal(true);

    await fireEvent.changeText(view.getByLabelText('Nome'), 'Rascunho');
    expect(view.getByLabelText('Nome').props.value).toBe('Rascunho');

    await view.rerender(ui(false));
    await view.rerender(ui(true));

    await waitFor(() => {
      expect(view.getByLabelText('Nome').props.value).toBe('Ana');
    });
  });

  test('syncs the form when the profile changes while open', async () => {
    const view = await renderModal(true);

    await fireEvent.press(view.getByText('Salvar'));
    await fireEvent.changeText(view.getByLabelText('Nome'), '');
    await fireEvent.press(view.getByText('Salvar'));
    expect(view.getByText('Informe seu nome.')).toBeTruthy();

    await act(async () => {
      await latest.preferences?.updateProfile({
        displayName: 'Beatriz',
        email: 'bia@tempest.dev',
      });
    });

    await waitFor(() => {
      expect(view.getByLabelText('Nome').props.value).toBe('Beatriz');
    });
    expect(view.getByLabelText('E-mail').props.value).toBe('bia@tempest.dev');
    expect(view.queryByText('Informe seu nome.')).toBeNull();
  });

  test('keeps the sheet open and shows an error when saving fails', async () => {
    const onClose = jest.fn();
    const storage = createMemoryStorage();
    storage.setItem = () => Promise.reject(new Error('disk full'));
    const view = await render(
      <TempestProvider storage={storage} defaultProfile={{ displayName: 'Ana' }}>
        <PreferencesProbe />
        <EditProfileModal visible onClose={onClose} />
      </TempestProvider>
    );
    await waitFor(() => {
      expect(latest.preferences?.isHydrated).toBe(true);
    });

    await fireEvent.press(view.getByText('Salvar'));

    await waitFor(() => {
      expect(view.getByText('Não foi possível salvar o perfil.')).toBeTruthy();
    });
    expect(onClose).not.toHaveBeenCalled();
    expect(view.getByText('Salvar')).toBeTruthy();
  });
});

describe('EditProfileModal i18n', () => {
  const modal = (props: Partial<EditProfileModalProps> = {}) => (
    <TempestProvider storage={createMemoryStorage()} defaultProfile={{ displayName: 'Ana' }}>
      <EditProfileModal visible onClose={jest.fn()} {...props} />
    </TempestProvider>
  );

  test('speaks pt-BR with no provider and English under an en provider', async () => {
    const pt = await render(modal());
    expect(pt.getByText('Salvar')).toBeTruthy();
    const en = await render(withLocale('en', modal()));
    expect(en.getByText('Save')).toBeTruthy();
    expect(en.getByLabelText('Name')).toBeTruthy();
  });

  test('lets the catalog, the locale prop and the labels win in that order', async () => {
    const es = await render(withLocale('es', modal(), { es: { 'tempest.editProfile.save': 'Guardar' } }));
    expect(es.getByText('Guardar')).toBeTruthy();
    const prop = await render(withLocale('pt-BR', modal({ locale: 'en' })));
    expect(prop.getByText('Cancel')).toBeTruthy();
    const label = await render(withLocale('en', modal({ labels: { save: 'Pronto' } })));
    expect(label.getByText('Pronto')).toBeTruthy();
  });

  test('words the empty-name error in the active language', async () => {
    const en = await render(withLocale('en', modal()));
    await act(async () => {
      fireEvent.changeText(en.getByLabelText('Name'), ' ');
    });
    await act(async () => {
      fireEvent.press(en.getByText('Save'));
    });
    expect(en.getByText('Enter your name.')).toBeTruthy();
  });
});
