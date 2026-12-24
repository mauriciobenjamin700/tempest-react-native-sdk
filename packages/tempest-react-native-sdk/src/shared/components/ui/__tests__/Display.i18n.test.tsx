import { render, screen } from '@testing-library/react-native';
import { useNetworkState } from 'expo-network';
import type { ReactElement } from 'react';
import { Platform } from 'react-native';

import { OfflineIndicator } from '../OfflineIndicator';
import { Progress } from '../Progress';
import { Spinner } from '../Spinner';
import { Tag } from '../Tag';
import { TruncateText } from '../TruncateText';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));
jest.mock('expo-network', () => ({ useNetworkState: jest.fn() }));

type Props = { locale?: string; label?: string };
type Case = {
  name: string;
  ui: (props: Props) => ReactElement;
  key: string;
  ptBR: string;
  en: string;
  find: (name: string) => unknown;
};

const byLabel = (name: string) => screen.getByLabelText(name);
const byButton = (name: string) => screen.getByRole('button', { name });
const byText = (name: string) => screen.getByText(name);
const originalOS = Platform.OS;

beforeEach(() => {
  (useNetworkState as jest.Mock).mockReturnValue({ isConnected: false, isInternetReachable: false });
  Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
});

afterEach(() => {
  Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
});

const cases: Case[] = [
  {
    name: 'Spinner',
    ui: ({ label, locale }) => <Spinner label={label} locale={locale} />,
    key: 'tempest.spinner.label',
    ptBR: 'Carregando',
    en: 'Loading',
    find: byLabel,
  },
  {
    name: 'Progress',
    ui: ({ label, locale }) => <Progress value={10} aria-label={label} locale={locale} />,
    key: 'tempest.progress.label',
    ptBR: 'Progresso',
    en: 'Progress',
    find: byLabel,
  },
  {
    name: 'OfflineIndicator',
    ui: ({ label, locale }) => <OfflineIndicator offlineLabel={label} locale={locale} />,
    key: 'tempest.offline.offline',
    ptBR: 'Você está offline. As alterações serão sincronizadas ao reconectar.',
    en: "You're offline. Changes will sync when you reconnect.",
    find: byText,
  },
  {
    name: 'Tag',
    ui: ({ label, locale }) => (
      <Tag onRemove={jest.fn()} removeLabel={label} locale={locale}>
        Filtro
      </Tag>
    ),
    key: 'tempest.tag.remove',
    ptBR: 'Remover',
    en: 'Remove',
    find: byButton,
  },
  {
    name: 'TruncateText',
    ui: ({ label, locale }) => (
      <TruncateText expandable expandLabel={label} locale={locale}>
        Um texto longo
      </TruncateText>
    ),
    key: 'tempest.truncateText.expand',
    ptBR: 'Ver mais',
    en: 'Show more',
    find: byText,
  },
];

describe.each(cases)('$name i18n', ({ ui, key, ptBR, en, find }) => {
  it('speaks pt-BR with no provider', async () => {
    await render(ui({}));
    expect(find(ptBR)).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', ui({})));
    expect(find(en)).toBeTruthy();
  });

  it(`lets the app catalog override ${key}`, async () => {
    await render(withLocale('es', ui({}), { es: { [key]: 'Texto es' } }));
    expect(find('Texto es')).toBeTruthy();
  });

  it('gives the locale prop and the label prop precedence', async () => {
    await render(withLocale('pt-BR', ui({ locale: 'en' })));
    expect(find(en)).toBeTruthy();
    await render(withLocale('en', ui({ label: 'Rótulo' })));
    expect(find('Rótulo')).toBeTruthy();
  });
});

describe('secondary labels', () => {
  it('flashes the online label and collapses TruncateText in English', async () => {
    (useNetworkState as jest.Mock).mockReturnValue({ isConnected: true, isInternetReachable: true });
    await render(withLocale('en', <TruncateText expandable defaultExpanded>Texto</TruncateText>));
    expect(screen.getByText('Show less')).toBeTruthy();
    const view = await render(withLocale('en', <OfflineIndicator />));
    (useNetworkState as jest.Mock).mockReturnValue({ isConnected: false, isInternetReachable: false });
    await view.rerender(withLocale('en', <OfflineIndicator />));
    (useNetworkState as jest.Mock).mockReturnValue({ isConnected: true, isInternetReachable: true });
    await view.rerender(withLocale('en', <OfflineIndicator />));
    expect(screen.getByText('Connection restored.')).toBeTruthy();
  });
});
