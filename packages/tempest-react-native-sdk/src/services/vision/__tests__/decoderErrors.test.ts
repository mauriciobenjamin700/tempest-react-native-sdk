import { decodeYolo, decodeYoloAnchors } from '../detection';
import { ImageLoadError, InferenceError, OrtVisionError } from '../exceptions';
import { fromCv2, resize, toCHW } from '../preprocess';
import { decodeYoloSeg } from '../segmentation';
import { RGBImage } from '../types';

const LETTERBOX = {
  originalWidth: 100,
  originalHeight: 100,
  padLeft: 0,
  padTop: 0,
  scale: 1,
  confThreshold: 0.5,
  iouThreshold: 0.5,
  maxDetections: 10,
};

/**
 * Captures what a call throws.
 *
 * @param run The call expected to throw.
 * @returns The thrown value.
 */
function thrown(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error('expected a throw');
}

describe('vision decoders throw InferenceError', () => {
  it.each([
    ['decodeYolo channel count', () => decodeYolo(new Float32Array(8), [1, 4, 2], LETTERBOX), 'decodeYolo: invalid output channel count 4 (expected >= 5).'],
    ['decodeYoloAnchors batch', () => decodeYoloAnchors(new Float32Array(12), [2, 6, 1], { ...LETTERBOX, numClasses: 2 }), 'decodeYoloAnchors: expected batch size 1, got 2.'],
    ['decodeYoloAnchors rank', () => decodeYoloAnchors(new Float32Array(6), [6], { ...LETTERBOX, numClasses: 2 }), 'decodeYoloAnchors: expected 2-D output after batch removal, got dims=[6].'],
    ['decodeYoloAnchors classes', () => decodeYoloAnchors(new Float32Array(6), [6, 1], { ...LETTERBOX, numClasses: 5 }), 'decodeYoloAnchors: invalid numClasses=5 for channels=6.'],
    ['decodeYoloAnchors length', () => decodeYoloAnchors(new Float32Array(5), [6, 1], { ...LETTERBOX, numClasses: 2 }), 'decodeYoloAnchors: data length 5 does not match channels*numAnchors=6.'],
    [
      'decodeYoloSeg prototype batch',
      () => decodeYoloSeg(new Float32Array(7), [1, 7, 1], new Float32Array(4), [2, 1, 2, 2], { ...LETTERBOX, numClasses: 2, inputWidth: 8, inputHeight: 8 }),
      'decodeYoloSeg: expected batch size 1 in prototypes, got 2.',
    ],
    [
      'decodeYoloSeg channels',
      () => decodeYoloSeg(new Float32Array(9), [1, 9, 1], new Float32Array(4), [1, 1, 2, 2], { ...LETTERBOX, numClasses: 2, inputWidth: 8, inputHeight: 8 }),
      'decodeYoloSeg: channels=9 does not match 4 + numClasses(2) + numMaskCoefs(1) = 7.',
    ],
  ])('%s', (_label, run, message) => {
    const error = thrown(run);
    expect(error).toBeInstanceOf(InferenceError);
    expect(error).toBeInstanceOf(OrtVisionError);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe(message);
  });
});

describe('vision preprocess helpers throw ImageLoadError', () => {
  const image = new RGBImage(new Uint8Array(12), 2, 2);

  it.each([
    ['resize', () => resize(image, 0, 4), 'Invalid resize target 0x4.'],
    ['toCHW', () => toCHW(new Float32Array(5), 2, 1, 3), 'toCHW: expected length 6 for 2x1x3, got 5.'],
    ['fromCv2', () => fromCv2(new Uint8Array(5), 2, 1), 'fromCv2: data length 5 does not match width * height * 3 = 6.'],
  ])('%s', (_label, run, message) => {
    const error = thrown(run);
    expect(error).toBeInstanceOf(ImageLoadError);
    expect(error).toBeInstanceOf(OrtVisionError);
    expect((error as Error).message).toBe(message);
  });
});
