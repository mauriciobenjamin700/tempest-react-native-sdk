import { act, renderHook, waitFor } from '@testing-library/react-native';

import { FakeTensor, fakeOrt } from '../../onnx/__testUtils__/fakeOrt';
import {
  cacheModelBytes,
  clearModelCache,
  fetchModelBytes,
  isModelCached,
} from '../cache';
import {
  FeatureShapeError,
  InferenceError,
  ModelFetchError,
  ModelLoadError,
  UnsupportedGraphError,
} from '../exceptions';
import { TabularPredictor } from '../predictor';
import { useTabularPredictor } from '../useTabularPredictor';

jest.mock('onnxruntime-react-native', () =>
  require('../../onnx/__testUtils__/fakeOrt').fakeOrt,
);

function classifierSession(): void {
  fakeOrt.setSession({
    inputNames: ['input'],
    outputNames: ['label', 'probabilities'],
    inputMetadata: [{ name: 'input', isTensor: true, type: 'float32', shape: ['N', 2] }],
    run: (feeds) => {
      const rows = (feeds.input as FakeTensor).dims[0] as number;
      return {
        label: new FakeTensor('int64', BigInt64Array.from({ length: rows }, () => 1n), [rows]),
        probabilities: new FakeTensor(
          'float32',
          Float32Array.from({ length: rows * 2 }, (_, i) => (i % 2 === 0 ? 0.25 : 0.75)),
          [rows, 2],
        ),
      };
    },
  });
}

function okFetch(bytes: Uint8Array): jest.Mock {
  const mock = jest.fn(async () => ({
    ok: true,
    status: 200,
    statusText: 'OK',
    arrayBuffer: async () => bytes.slice().buffer,
  }));
  global.fetch = mock as unknown as typeof fetch;
  return mock;
}

beforeEach(async () => {
  fakeOrt.reset();
  await clearModelCache();
});

describe('TabularPredictor', () => {
  it('describes the graph, converts bigint labels and splits probabilities', async () => {
    classifierSession();
    const predictor = await TabularPredictor.create(new Uint8Array(4));
    expect(predictor.info).toMatchObject({
      inputName: 'input',
      numFeatures: 2,
      labelOutput: 'label',
      probabilityOutput: 'probabilities',
      isClassifier: true,
      providers: ['cpu'],
    });
    expect(fakeOrt.runs).toHaveLength(1);
    const result = await predictor.predict([
      [1, 2],
      [3, 4],
    ]);
    expect(result.labels).toEqual([1, 1]);
    expect(result.probabilities).toEqual([
      [0.25, 0.75],
      [0.25, 0.75],
    ]);
    expect(result.numRows).toBe(2);
    await predictor.dispose();
    expect(fakeOrt.released).toBe(1);
  });

  it('checks the feature shape before running', async () => {
    classifierSession();
    const predictor = await TabularPredictor.create(new Uint8Array(4), { warmup: false });
    await expect(predictor.predict([])).rejects.toThrow(FeatureShapeError);
    await expect(predictor.predict([[1, 2], [3]])).rejects.toThrow(/row 1 has 1 values/);
    await expect(predictor.predict([[1, 2, 3]])).rejects.toThrow(/expects 2 features/);
  });

  it('translates load and run failures', async () => {
    fakeOrt.setSession({
      inputNames: ['input'],
      outputNames: ['variable'],
      run: () => ({}),
      createError: new Error('No Op registered for TreeEnsembleClassifier'),
    });
    await expect(TabularPredictor.create(new Uint8Array(1))).rejects.toThrow(UnsupportedGraphError);
    fakeOrt.setSession({
      inputNames: ['input'],
      outputNames: ['label', 'output_probability'],
      run: () => {
        throw new Error('Reading data from non-tensor typed value is not supported');
      },
    });
    const predictor = await TabularPredictor.create(new Uint8Array(1));
    await expect(predictor.predict([[1]])).rejects.toThrow(/ZipMap/);
    await expect(predictor.predict([[1]])).rejects.toThrow(InferenceError);
  });

  it('downloads a URL and passes a local path through', async () => {
    classifierSession();
    okFetch(new Uint8Array([1, 2, 3]));
    await TabularPredictor.create('https://example.com/model.onnx', { warmup: false });
    expect(fakeOrt.creates[0]?.model).toEqual(new Uint8Array([1, 2, 3]));
    await TabularPredictor.create('/data/model.onnx', { warmup: false });
    expect(fakeOrt.creates[1]?.model).toBe('/data/model.onnx');
  });
});

