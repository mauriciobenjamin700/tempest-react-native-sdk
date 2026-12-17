import { render } from '@testing-library/react-native';

import { encodeQR, matrixToPath } from '../encode';
import { QRCode, QRCapacityError } from '../index';

describe('QRCode', () => {
  test('names the payload for screen readers by default', async () => {
    const { getByRole } = await render(<QRCode value="https://tempest.dev" />);
    expect(getByRole('image').props.accessibilityLabel).toBe('QR code: https://tempest.dev');
  });

  test('an explicit label wins', async () => {
    const { getByLabelText } = await render(<QRCode value="000201" label="QR do Pix" />);
    expect(getByLabelText('QR do Pix')).toBeTruthy();
  });

  test('draws the encoded matrix with the quiet zone in the viewBox', async () => {
    const { toJSON } = await render(<QRCode value="oi" size={100} margin={2} color="#111111" />);
    const matrix = encodeQR('oi', { level: 'M' });
    const json = JSON.stringify(toJSON());
    expect(json).toContain(`"vbWidth":${matrix.size + 4}`);
    expect(json).toContain(JSON.stringify(matrixToPath(matrix, 2)).slice(1, 40));
  });

  test('a stronger level needs a bigger symbol for the same text', () => {
    const text = 'https://tempest.dev/convite/abc123';
    expect(encodeQR(text, { level: 'H' }).size).toBeGreaterThan(encodeQR(text, { level: 'L' }).size);
  });

  test('throws QRCapacityError instead of truncating', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(render(<QRCode value={'x'.repeat(4000)} level="H" />)).rejects.toBeInstanceOf(QRCapacityError);
    jest.restoreAllMocks();
  });
});
