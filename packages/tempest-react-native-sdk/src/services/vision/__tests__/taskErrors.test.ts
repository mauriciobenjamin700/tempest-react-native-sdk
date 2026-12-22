import { FakeTensor, fakeOrt } from '../../onnx/__testUtils__/fakeOrt';
import { InferenceError, ModelLoadError, OrtVisionError } from '../exceptions';
import { Classifier } from '../tasks/classifier';
import { Detector, type DetectorHead } from '../tasks/detector';
import { Segmenter, type SegmenterHead } from '../tasks/segmenter';
import { RGBImage } from '../types';

jest.mock('onnxruntime-react-native', () => require('../../onnx/__testUtils__/fakeOrt').fakeOrt);

const image = new RGBImage(new Uint8Array(16 * 16 * 3).fill(100), 16, 16);

beforeEach(() => {
  fakeOrt.reset();
});

describe('vision task errors', () => {
  it('rejects an unsupported head with ModelLoadError', async () => {
    await expect(
      Detector.create(new Uint8Array(1), { head: 'ssd' as DetectorHead }),
    ).rejects.toBeInstanceOf(ModelLoadError);
    await expect(
      Segmenter.create(new Uint8Array(1), {
        head: 'mask-rcnn' as SegmenterHead,
      }),
    ).rejects.toBeInstanceOf(ModelLoadError);
  });

  it('reports a graph without outputs as InferenceError', async () => {
    fakeOrt.setSession({ inputNames: ['x'], outputNames: [], run: () => ({}) });
    const detector = await Detector.create(new Uint8Array(1), {
      labels: ['a'],
      inputSize: [16, 16],
    });
    await expect(detector.predict(image)).rejects.toBeInstanceOf(InferenceError);
    const classifier = await Classifier.create(new Uint8Array(1), {
      labels: ['a'],
      inputSize: [16, 16],
    });
    await expect(classifier.predict(image)).rejects.toBeInstanceOf(InferenceError);
  });

  it('reports a missing output in the run result as InferenceError', async () => {
    fakeOrt.setSession({
      inputNames: ['x'],
      outputNames: ['y'],
      run: () => ({}),
    });
    const detector = await Detector.create(new Uint8Array(1), {
      labels: ['a'],
      inputSize: [16, 16],
    });
    await expect(detector.predict(image)).rejects.toBeInstanceOf(InferenceError);
    const classifier = await Classifier.create(new Uint8Array(1), {
      labels: ['a'],
      inputSize: [16, 16],
    });
    await expect(classifier.predict(image)).rejects.toBeInstanceOf(InferenceError);
    const segmenter = await Segmenter.create(new Uint8Array(1), {
      labels: ['a'],
      inputSize: [16, 16],
    });
    await expect(segmenter.predict(image)).rejects.toBeInstanceOf(InferenceError);
  });

  it('reports a classifier with an empty output as InferenceError', async () => {
    fakeOrt.setSession({
      inputNames: ['x'],
      outputNames: ['y'],
      run: () => ({
        y: new FakeTensor('float32', new Float32Array(0), [1, 0]),
      }),
    });
    const classifier = await Classifier.create(new Uint8Array(1), {
      labels: ['a'],
      inputSize: [16, 16],
    });
    const failure = classifier.predict(image);
    await expect(failure).rejects.toBeInstanceOf(InferenceError);
    await expect(failure).rejects.toBeInstanceOf(OrtVisionError);
    await expect(failure).rejects.toThrow(/no probabilities/);
  });
});
