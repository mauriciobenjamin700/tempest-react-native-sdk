import zlib from 'node:zlib';

import { ImageDecodeError } from '../exceptions';
import { measurePhotoLuminance } from '../photoLuminance';

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

function crc32(type: Uint8Array, data: Uint8Array): number {
  let crc = 0xffffffff;
  const update = (buf: Uint8Array) => {
    for (let i = 0; i < buf.length; i++) {
      crc ^= buf[i]!;
      for (let bit = 0; bit < 8; bit++) {
        crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
      }
    }
  };
  update(type);
  update(data);
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(name: string, data: Uint8Array): Uint8Array {
  const type = new Uint8Array([
    name.charCodeAt(0),
    name.charCodeAt(1),
    name.charCodeAt(2),
    name.charCodeAt(3),
  ]);
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length, false);
  out.set(type, 4);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(type, data), false);
  return out;
}

function makeGrayPngBase64(width: number, height: number, value: number): string {
  const stride = width * 4;
  const filtered = new Uint8Array(height * (1 + stride));
  for (let y = 0; y < height; y++) {
    const start = y * (1 + stride);
    filtered[start] = 0;
    for (let x = 0; x < width; x++) {
      const p = start + 1 + x * 4;
      filtered[p] = value;
      filtered[p + 1] = value;
      filtered[p + 2] = value;
      filtered[p + 3] = 255;
    }
  }
  const compressed = new Uint8Array(zlib.deflateSync(filtered));
  const ihdr = new Uint8Array(13);
  const view = new DataView(ihdr.buffer);
  view.setUint32(0, width, false);
  view.setUint32(4, height, false);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const iend = makeChunk('IEND', new Uint8Array(0));
  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', compressed);
  const out = new Uint8Array(PNG_SIGNATURE.length + ihdrChunk.length + idatChunk.length + iend.length);
  let offset = 0;
  for (const part of [PNG_SIGNATURE, ihdrChunk, idatChunk, iend]) {
    out.set(part, offset);
    offset += part.length;
  }
  return Buffer.from(out).toString('base64');
}

const mockSaveAsync = jest.fn();
const mockResize = jest.fn();
const mockMakeGrayPngBase64 = makeGrayPngBase64;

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
          resize: (size: { width: number; height: number }) => {
            mockResize(size);
            state = { ...state!, width: size.width, height: size.height, ops: [...state!.ops, `resize:${size.width}x${size.height}`] };
            return context;
          },
          crop: () => context,
          rotate: () => context,
          flip: () => context,
          extent: () => context,
          release: jest.fn(),
          renderAsync: async () => {
            if (failure) throw failure;
            const snapshot = { ...state! };
            return {
              ...snapshot,
              release: jest.fn(),
              saveAsync: async (options: { format: string; compress: number; base64: boolean }) => {
                mockSaveAsync(options);
                return {
                  uri: `file:///out.${options.format}`,
                  width: snapshot.width,
                  height: snapshot.height,
                  base64: mockMakeGrayPngBase64(snapshot.width, snapshot.height, 128),
                };
              },
            };
          },
        };
        return context;
      },
    },
  };
});

describe('measurePhotoLuminance', () => {
  beforeEach(() => {
    mockResize.mockClear();
    mockSaveAsync.mockClear();
  });

  it('downscales to a 256 max-edge PNG and returns decoded BT.709 luminance', async () => {
    const luminance = await measurePhotoLuminance('file:///1024x512.jpg');

    expect(luminance).toBeCloseTo(128);
    expect(mockResize).toHaveBeenCalledWith({ width: 256, height: 128 });
    expect(mockSaveAsync).toHaveBeenCalledWith(
      expect.objectContaining({ format: 'png', base64: true }),
    );
  });

  it('rejects with ImageDecodeError when the source cannot be loaded', async () => {
    await expect(measurePhotoLuminance('file:///broken.jpg')).rejects.toBeInstanceOf(
      ImageDecodeError,
    );
  });
});
