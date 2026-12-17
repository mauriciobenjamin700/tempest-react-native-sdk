import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Linking, Platform, Share } from 'react-native';

import { ShareActions } from '../ShareActions';
import { ShareButton } from '../ShareButton';

const mockSetStringAsync = jest.fn();

jest.mock('expo-clipboard', () => ({
  setStringAsync: (...args: unknown[]) => mockSetStringAsync(...args),
}));

const URL = 'https://app.example/s/42';
const WA = `https://wa.me/?text=${encodeURIComponent(`Sexta\n${URL}`)}`;

function setPlatform(os: string): void {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

describe('share components', () => {
  const originalOS = Platform.OS;
  let shareSpy: jest.SpyInstance;
  let openSpy: jest.SpyInstance;

  beforeEach(() => {
    mockSetStringAsync.mockReset();
    shareSpy = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
    openSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
    setPlatform(originalOS);
  });

  test('ShareButton opens the share sheet and reports the outcome', async () => {
    const onShare = jest.fn();
    await render(<ShareButton url={URL} title="Carona" text="Sexta" onShare={onShare} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Compartilhar' }));
    await waitFor(() => expect(onShare).toHaveBeenCalledWith('shared'));
    expect(shareSpy).toHaveBeenCalledWith(
      { title: 'Carona', message: `Sexta\n${URL}` },
      { dialogTitle: 'Carona', subject: 'Carona' }
    );
  });

  test('ShareButton falls back to wa.me where there is no share sheet', async () => {
    setPlatform('web');
    const onShare = jest.fn();
    await render(<ShareButton url={URL} text="Sexta" iconOnly labels={{ whatsapp: 'No Zap' }} onShare={onShare} />);
    await fireEvent.press(screen.getByRole('button', { name: 'No Zap' }));
    expect(openSpy).toHaveBeenCalledWith(WA);
    expect(onShare).not.toHaveBeenCalled();
    expect(shareSpy).not.toHaveBeenCalled();
  });

  test('ShareActions renders the group, WhatsApp and the share sheet', async () => {
    const onShare = jest.fn();
    await render(<ShareActions url={URL} text="Sexta" onShare={onShare} aria-label="Divulgar" />);
    expect(screen.getByLabelText('Divulgar')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Compartilhar no WhatsApp' }));
    expect(openSpy).toHaveBeenCalledWith(WA);
    await fireEvent.press(screen.getByRole('button', { name: 'Compartilhar' }));
    await waitFor(() => expect(onShare).toHaveBeenCalledWith('shared'));
  });

  test('ShareActions copies, announces and resets the copy label', async () => {
    jest.useFakeTimers();
    mockSetStringAsync.mockResolvedValue(true);
    const onCopy = jest.fn();
    await render(<ShareActions url={URL} actions={['copy']} onCopy={onCopy} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Copiar link' }));
    expect(mockSetStringAsync).toHaveBeenCalledWith(URL);
    expect(onCopy).toHaveBeenCalledWith(true);
    expect(screen.getByRole('button', { name: 'Link copiado' })).toBeTruthy();
    expect(screen.getAllByText('Link copiado')).toHaveLength(2);
    await act(async () => {
      jest.advanceTimersByTime(2000);
    });
    expect(screen.getByRole('button', { name: 'Copiar link' })).toBeTruthy();
  });

  test('ShareActions shows the link for a manual copy when the clipboard refuses', async () => {
    setPlatform('web');
    mockSetStringAsync.mockResolvedValue(false);
    const onCopy = jest.fn();
    await render(<ShareActions url={URL} onCopy={onCopy} />);
    expect(screen.queryByRole('button', { name: 'Compartilhar' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Copiar link' }));
    expect(onCopy).toHaveBeenCalledWith(false);
    expect(screen.getByLabelText('Link para compartilhar').props.value).toBe(URL);
    expect(screen.getByText('Toque e segure o link para copiar.')).toBeTruthy();
  });
});
