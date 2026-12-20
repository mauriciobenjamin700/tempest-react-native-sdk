import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithTempestProviders } from '../../../services/testing';
import { NotFoundPage } from '../index';

const mockReplace = jest.fn();
const mockBack = jest.fn();
const mockCanGoBack = jest.fn(() => false);
const mockUsePathname = jest.fn(() => '/missing/route');

jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: (...args: unknown[]) => mockReplace(...args),
    back: () => mockBack(),
    canGoBack: () => mockCanGoBack(),
  }),
  useCanGoBack: () => mockCanGoBack(),
  usePathname: () => mockUsePathname(),
}));

describe('NotFoundPage', () => {
  beforeEach(() => {
    mockReplace.mockReset();
    mockBack.mockReset();
    mockCanGoBack.mockReturnValue(false);
    mockUsePathname.mockReturnValue('/missing/route');
  });

  it('renders PT-BR defaults and hides Back when router cannot go back', async () => {
    await renderWithTempestProviders(<NotFoundPage />);

    expect(screen.getByText('Página não encontrada')).toBeOnTheScreen();
    expect(screen.getByText('O endereço solicitado não existe ou foi movido.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Voltar ao início' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Voltar' })).toBeNull();
  });

  it('navigates home with router.replace(homeHref)', async () => {
    await renderWithTempestProviders(<NotFoundPage homeHref="/home" />);

    await fireEvent.press(screen.getByRole('button', { name: 'Voltar ao início' }));
    expect(mockReplace).toHaveBeenCalledWith('/home');
  });

  it('shows Back when router.canGoBack() is true and calls router.back()', async () => {
    mockCanGoBack.mockReturnValue(true);
    await renderWithTempestProviders(<NotFoundPage />);

    await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('shows the requested pathname when showPath is enabled', async () => {
    await renderWithTempestProviders(<NotFoundPage showPath />);

    expect(screen.getByText('/missing/route')).toBeOnTheScreen();
  });

  it('supports custom labels, path override and handlers', async () => {
    const onGoHome = jest.fn();
    const onGoBack = jest.fn();
    await renderWithTempestProviders(
      <NotFoundPage
        title="Lost"
        description="Page gone"
        homeLabel="Home"
        backLabel="Previous"
        showPath
        path="/custom"
        onGoHome={onGoHome}
        onGoBack={onGoBack}
      />,
    );

    expect(screen.getByText('Lost')).toBeOnTheScreen();
    expect(screen.getByText('Page gone')).toBeOnTheScreen();
    expect(screen.getByText('/custom')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Home' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Previous' }));
    expect(onGoHome).toHaveBeenCalledTimes(1);
    expect(onGoBack).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalled();
    expect(mockBack).not.toHaveBeenCalled();
  });
});