describe('missing onnxruntime-react-native', () => {
  it('fails create with ModelLoadError caused by OrtRuntimeUnavailableError', async () => {
    jest.resetModules();
    jest.doMock('onnxruntime-react-native', () => {
      throw new Error("Cannot find module 'onnxruntime-react-native'");
    });
    const { TabularPredictor: Fresh } = require('../predictor') as typeof import('../predictor');
    const { ModelLoadError: FreshLoadError } = require('../exceptions') as typeof import('../exceptions');
    const error = await Fresh.create(new Uint8Array(1)).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(FreshLoadError);
    expect((error as Error).message).toMatch(/CompactPredictor/);
    expect(((error as Error).cause as Error).name).toBe('OrtRuntimeUnavailableError');
    jest.dontMock('onnxruntime-react-native');
  });
});

describe('model cache', () => {
  it('downloads once and serves the cache after', async () => {
    const fetchMock = okFetch(new Uint8Array([9]));
    const progress = jest.fn();
    await fetchModelBytes('https://example.com/a.onnx', { onProgress: progress });
    await fetchModelBytes('https://example.com/a.onnx');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(progress).toHaveBeenCalledWith(1, 1);
    expect(await isModelCached('https://example.com/a.onnx')).toBe(true);
    expect(await clearModelCache('https://example.com/a.onnx')).toBe(true);
    expect(await isModelCached('https://example.com/a.onnx')).toBe(false);
  });

  it('falls back to the cache when revalidation fails, and reports an uncached failure', async () => {
    await cacheModelBytes('https://example.com/b.onnx', new Uint8Array([7]));
    global.fetch = jest.fn(async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    await expect(
      fetchModelBytes('https://example.com/b.onnx', { revalidate: true }),
    ).resolves.toEqual(new Uint8Array([7]));
    await expect(fetchModelBytes('https://example.com/c.onnx')).rejects.toThrow(ModelFetchError);
  });
});

describe('useTabularPredictor', () => {
  it('loads, predicts, and disposes on unmount', async () => {
    classifierSession();
    okFetch(new Uint8Array([5]));
    const { result, unmount } = await renderHook(() =>
      useTabularPredictor('https://example.com/risk.onnx', { warmup: false }),
    );
    await waitFor(() => expect(result.current.isReady).toBe(true));
    expect(await isModelCached('https://example.com/risk.onnx')).toBe(true);
    let labels: readonly (number | string)[] = [];
    await act(async () => {
      labels = (await result.current.predict([[1, 2]])).labels;
    });
    expect(labels).toEqual([1]);
    await unmount();
    await waitFor(() => expect(fakeOrt.released).toBe(1));
  });

  it('stays idle on null and reports load errors', async () => {
    const idle = await renderHook(() => useTabularPredictor(null));
    expect(idle.result.current.status).toBe('idle');
    await expect(idle.result.current.predict([[1]])).rejects.toThrow(/Gate on `isReady`/);

    fakeOrt.setSession({
      inputNames: ['input'],
      outputNames: ['variable'],
      run: () => ({}),
      createError: new Error('corrupt'),
    });
    const bytes = new Uint8Array(1);
    const failing = await renderHook(() => useTabularPredictor(bytes));
    await waitFor(() => expect(failing.result.current.status).toBe('error'));
    expect(failing.result.current.error).toBeInstanceOf(ModelLoadError);
  });
});
