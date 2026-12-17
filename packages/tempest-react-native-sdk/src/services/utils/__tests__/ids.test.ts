import { randomUUID } from 'expo-crypto';

import { randomId } from '../ids';

jest.mock('expo-crypto', () => ({ randomUUID: jest.fn() }));

const mockedUUID = randomUUID as jest.Mock;

describe('randomId', () => {
  beforeEach(() => mockedUUID.mockReset());

  it('uses expo-crypto randomUUID and applies the prefix', () => {
    mockedUUID.mockReturnValue('11111111-1111-1111-1111-111111111111');
    expect(randomId()).toBe('11111111-1111-1111-1111-111111111111');
    expect(randomId('user')).toBe('user-11111111-1111-1111-1111-111111111111');
  });

  it('falls back to a time + random id when the native module throws', () => {
    mockedUUID.mockImplementation(() => {
      throw new Error('native module missing');
    });
    const first = randomId('x');
    expect(first).toMatch(/^x-[a-z0-9]+-[a-z0-9]+$/);
    expect(randomId('x')).not.toBe(first);
  });
});
