import { act, renderHook } from '@testing-library/react-native';

import { base64ByteLength, bestSupportedType } from '../engine';
import { compressToTarget, createThumbnails } from '../compress';
import { cropImage, flipImage, layoutResize, resizeImage, rotateImage } from '../transform';
import { ImageDecodeError, UnsupportedImageTypeError } from '../exceptions';
import { useImagePreview, useImageProcessing } from '../../../shared/hooks/useImageProcessing';

type FakeState = { width: number; height: number; ops: string[] };

jest.mock('expo-image-manipulator', () => {
  function dimsOf(source: unknown): FakeState {
    if (typeof source === 'string') {
      const match = /(\d+)x(\d+)/.exec(source);
      if (!match) throw new Error('cannot decode');
      return { width: Number(match[1]), height: Number(match[2]), ops: [] };
    }
    const ref = source as FakeState;
    return { width: ref.width, height: ref.height, ops: [...ref.ops] };
  }
  return {
    SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
    ImageManipulator: {
      manipulate: (source: unknown) => {
        let state: FakeState | null = null;
        let failure: unknown = null;
        try {
          state = dimsOf(source);
        } catch (error) {
          failure = error;
        }
        const context = {
          resize: ({ width, height }: { width: number; height: number }) => {
            state!.ops.push(`resize:${width}x${height}`);
            state = { ...state!, width, height };
            return context;
          },
          crop: (rect: { originX: number; originY: number; width: number; height: number }) => {
            state!.ops.push(`crop:${rect.originX},${rect.originY},${rect.width}x${rect.height}`);
            state = { ...state!, width: rect.width, height: rect.height };
            return context;
          },
          rotate: (degrees: number) => {
            state!.ops.push(`rotate:${degrees}`);
            if (degrees % 180 !== 0) state = { ...state!, width: state!.height, height: state!.width };
            return context;
          },
          flip: (axis: string) => {
            state!.ops.push(`flip:${axis}`);
            return context;
          },
          extent: () => context,
          release: jest.fn(),
          renderAsync: async () => {
            if (failure) throw failure;
            const snapshot = { ...state! };
            return {
              ...snapshot,
              release: jest.fn(),
              saveAsync: async ({ format, compress }: { format: string; compress: number }) => ({
                uri: `file:///out-${snapshot.ops.join('|')}.${format}`,
                width: snapshot.width,
                height: snapshot.height,
                base64: 'A'.repeat(Math.max(4, Math.round((snapshot.width * snapshot.height * compress) / 100) * 4)),
              }),
            };
          },
        };
        return context;
      },
    },
  };
});

describe('layoutResize', () => {
  it('matches the web layout for contain, cover and enlargement', () => {
    expect(layoutResize({ width: 4000, height: 3000 }, { width: 800 }, 'contain', true).surface).toEqual({
      width: 800,
      height: 600,
    });
    expect(layoutResize({ width: 4000, height: 2000 }, { width: 100, height: 100 }, 'cover', true)).toEqual({
      surface: { width: 100, height: 100 },
      draw: { x: -50, y: 0, width: 200, height: 100 },
    });
    expect(layoutResize({ width: 100, height: 100 }, { width: 400 }, 'contain', true).surface.width).toBe(100);
  });
});

describe('transforms', () => {
  it('resizes with contain and reports bytes from base64', async () => {
    const result = await resizeImage('file:///4000x3000.jpg', { width: 800, quality: 0.5 });
    expect(result).toMatchObject({ width: 800, height: 600, type: 'image/jpeg' });
    expect(result.uri).toContain('resize:800x600');
    expect(result.bytes).toBe(base64ByteLength(result.base64));
  });

  it('covers by resizing then cropping to the box', async () => {
    const result = await resizeImage('file:///400x200.jpg', { width: 100, height: 100, fit: 'cover', type: 'image/webp' });
    expect(result.uri).toBe('file:///out-resize:200x100|crop:50,0,100x100.webp');
    expect(result).toMatchObject({ width: 100, height: 100, type: 'image/webp' });
  });

  it('crops clamped to the image, rotates by quarter turns and flips both axes', async () => {
    expect((await cropImage('file:///100x100.png', { x: 90, y: -5, width: 50, height: 50 })).uri).toContain(
      'crop:90,0,10x50'
    );
    const rotated = await rotateImage('file:///400x200.png', -90);
    expect(rotated.uri).toContain('rotate:270');
    expect(rotated).toMatchObject({ width: 200, height: 400 });
    await expect(rotateImage('file:///1x1.png', 45)).rejects.toBeInstanceOf(RangeError);
    expect((await flipImage('file:///10x10.png', { horizontal: true, vertical: true })).uri).toContain(
      'flip:horizontal|flip:vertical'
    );
  });

  it('refuses AVIF and reports decode failures', async () => {
    await expect(resizeImage('file:///10x10.png', { type: 'image/avif' })).rejects.toBeInstanceOf(
      UnsupportedImageTypeError
    );
    await expect(resizeImage('file:///broken.png')).rejects.toBeInstanceOf(ImageDecodeError);
    expect(await bestSupportedType(['image/avif', 'image/webp'])).toBe('image/webp');
  });
});

describe('compressToTarget and thumbnails', () => {
  it('binary-searches the quality into the budget', async () => {
    const result = await compressToTarget('file:///1000x1000.jpg', { maxBytes: 20_000 });
    expect(result.withinBudget).toBe(true);
    expect(result.bytes).toBeLessThanOrEqual(20_000);
    expect(result.quality).toBeLessThan(0.92);
    expect(result.attempts).toBe(7);
  });

  it('reports a result that cannot fit instead of throwing', async () => {
    const result = await compressToTarget('file:///1000x1000.jpg', { maxBytes: 10, steps: 2 });
    expect(result).toMatchObject({ withinBudget: false, quality: 0.4, attempts: 4 });
  });

  it('creates named thumbnails by longest edge', async () => {
    const thumbs = await createThumbnails('file:///800x400.jpg', [
      { name: 'sm', size: 100 },
      { name: 'xl', size: 2000, encode: { type: 'image/png' } },
    ]);
    expect(thumbs.map((thumb) => [thumb.name, thumb.width, thumb.height, thumb.type])).toEqual([
      ['sm', 100, 50, 'image/jpeg'],
      ['xl', 800, 400, 'image/png'],
    ]);
  });
});

describe('useImageProcessing', () => {
  it('tracks status and the latest result, and rethrows failures', async () => {
    const { result } = await renderHook(() => useImageProcessing());
    await act(async () => {
      await result.current.resize('file:///200x100.jpg', { width: 50 });
    });
    expect(result.current.status).toBe('done');
    expect(result.current.result).toMatchObject({ width: 50, height: 25 });

    await act(async () => {
      await expect(result.current.compress('file:///broken.jpg', { maxBytes: 1 })).rejects.toBeInstanceOf(
        ImageDecodeError
      );
    });
    expect(result.current.status).toBe('error');
    expect(result.current.error).toBeInstanceOf(ImageDecodeError);
  });

  it('previews a URI as is', async () => {
    const { result } = await renderHook(() => useImagePreview('file:///a.jpg'));
    expect(result.current.url).toBe('file:///a.jpg');
  });
});
