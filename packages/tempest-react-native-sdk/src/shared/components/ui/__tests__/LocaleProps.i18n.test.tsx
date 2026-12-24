import { render, screen } from '@testing-library/react-native';

import { CopyButton } from '../CopyButton';
import { Money } from '../Money';
import { Pagination } from '../Pagination';
import { RelativeTime } from '../RelativeTime';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

const NOW = new Date('2026-05-10T12:00:00Z').getTime();
const FIVE_MIN_AGO = NOW - 5 * 60 * 1000;

describe('CopyButton locale', () => {
  it('defaults to pt-BR with no provider', async () => {
    await render(<CopyButton value="x" />);
    expect(screen.getByRole('button', { name: 'Copiar' })).toBeTruthy();
  });

  it('follows the provider and lets its catalog override tempest.copyButton', async () => {
    await render(withLocale('en', <CopyButton value="x" />));
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy();
    await render(withLocale('es', <CopyButton value="x" />, { es: { 'tempest.copyButton.copy': 'Copiar ya' } }));
    expect(screen.getByRole('button', { name: 'Copiar ya' })).toBeTruthy();
  });

  it('keeps the explicit locale prop over the provider', async () => {
    await render(withLocale('pt-BR', <CopyButton value="x" locale="en" />));
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy();
  });
});

describe('RelativeTime locale', () => {
  it('keeps the legacy pt and en values', async () => {
    await render(<RelativeTime date={FIVE_MIN_AGO} now={NOW} locale="pt" />);
    expect(screen.getByText('5 min atrás')).toBeTruthy();
    await render(<RelativeTime date={FIVE_MIN_AGO} now={NOW} locale="en" />);
    expect(screen.getByText('5m ago')).toBeTruthy();
  });

  it('accepts any BCP 47 tag and follows the provider', async () => {
    await render(<RelativeTime date={FIVE_MIN_AGO} now={NOW} locale="en-GB" />);
    expect(screen.getByText('5m ago')).toBeTruthy();
    await render(withLocale('en-US', <RelativeTime date={FIVE_MIN_AGO} now={NOW} />));
    expect(screen.getByText('5m ago')).toBeTruthy();
  });
});

describe('Money locale', () => {
  it('formats with the provider locale when no prop is given', async () => {
    await render(withLocale('en-US', <Money cents={1990} currency="USD" />));
    expect(screen.getByText('$19.90')).toBeTruthy();
  });
});

describe('Pagination locale', () => {
  it('follows the provider when no prop is given', async () => {
    await render(withLocale('en', <Pagination page={2} totalPages={5} onPageChange={jest.fn()} />));
    expect(screen.getByText('Page 2 of 5')).toBeTruthy();
  });
});
