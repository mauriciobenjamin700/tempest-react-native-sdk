import { compressToTarget } from '../compress';
import { resizeImage } from '../transform';

jest.mock('expo-image-manipulator', () => {
  type MockState = { width: number; height: number };
  return {
    SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
    ImageManipulator: {
      manipulate: (source: unknown) => {
        const match = typeof source === 'string' ? /(\d+)x(\d+)/.exec(source) : null;
        let state: MockState = match
          ? { width: Number(match[1]), height: Number(match[2]) }
          : { ...(source as MockState) };
        const context = {
          resize: ({ width, height }: MockState) => {
            state = { width, height };
            return context;
          },
          crop: () => context,
          extent: () => context,
          release: jest.fn(),
          renderAsync: async () => ({
            ...state,
            release: jest.fn(),
            saveAsync: async ({ format }: { format: string }) => ({
              uri: `file:///out.${format}`,
              width: state.width,
              height: state.height,
              base64: 'A'.repeat(4000),
            }),
          }),
        };
        return context;
      },
    },
  };
});

describe('imaging platform limits', () => {
  it('warns once in development that pad cannot letterbox off web', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const first = await resizeImage('file:///400x200.jpg', { width: 100, height: 100, fit: 'pad' });
    await resizeImage('file:///400x200.jpg', { width: 100, height: 100, fit: 'pad' });
    expect(first).toMatchObject({ width: 100, height: 50 });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toMatch(/pad/);
    warn.mockRestore();
  });

  it('encodes a PNG once, because quality cannot shrink it', async () => {
    const result = await compressToTarget('file:///1000x1000.png', {
      maxBytes: 10,
      type: 'image/png',
    });
    expect(result).toMatchObject({ attempts: 1, withinBudget: false, type: 'image/png' });
  });
});
