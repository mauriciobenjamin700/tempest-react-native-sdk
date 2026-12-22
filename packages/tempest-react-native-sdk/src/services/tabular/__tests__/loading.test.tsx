import { renderHook } from '@testing-library/react-native';

import { FakeTensor, fakeOrt } from '../../onnx/__testUtils__/fakeOrt';
import { clearModelCache } from '../cache';
import { ModelFetchError, PredictorNotReadyError, TabularError } from '../exceptions';
import { SUPPORTED_MANIFEST_SCHEMA, loadEdgePackage } from '../manifest';
import { TabularPredictor } from '../predictor';
import { useTabularPredictor } from '../useTabularPredictor';

jest.mock('onnxruntime-react-native', () =>
  require('../../onnx/__testUtils__/fakeOrt').fakeOrt,
);

const MANIFEST = {
  schema_version: SUPPORTED_MANIFEST_SCHEMA,
  name: 'risk-model',
  version: '1.0.0',
  created_at: '2026-12-01T00:00:00Z',
  sdk_version: '0.194.0',
  estimator: 'RandomForestClassifier',
  model: {
    file: 'model.onnx',
    sha256: '',
    bytes: 0,
    gzip_file: null,
    gzip_bytes: null,
    opset: 17,
    dtype: 'float32',
  },
  input: { name: 'input', features: 2, feature_names: ['age', 'score'] },
  output: {
    is_classifier: false,
    label_output: 'variable',
    probability_output: null,
    classes: [],
  },
  verified: true,
  runtimes: [
    { kind: 'onnx', file: 'model.onnx', bytes: 0, gzip_file: null, gzip_bytes: null, sha256: '' },
  ],
  baseline_file: null,
  baseline_samples: 0,
};

const AUTH: RequestInit = { headers: { Authorization: 'Bearer secret' }, credentials: 'include' };

/**
 * Serve the manifest and a one-byte model, recording every request.
 *
 * @returns The `fetch` mock.
 */
function serve(): jest.Mock {
  const mock = jest.fn(async (url: string) =>
    String(url).endsWith('manifest.json')
      ? new Response(JSON.stringify(MANIFEST), { status: 200 })
      : new Response(new Uint8Array([1]), { status: 200 }),
  );
  global.fetch = mock as unknown as typeof fetch;
  return mock;
}

/** Configure a regressor session over two features. */
function regressorSession(): void {
  fakeOrt.setSession({
    inputNames: ['input'],
    outputNames: ['variable'],
    inputMetadata: [{ name: 'input', isTensor: true, type: 'float32', shape: ['N', 2] }],
    run: () => ({ variable: new FakeTensor('float32', Float32Array.from([0.5]), [1]) }),
  });
}

beforeEach(async () => {
  fakeOrt.reset();
  regressorSession();
  await clearModelCache();
});

describe('loadEdgePackage requestInit', () => {
  it.each([
    ['cached', { cache: true, verifyIntegrity: true }],
    ['uncached and verified', { cache: false, verifyIntegrity: true }],
    ['uncached and unverified', { cache: false, verifyIntegrity: false }],
  ] as const)('sends it with every request (%s)', async (_label, options) => {
    const fetchMock = serve();
    await loadEdgePackage('https://models.example.com/risk', {
      ...options,
      runtime: 'onnx',
      warmup: false,
      requestInit: AUTH,
    });
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'https://models.example.com/risk/manifest.json',
      'https://models.example.com/risk/model.onnx',
    ]);
    for (const [, init] of fetchMock.mock.calls) expect(init).toBe(AUTH);
  });

  it('lets cache.requestInit override it for the model bytes', async () => {
    const fetchMock = serve();
    const modelInit: RequestInit = { headers: { 'X-Model': '1' } };
    await loadEdgePackage('https://models.example.com/risk', {
      runtime: 'onnx',
      warmup: false,
      requestInit: AUTH,
      cache: { requestInit: modelInit },
    });
    expect(fetchMock.mock.calls[0]?.[1]).toBe(AUTH);
    expect(fetchMock.mock.calls[1]?.[1]).toBe(modelInit);
  });

  it('wraps a network failure of the uncached download in ModelFetchError', async () => {
    global.fetch = jest.fn(async (url: string) => {
      if (String(url).endsWith('manifest.json')) {
        return new Response(JSON.stringify(MANIFEST), { status: 200 });
      }
      throw new TypeError('Network request failed');
    }) as unknown as typeof fetch;
    const failure = loadEdgePackage('https://models.example.com/risk', {
      cache: false,
      runtime: 'onnx',
    });
    await expect(failure).rejects.toBeInstanceOf(ModelFetchError);
    await expect(failure).rejects.toThrow(/model\.onnx/);
  });
});

describe('TabularPredictor', () => {
  it('downloads a URL with requestInit', async () => {
    const fetchMock = serve();
    await TabularPredictor.create('https://models.example.com/risk/model.onnx', {
      warmup: false,
      requestInit: AUTH,
    });
    expect(fetchMock).toHaveBeenCalledWith('https://models.example.com/risk/model.onnx', AUTH);
  });

  it('exposes warmup() and keeps warmUp() as its alias', async () => {
    const predictor = await TabularPredictor.create(new Uint8Array(1), { warmup: false });
    await predictor.warmup();
    await predictor.warmUp();
    expect(fakeOrt.runs).toHaveLength(2);
  });
});

describe('useTabularPredictor', () => {
  it('rejects predict before the model is ready with PredictorNotReadyError', async () => {
    const { result } = await renderHook(() => useTabularPredictor(null));
    const failure = result.current.predict([[1, 2]]);
    await expect(failure).rejects.toBeInstanceOf(PredictorNotReadyError);
    await expect(failure).rejects.toBeInstanceOf(TabularError);
    await expect(failure).rejects.toMatchObject({ name: 'PredictorNotReadyError' });
  });
});
