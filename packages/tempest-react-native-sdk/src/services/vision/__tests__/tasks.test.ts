import { FakeTensor, fakeOrt, modelBytesWithMetadata } from '../../onnx/__testUtils__/fakeOrt';
import { InferenceError, ModelLoadError, NoDetectionsError } from '../exceptions';
import { OrtSession } from '../session';
import { Classifier } from '../tasks/classifier';
import { Detector } from '../tasks/detector';
import { Segmenter } from '../tasks/segmenter';
import { RGBImage } from '../types';

jest.mock('onnxruntime-react-native', () =>
  require('../../onnx/__testUtils__/fakeOrt').fakeOrt,
);

const image = new RGBImage(new Uint8Array(64 * 32 * 3).fill(200), 64, 32);

beforeEach(() => {
  fakeOrt.reset();
});

describe('OrtSession', () => {
  it('downloads a URL, reads its metadata and passes bytes and providers to the runtime', async () => {
    const bytes = modelBytesWithMetadata({ names: "{0: 'a'}" });
    const fetchMock = jest.fn(async () => ({
      ok: true,
      status: 200,
      statusText: 'OK',
      arrayBuffer: async () => bytes.slice().buffer,
    }));
    global.fetch = fetchMock as unknown as typeof fetch;
    fakeOrt.setSession({ inputNames: ['x'], outputNames: ['y'], run: () => ({}) });

    const session = await OrtSession.create('https://example.com/m.onnx', {
      cache: true,
      providers: ['xnnpack', 'cpu'],
    });
    await OrtSession.create('https://example.com/m.onnx', { cache: true });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(session.metadata).toEqual({ names: "{0: 'a'}" });
    expect(session.providers).toEqual(['xnnpack', 'cpu']);
    expect(fakeOrt.creates[0]?.model).toBeInstanceOf(Uint8Array);
    expect(fakeOrt.creates[0]?.options).toMatchObject({ executionProviders: ['xnnpack', 'cpu'] });
  });

  it('hands a local path to the runtime untouched, with caller metadata', async () => {
    fakeOrt.setSession({ inputNames: ['x'], outputNames: ['y'], run: () => ({}) });
    const session = await OrtSession.create('file:///data/model.onnx', {
      metadata: { task: 'detect' },
    });
    expect(fakeOrt.creates[0]?.model).toBe('file:///data/model.onnx');
    expect(session.metadata).toEqual({ task: 'detect' });
  });

  it('wraps load and run failures', async () => {
    fakeOrt.setSession({
      inputNames: ['x'],
      outputNames: ['y'],
      run: () => {
        throw new Error('bad dims');
      },
      createError: new Error('corrupt'),
    });
    await expect(OrtSession.create(new Uint8Array(1))).rejects.toThrow(ModelLoadError);
    fakeOrt.setSession({
      inputNames: ['x'],
      outputNames: ['y'],
      run: () => {
        throw new Error('bad dims');
      },
    });
    const session = await OrtSession.create(new Uint8Array(1));
    await expect(session.run({})).rejects.toThrow(InferenceError);
  });
});

describe('Classifier', () => {
  it('resolves labels and size from the graph and ranks softmaxed logits', async () => {
    fakeOrt.setSession({
      inputNames: ['images'],
      outputNames: ['logits'],
      inputMetadata: [{ name: 'images', isTensor: true, type: 'float32', shape: [1, 3, 16, 16] }],
      outputMetadata: [{ name: 'logits', isTensor: true, type: 'float32', shape: [1, 3] }],
      run: () => ({ logits: new FakeTensor('float32', Float32Array.from([0, 3, 1]), [1, 3]) }),
    });
    const classifier = await Classifier.create(new Uint8Array(1), { labels: ['a', 'b', 'c'] });
    expect(classifier.inputSize).toEqual([16, 16]);
    expect(classifier.normalization).toBe('imagenet');
    expect(classifier.appliesSoftmax).toBe(true);

    const [result] = await classifier.predict(image, { topK: 2 });
    expect(result?.name).toBe('b');
    expect(result?.probabilities).toHaveLength(2);
    expect(result?.probs.data.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1);

    const feed = fakeOrt.runs[0]?.images as FakeTensor;
    expect(feed.dims).toEqual([1, 3, 16, 16]);
    expect((feed.data as Float32Array)[0]).toBeCloseTo((200 / 255 - 0.485) / 0.229);
  });

  it('reads an Ultralytics export from the metadata and skips the softmax', async () => {
    fakeOrt.setSession({
      inputNames: ['images'],
      outputNames: ['output0'],
      run: () => ({ output0: new FakeTensor('float32', Float32Array.from([0.2, 0.8]), [1, 2]) }),
    });
    const classifier = await Classifier.create(
      modelBytesWithMetadata({
        author: 'Ultralytics',
        task: 'classify',
        names: "{0: 'healthy', 1: 'sick'}",
      }),
    );
    expect(classifier.normalization).toBe('ultralytics');
    expect(classifier.labels).toEqual(['healthy', 'sick']);
    const [result] = await classifier.predict({ data: new Uint8Array(4 * 4 * 4), width: 4, height: 4 });
    expect(result?.conf).toBeCloseTo(0.8);
    await classifier.warmup(2);
    expect(fakeOrt.runs).toHaveLength(3);
  });
});

