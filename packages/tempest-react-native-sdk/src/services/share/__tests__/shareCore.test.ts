import { Platform } from 'react-native';

import * as media from '../../media';
import * as share from '../share';
import { isShareSupported, shareText } from '../shareCore';

function withPlatform(os: string, run: () => void): void {
  const original = Platform.OS;
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
  try {
    run();
  } finally {
    Object.defineProperty(Platform, 'OS', { value: original, configurable: true });
  }
}

describe('share helpers shared by /share and /media (#99)', () => {
  test('both subpaths export the same shareText and support check', () => {
    expect(share.shareText).toBe(shareText);
    expect(media.shareText).toBe(shareText);
    expect(share.isShareSupported).toBe(isShareSupported);
    expect(media.isNativeShareAvailable).toBe(isShareSupported);
  });

  test('shareText keeps the rules both copies had', () => {
    expect(shareText('Oi', 'https://a.b')).toBe('Oi\nhttps://a.b');
    expect(shareText('Veja https://a.b', 'https://a.b')).toBe('Veja https://a.b');
    expect(shareText(undefined, 'https://a.b')).toBe('https://a.b');
    expect(shareText('Oi', undefined)).toBe('Oi');
    expect(shareText(undefined, undefined)).toBe('');
    expect(shareText('', '')).toBe('');
  });

  test('the sheet exists on Android and iOS, and on web only with navigator.share', () => {
    withPlatform('android', () => expect(isShareSupported()).toBe(true));
    withPlatform('ios', () => expect(isShareSupported()).toBe(true));
    const nav = globalThis.navigator as { share?: unknown } | undefined;
    const original = nav?.share;
    withPlatform('web', () => {
      if (nav) nav.share = undefined;
      expect(isShareSupported()).toBe(false);
      if (nav) {
        nav.share = jest.fn();
        expect(isShareSupported()).toBe(true);
      }
    });
    if (nav) nav.share = original;
  });
});
