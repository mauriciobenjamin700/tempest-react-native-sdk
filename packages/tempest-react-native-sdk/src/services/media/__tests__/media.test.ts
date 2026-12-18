import { acceptToMimeTypes, matchesAccept } from '../fileAccept';
import { clampOffset, computeCropRect, coverScale, cropOutputSize } from '../cropGeometry';
import { formatDuration } from '../formatDuration';
import { fromExpoBarcodeType, toExpoBarcodeTypes } from '../barcodeFormat';
import { shareText, whatsAppShareUrl } from '../shareText';

describe('formatDuration', () => {
  test('formats minutes, hours and unknown lengths', () => {
    expect(formatDuration(7_000)).toBe('0:07');
    expect(formatDuration(161_000)).toBe('2:41');
    expect(formatDuration(3_792_000)).toBe('1:03:12');
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe('--:--');
    expect(formatDuration(-1)).toBe('--:--');
  });
});

describe('shareText / whatsAppShareUrl', () => {
  test('appends the link once', () => {
    expect(shareText('Oi', 'https://a.b')).toBe('Oi\nhttps://a.b');
    expect(shareText('Veja https://a.b', 'https://a.b')).toBe('Veja https://a.b');
    expect(shareText(undefined, 'https://a.b')).toBe('https://a.b');
    expect(shareText('Oi', undefined)).toBe('Oi');
  });

  test('encodes the wa.me text', () => {
    expect(whatsAppShareUrl('a b')).toBe('https://wa.me/?text=a%20b');
    expect(whatsAppShareUrl('')).toBe('https://wa.me/');
  });
});

describe('matchesAccept / acceptToMimeTypes', () => {
  test('matches extensions, wildcards and exact types', () => {
    expect(matchesAccept({ name: 'a.PDF' }, '.pdf')).toBe(true);
    expect(matchesAccept({ name: 'a.png', mimeType: 'image/png' }, 'image/*')).toBe(true);
    expect(matchesAccept({ name: 'a.bin', mimeType: '' }, 'image/*,')).toBe(false);
    expect(matchesAccept({ name: 'a.csv', mimeType: 'text/csv' }, 'text/csv')).toBe(true);
    expect(matchesAccept({ name: 'a' }, undefined)).toBe(true);
  });

  test('maps accept to picker MIME types', () => {
    expect(acceptToMimeTypes('image/*, application/pdf')).toEqual(['image/*', 'application/pdf']);
    expect(acceptToMimeTypes('.pdf,image/*')).toEqual(['*/*']);
    expect(acceptToMimeTypes(undefined)).toEqual(['*/*']);
  });
});

describe('crop geometry', () => {
  const image = { width: 4000, height: 2000 };
  const frame = { width: 200, height: 200 };

  test('covers the frame and clamps the offset', () => {
    expect(coverScale(image, frame)).toBe(0.1);
    expect(coverScale({ width: 0, height: 1 }, frame)).toBe(0);
    expect(clampOffset({ x: 500, y: -50 }, { width: 400, height: 200 }, frame)).toEqual({ x: 100, y: 0 });
  });

  test('maps the frame onto natural pixels', () => {
    expect(computeCropRect({ image, frame, zoom: 1, offset: { x: 0, y: 0 } })).toEqual({
      originX: 1000,
      originY: 0,
      width: 2000,
      height: 2000,
    });
    expect(computeCropRect({ image, frame, zoom: 1, offset: { x: 100, y: 0 } }).originX).toBe(0);
  });

  test('caps the long edge of the output', () => {
    const rect = { originX: 0, originY: 0, width: 2000, height: 1000 };
    expect(cropOutputSize(rect, 500)).toEqual({ width: 500, height: 250 });
    expect(cropOutputSize(rect)).toEqual({ width: 2000, height: 1000 });
  });
});

describe('barcode format mapping', () => {
  test('converts between web and expo names', () => {
    expect(toExpoBarcodeTypes(['qr_code', 'ean_13', 'unknown', 'qr_code'])).toEqual(['qr', 'ean13']);
    expect(fromExpoBarcodeType('qr')).toBe('qr_code');
    expect(fromExpoBarcodeType('EAN13')).toBe('ean_13');
    expect(fromExpoBarcodeType('something')).toBe('unknown');
  });
});
