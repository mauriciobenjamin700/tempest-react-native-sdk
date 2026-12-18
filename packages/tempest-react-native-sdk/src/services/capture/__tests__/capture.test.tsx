import { act, renderHook } from '@testing-library/react-native';

import { normalizeBarcode, toExpoBarcodeTypes } from '../barcode';
import { useTorch } from '../../../shared/hooks/useTorch';

describe('barcode helpers', () => {
  it('maps web formats to expo-camera barcode types', () => {
    expect(toExpoBarcodeTypes()).toEqual(['qr', 'ean13', 'code128']);
    expect(toExpoBarcodeTypes(['itf', 'data_matrix', 'unknown', 'itf'])).toEqual(['itf14', 'datamatrix']);
  });

  it('normalizes an expo-camera result from Android and iOS', () => {
    const android = normalizeBarcode({
      type: 'qr',
      data: '000201pix',
      bounds: { origin: { x: 10, y: 20 }, size: { width: 100, height: 90 } },
      cornerPoints: [{ x: 10, y: 20 }],
    });
    expect(android).toEqual({
      rawValue: '000201pix',
      format: 'qr_code',
      boundingBox: { x: 10, y: 20, width: 100, height: 90 },
      cornerPoints: [{ x: 10, y: 20 }],
    });
    const ios = normalizeBarcode({
      type: 'org.gs1.EAN-13',
      data: '7891000100103',
      bounds: { origin: { x: 0, y: 0 }, size: { width: 0, height: 0 } },
    });
    expect(ios.format).toBe('ean_13');
    expect(ios.boundingBox).toBeNull();
    expect(ios.cornerPoints).toEqual([]);
    expect(normalizeBarcode({ type: 'com.intermec.Code93', data: 'A1' }).format).toBe('code_93');
  });

  it('keeps the web detector shape and rejects unknown formats', () => {
    expect(normalizeBarcode({ rawValue: 'x', format: 'qr_code' }).format).toBe('qr_code');
    expect(normalizeBarcode({ rawValue: 'x', format: 'mystery' }).format).toBe('unknown');
    expect(normalizeBarcode({ data: 'x', type: 'qr' }, ['ean_13']).format).toBe('unknown');
    expect(normalizeBarcode({}).rawValue).toBe('');
  });
});

describe('useTorch', () => {
  it('toggles the lamp while the camera is live', async () => {
    const { result } = await renderHook(() => useTorch());
    expect(result.current).toMatchObject({ supported: true, on: false });
    let accepted = false;
    await act(async () => {
      accepted = await result.current.toggle();
    });
    expect(accepted).toBe(true);
    expect(result.current.on).toBe(true);
    await act(async () => {
      await result.current.set(false);
    });
    expect(result.current.on).toBe(false);
  });

  it('refuses and reads off without a live camera', async () => {
    const { result, rerender } = await renderHook(({ active }: { active: boolean }) => useTorch(active), {
      initialProps: { active: true },
    });
    await act(async () => {
      await result.current.set(true);
    });
    await act(async () => rerender({ active: false }));
    expect(result.current).toMatchObject({ supported: false, on: false });
    let accepted = true;
    await act(async () => {
      accepted = await result.current.set(true);
    });
    expect(accepted).toBe(false);
  });
});
