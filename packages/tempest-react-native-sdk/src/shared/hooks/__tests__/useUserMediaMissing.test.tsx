import { renderHook, waitFor } from '@testing-library/react-native';

import { useUserMedia } from '../useUserMedia';

jest.mock('react-native-webrtc', () => {
  throw new Error("Cannot find module 'react-native-webrtc'");
});

describe('useUserMedia without react-native-webrtc', () => {
  it('reports unsupported instead of throwing', async () => {
    const { result } = await renderHook(() => useUserMedia({ constraints: { audio: true } }));
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error?.kind).toBe('unsupported');
    expect(result.current.stream).toBeNull();
  });
});
