import { Linking, Platform, Share } from 'react-native';

import { copyLinkToClipboard, openWhatsAppShare, shareNatively } from '../nativeShare';

const mockSetStringAsync = jest.fn();

jest.mock('expo-clipboard', () => ({
  setStringAsync: (...args: unknown[]) => mockSetStringAsync(...args),
}));

describe('native share helpers', () => {
  beforeEach(() => jest.clearAllMocks());

  test('shareNatively folds the link into the message and maps the result', async () => {
    const spy = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
    await expect(shareNatively({ title: 'T', text: 'Oi', url: 'https://a.b' })).resolves.toBe('shared');
    expect(spy).toHaveBeenCalledWith(
      { title: 'T', message: 'Oi\nhttps://a.b' },
      { dialogTitle: 'T', subject: 'T' }
    );
    spy.mockResolvedValue({ action: Share.dismissedAction, activityType: undefined });
    await expect(shareNatively({ url: 'https://a.b' })).resolves.toBe('cancelled');
    spy.mockRejectedValue(new Error('boom'));
    await expect(shareNatively({ url: 'https://a.b' })).resolves.toBe('failed');
  });

  test('shareNatively reports unsupported on web without navigator.share', async () => {
    const original = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    await expect(shareNatively({ url: 'https://a.b' })).resolves.toBe('unsupported');
    Object.defineProperty(Platform, 'OS', { value: original, configurable: true });
  });

  test('openWhatsAppShare opens wa.me with the text', async () => {
    const spy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await expect(openWhatsAppShare('Oi', 'https://a.b')).resolves.toBe(true);
    expect(spy).toHaveBeenCalledWith('https://wa.me/?text=Oi%0Ahttps%3A%2F%2Fa.b');
    spy.mockRejectedValue(new Error('no app'));
    await expect(openWhatsAppShare('Oi', 'https://a.b')).resolves.toBe(false);
  });

  test('copyLinkToClipboard never rejects', async () => {
    mockSetStringAsync.mockResolvedValue(true);
    await expect(copyLinkToClipboard('https://a.b')).resolves.toBe(true);
    mockSetStringAsync.mockRejectedValue(new Error('denied'));
    await expect(copyLinkToClipboard('https://a.b')).resolves.toBe(false);
  });
});