function yoloOutput(numClasses: number, anchors: number[][]): FakeTensor {
  const channels = 4 + numClasses;
  const data = new Float32Array(channels * anchors.length);
  anchors.forEach((values, anchor) => {
    values.forEach((value, channel) => {
      data[channel * anchors.length + anchor] = value;
    });
  });
  return new FakeTensor('float32', data, [1, channels, anchors.length]);
}

describe('Detector', () => {
  it('letterboxes, decodes and maps boxes back to the original image', async () => {
    fakeOrt.setSession({
      inputNames: ['images'],
      outputNames: ['output0'],
      inputMetadata: [{ name: 'images', isTensor: true, type: 'float32', shape: [1, 3, 32, 32] }],
      outputMetadata: [{ name: 'output0', isTensor: true, type: 'float32', shape: [1, 6, 2] }],
      run: () => ({
        output0: yoloOutput(2, [
          [16, 16, 8, 8, 0.1, 0.9],
          [4, 4, 2, 2, 0.05, 0.05],
        ]),
      }),
    });
    const detector = await Detector.create(new Uint8Array(1), { labels: ['cow', 'sheep'] });
    const [result] = await detector.predict(image);

    expect(result?.length).toBe(1);
    const detection = result?.get(0);
    expect(detection?.name).toBe('sheep');
    expect(detection?.conf).toBeCloseTo(0.9);
    expect(detection?.box.xyxy[0]).toBeCloseTo(24);
    expect(detection?.box.xyxy[1]).toBeCloseTo(8);
    expect(detection?.croppedImage.width).toBe(16);
    expect(result?.boxes.cls[0]).toBe(1);

    const feed = fakeOrt.runs[0]?.images as FakeTensor;
    expect((feed.data as Float32Array)[0]).toBeCloseTo(114 / 255);
  });

  it('honours class filters and raiseOnEmpty', async () => {
    fakeOrt.setSession({
      inputNames: ['images'],
      outputNames: ['output0'],
      run: () => ({ output0: yoloOutput(2, [[16, 16, 8, 8, 0.1, 0.9]]) }),
    });
    const detector = await Detector.create(new Uint8Array(1), { labels: ['cow', 'sheep'] });
    const [filtered] = await detector.predict(image, { classes: [0] });
    expect(filtered?.length).toBe(0);
    await expect(detector.predict(image, { classes: [0], raiseOnEmpty: true })).rejects.toThrow(
      NoDetectionsError,
    );
  });
});

describe('Segmenter', () => {
  it('combines prototypes into a mask cropped to the box', async () => {
    const coefs = 1;
    const perAnchor = new Float32Array([16, 16, 16, 16, 0.9, 5]);
    const prototypes = new Float32Array(8 * 8).fill(1);
    fakeOrt.setSession({
      inputNames: ['images'],
      outputNames: ['output0', 'output1'],
      inputMetadata: [{ name: 'images', isTensor: true, type: 'float32', shape: [1, 3, 32, 32] }],
      outputMetadata: [
        { name: 'output0', isTensor: true, type: 'float32', shape: [1, 6, 1] },
        { name: 'output1', isTensor: true, type: 'float32', shape: [1, coefs, 8, 8] },
      ],
      run: () => ({
        output0: new FakeTensor('float32', perAnchor, [1, 6, 1]),
        output1: new FakeTensor('float32', prototypes, [1, coefs, 8, 8]),
      }),
    });
    const segmenter = await Segmenter.create(new Uint8Array(1), { labels: ['blob'] });
    expect(segmenter.numClasses).toBe(1);
    const [result] = await segmenter.predict(image);
    expect(result?.length).toBe(1);
    const instance = result?.get(0);
    expect(instance?.name).toBe('blob');
    expect(instance?.mask.width).toBeGreaterThan(0);
    expect(Array.from(instance?.mask.data ?? []).every((value) => value === 255)).toBe(true);
    expect(result?.masks.length).toBe(1);
  });
});

describe('Classifier loaded from a path', () => {
  beforeEach(() => {
    fakeOrt.setSession({ inputNames: ['x'], outputNames: ['y'], run: () => ({}) });
  });

  it('warns in development when it falls back to imagenet without metadata', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const classifier = await Classifier.create('file:///data/unread.onnx', { labels: ['a'] });
    expect(classifier.normalization).toBe('imagenet');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toMatch(/metadata/);
    warn.mockRestore();
  });

  it('stays quiet when the caller settles the normalization or passes the metadata', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await Classifier.create('file:///data/explicit.onnx', { labels: ['a'], normalization: 'imagenet' });
    await Classifier.create('file:///data/described.onnx', {
      labels: ['a'],
      metadata: { author: 'Ultralytics', task: 'classify' },
    });
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
