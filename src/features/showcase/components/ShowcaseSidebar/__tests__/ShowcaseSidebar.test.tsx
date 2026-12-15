import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { TempestProvider } from '@/core/providers/TempestProvider';
import { createMemoryStorage } from '@/storage';

import { ShowcaseSidebar } from '../index';

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }: { children: ReactNode }) => children,
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

function renderSidebar(searchQuery: string, onSelect = jest.fn()) {
  return render(
    <TempestProvider storage={createMemoryStorage()} initialThemePreference="light">
      <ShowcaseSidebar
        activeSlug="foundations"
        searchQuery={searchQuery}
        onSearchChange={jest.fn()}
        onSelect={onSelect}
      />
    </TempestProvider>
  );
}

describe('ShowcaseSidebar', () => {
  it('shows the empty state with the quoted search query when nothing matches', async () => {
    await renderSidebar('nao-existe-xyz');

    expect(
      screen.getByText('Nenhum componente encontrado para "nao-existe-xyz".')
    ).toBeTruthy();
  });

  it('lists matching items and reports the selected slug', async () => {
    const onSelect = jest.fn();
    await renderSidebar('', onSelect);

    await fireEvent.press(screen.getByText('Button & Badge'));
    expect(onSelect).toHaveBeenCalledWith('button-badge');
  });
});
