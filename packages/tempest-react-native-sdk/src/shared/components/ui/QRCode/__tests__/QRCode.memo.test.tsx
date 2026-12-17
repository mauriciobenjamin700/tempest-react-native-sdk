import { render } from '@testing-library/react-native';

import { encodeQR } from '../encode';
import { QRCode } from '../index';

jest.mock('../encode', () => {
  const actual = jest.requireActual('../encode');
  return { ...actual, encodeQR: jest.fn(actual.encodeQR) };
});

const encode = encodeQR as jest.MockedFunction<typeof encodeQR>;

describe('QRCode memoization', () => {
  test('re-encodes only when value or level change', async () => {
    const { rerender } = await render(<QRCode value="oi" color="#111111" />);
    await rerender(<QRCode value="oi" color="#222222" size={200} />);
    expect(encode).toHaveBeenCalledTimes(1);
    await rerender(<QRCode value="oi" level="H" color="#222222" size={200} />);
    expect(encode).toHaveBeenCalledTimes(2);
  });
});
