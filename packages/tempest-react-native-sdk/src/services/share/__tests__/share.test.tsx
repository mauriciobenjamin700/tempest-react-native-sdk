import { act, renderHook } from '@testing-library/react-native';
import { Platform, Share } from 'react-native';

import { share, shareText, writeToClipboard } from '../share';
import { useShare } from '../../../shared/hooks/useShare';

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => undefined),
}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));

const Sharing = jest.requireMock('expo-sharing') as { shareAsync: jest.Mock; isAvailableAsync: jest.Mock };
const Clipboard = jest.requireMock('expo-clipboard') as { setStringAsync: jest.Mock };

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

describe('share', () => {
  it('keeps the url apart on iOS and reports a dismissed sheet as cancelled', async () => {
    const spy = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.dismissedAction, activityType: undefined });
    const result = await share({ title: 'T', text: 'Hi', url: 'https://x.dev' });
    expect(Platform.OS).toBe('ios');
    expect(spy).toHaveBeenCalledWith(
      { title: 'T', message: 'Hi', url: 'https://x.dev' },
      { dialogTitle: 'T', subject: 'T' }
    );
    expect(result).toEqual({ shared: false, unsupported: false, cancelled: true });
  });

  it('shares one local file through expo-sharing and refuses several', async () => {
    const result = await share({ title: 'Report', files: [{ uri: 'file:///a.pdf', mimeType: 'application/pdf' }] });
    expect(result.shared).toBe(true);
    expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///a.pdf', {
      mimeType: 'application/pdf',
      dialogTitle: 'Report',
    });
    const many = await share({ files: [{ uri: 'file:///a' }, { uri: 'file:///b' }] });
    expect(many.unsupported).toBe(true);
  });

  it('returns the error instead of rejecting', async () => {
    const boom = new Error('boom');
    jest.spyOn(Share, 'share').mockRejectedValue(boom);
    expect(await share({ text: 'x' })).toEqual({ shared: false, unsupported: false, cancelled: false, error: boom });
  });

  it('folds a link into the text once', () => {
    expect(shareText('Veja', 'https://a')).toBe('Veja\nhttps://a');
    expect(shareText('Veja https://a', 'https://a')).toBe('Veja https://a');
    expect(shareText(undefined, 'https://a')).toBe('https://a');
  });

  it('copies through expo-clipboard', async () => {
    expect(await writeToClipboard('abc')).toBe(true);
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith('abc');
    Clipboard.setStringAsync.mockRejectedValueOnce(new Error('no'));
    expect(await writeToClipboard('abc')).toBe(false);
  });
});

describe('useShare', () => {
  it('maps outcomes and reports failures to onError', async () => {
    const onError = jest.fn();
    const { result } = await renderHook(() => useShare({ onError }));
    expect(result.current.canShare).toBe(true);
    expect(result.current.canShareFiles).toBe(false);

    jest.spyOn(Share, 'share').mockResolvedValueOnce({ action: Share.sharedAction, activityType: undefined });
    let outcome = '';
    await act(async () => {
      outcome = await result.current.share({ text: 'oi', url: 'https://a', imageUrl: 'https://a/og.png' });
    });
    expect(outcome).toBe('shared');

    jest.spyOn(Share, 'share').mockRejectedValueOnce(new Error('nope'));
    await act(async () => {
      outcome = await result.current.share({ text: 'oi' });
    });
    expect(outcome).toBe('failed');
    expect(onError).toHaveBeenCalledWith(expect.any(Error));
    expect(await result.current.copyLink('https://a')).toBe(true);
  });
});
