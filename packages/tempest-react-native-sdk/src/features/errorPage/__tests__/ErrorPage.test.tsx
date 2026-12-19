import { act, fireEvent, screen } from '@testing-library/react-native';

import { ErrorBoundary } from '../../../services/error-boundary/ErrorBoundary';
import { TempestApiError } from '../../../services/http/errors';
import { renderWithTempestProviders } from '../../../services/testing';
import { ErrorPage } from '../index';

const mockSetStringAsync = jest.fn<Promise<boolean>, [string]>(() => Promise.resolve(true));

jest.mock('expo-clipboard', () => ({
  setStringAsync: (value: string) => mockSetStringAsync(value),
}));

function ThrowingChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('boom-detail');
  return null;
}

describe('ErrorPage', () => {
  beforeEach(() => {
    mockSetStringAsync.mockClear();
  });

  it('renders PT-BR defaults with alert role and hides details by default', async () => {
    const err = new Error('sensitive-token-leak');
    await renderWithTempestProviders(<ErrorPage error={err} reset={jest.fn()} />);

    expect(screen.getByTestId('error-page-alert').props.accessibilityRole).toBe('alert');
    expect(screen.getByText('Algo deu errado')).toBeOnTheScreen();
    expect(screen.queryByTestId('error-page-details')).toBeNull();
    expect(screen.queryByText(/sensitive-token-leak/)).toBeNull();
  });

  it('calls reset / onRetry and optional onGoHome', async () => {
    const reset = jest.fn();
    const onGoHome = jest.fn();
    await renderWithTempestProviders(<ErrorPage reset={reset} onGoHome={onGoHome} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Voltar ao início' }));

    expect(reset).toHaveBeenCalledTimes(1);
    expect(onGoHome).toHaveBeenCalledTimes(1);
  });

  it('shows details and copies to clipboard when showDetails is enabled', async () => {
    const err = new Error('copy-me-error');
    await renderWithTempestProviders(<ErrorPage error={err} showDetails />);

    expect(screen.getByTestId('error-page-details')).toBeOnTheScreen();
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Copiar detalhes' }));
    });
    expect(mockSetStringAsync).toHaveBeenCalledWith(expect.stringContaining('copy-me-error'));
  });

  it('derives HTTP status copy from TempestApiError and explicit status prop', async () => {
    const httpErr = new TempestApiError({ status: 503, detail: 'Service Unavailable' });
    await renderWithTempestProviders(<ErrorPage error={httpErr} />);

    expect(screen.getByText('HTTP 503')).toBeOnTheScreen();
    expect(screen.getByText('Serviço indisponível')).toBeOnTheScreen();
  });

  it('plugs directly into ErrorBoundary fallback', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await renderWithTempestProviders(
      <ErrorBoundary fallback={(props) => <ErrorPage {...props} />}>
        <ThrowingChild shouldThrow />
      </ErrorBoundary>,
    );

    expect(screen.getByText('Algo deu errado')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeOnTheScreen();
    consoleError.mockRestore();
  });
});
