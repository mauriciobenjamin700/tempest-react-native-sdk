import { ModelFetchError } from '../exceptions';
import {
  ModelIntegrityUnavailableError,
  SUPPORTED_MANIFEST_SCHEMA,
  fetchEdgeManifest,
  loadEdgePackage,
  validateEdgeManifest,
  type EdgeManifest,
} from '../manifest';

const mockCompactCreate = jest.fn();
const mockTabularCreate = jest.fn();
const mockFetchBytes = jest.fn();
const mockIsOrtAvailable = jest.fn(() => false);
const mockCryptoDigest = jest.fn();

jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digest: (...args: unknown[]) => mockCryptoDigest(...args),
}));

jest.mock('../../onnx/runtime', () => ({
  isOrtRuntimeAvailable: () => mockIsOrtAvailable(),
}));

jest.mock('../cache', () => ({
  cacheOptionsFor: jest.requireActual('../cache').cacheOptionsFor,
  fetchModelBytes: (...args: unknown[]) => mockFetchBytes(...args),
}));

jest.mock('../compact', () => ({
  CompactPredictor: {
    create: (...args: unknown[]) => mockCompactCreate(...args),
  },
}));

jest.mock('../predictor', () => ({
  TabularPredictor: {
    create: (...args: unknown[]) => mockTabularCreate(...args),
  },
}));

const BASE_MANIFEST: EdgeManifest = {
  schema_version: SUPPORTED_MANIFEST_SCHEMA,
  name: 'risk-model',
  version: '1.0.0',
  created_at: '2026-12-01T00:00:00Z',
  sdk_version: '0.194.0',
  estimator: 'RandomForestClassifier',
  model: {
    file: 'model.onnx',
    sha256: '',
    bytes: 100,
    gzip_file: null,
    gzip_bytes: null,
    opset: 17,
    dtype: 'float32',
  },
  input: {
    name: 'float_input',
    features: 2,
    feature_names: ['age', 'score'],
  },
  output: {
    is_classifier: true,
    label_output: 'output_label',
    probability_output: 'output_probability',
    classes: ['rejected', 'approved'],
  },
  verified: true,
  runtimes: [
    { kind: 'onnx', file: 'model.onnx', bytes: 3, gzip_file: null, gzip_bytes: null, sha256: '' },
    { kind: 'compact', file: 'model.compact.json', bytes: 3, gzip_file: null, gzip_bytes: null, sha256: '' },
  ],
  baseline_file: null,
  baseline_samples: 0,
};

describe('tabular manifest and loadEdgePackage', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    mockCompactCreate.mockReset().mockResolvedValue({ predict: jest.fn(), dispose: jest.fn() });
    mockTabularCreate.mockReset().mockResolvedValue({ predict: jest.fn(), dispose: jest.fn() });
    mockFetchBytes.mockReset().mockResolvedValue(new Uint8Array([1, 2, 3]));
    mockIsOrtAvailable.mockReturnValue(false);
    mockCryptoDigest.mockReset().mockResolvedValue(new Uint8Array(32).buffer);
    global.fetch = jest.fn(async () => new Response(JSON.stringify(BASE_MANIFEST), { status: 200 })) as typeof fetch;
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('validates valid manifests and rejects missing or future schema_version', () => {
    expect(validateEdgeManifest(BASE_MANIFEST).name).toBe('risk-model');
    expect(() => validateEdgeManifest({})).toThrow(ModelFetchError);
    expect(() =>
      validateEdgeManifest({ ...BASE_MANIFEST, schema_version: SUPPORTED_MANIFEST_SCHEMA + 1 }),
    ).toThrow(ModelFetchError);
  });

  it('fetches manifest and chooses compact runtime by default in auto mode', async () => {
    const manifest = await fetchEdgeManifest('https://cdn.example.com/models/risk');
    expect(manifest.input.feature_names).toEqual(['age', 'score']);

    const pkg = await loadEdgePackage('https://cdn.example.com/models/risk');
    expect(pkg.runtime).toBe('compact');
    expect(mockCompactCreate).toHaveBeenCalledTimes(1);
    expect(pkg.explain([0.2, 0.8])).toEqual([
      { name: 'approved', score: 0.8 },
      { name: 'rejected', score: 0.2 },
    ]);
  });

  it('falls back to compact with a warning when onnx is requested without ORT', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const pkg = await loadEdgePackage('https://cdn.example.com/models/risk/', { runtime: 'onnx' });

    expect(pkg.runtime).toBe('compact');
    expect(pkg.fallbackReason).toContain('onnxruntime-react-native');
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('throws when compact is requested for an ONNX-only package', async () => {
    const onnxOnly = { ...BASE_MANIFEST, runtimes: [BASE_MANIFEST.runtimes![0]] };
    global.fetch = jest.fn(async () => new Response(JSON.stringify(onnxOnly), { status: 200 })) as typeof fetch;

    await expect(
      loadEdgePackage('https://cdn.example.com/models/risk', { runtime: 'compact' }),
    ).rejects.toThrow(ModelFetchError);
  });

  it('derives the base directory when given a manifest.json URL and rejects unsafe paths', async () => {
    await loadEdgePackage('https://cdn.example.com/models/risk/manifest.json');
    expect(mockFetchBytes).toHaveBeenCalledWith(
      'https://cdn.example.com/models/risk/model.compact.json',
      {},
    );

    expect(() =>
      validateEdgeManifest({ ...BASE_MANIFEST, schema_version: 0 }),
    ).toThrow(ModelFetchError);
    expect(() =>
      validateEdgeManifest({
        ...BASE_MANIFEST,
        model: { ...BASE_MANIFEST.model, file: '../evil.onnx' },
      }),
    ).toThrow(ModelFetchError);
    expect(() =>
      validateEdgeManifest({
        ...BASE_MANIFEST,
        model: { ...BASE_MANIFEST.model, file: 'https://evil.example/model.onnx' },
      }),
    ).toThrow(ModelFetchError);
  });

  it('revalidates and throws on persistent byte size mismatch', async () => {
    mockFetchBytes.mockResolvedValue(new Uint8Array([1, 2]));
    await expect(loadEdgePackage('https://cdn.example.com/models/risk')).rejects.toThrow(
      ModelFetchError,
    );
    expect(mockFetchBytes).toHaveBeenNthCalledWith(
      2,
      'https://cdn.example.com/models/risk/model.compact.json',
      { revalidate: true },
    );
  });

  it('wraps invalid manifest JSON in ModelFetchError', async () => {
    global.fetch = jest.fn(async () => new Response('{not json', { status: 200 })) as typeof fetch;
    await expect(fetchEdgeManifest('https://cdn.example.com/models/risk')).rejects.toThrow(
      ModelFetchError,
    );
  });

  it('rejects invalid sha256 or negative/non-integer bytes in runtimes', () => {
    expect(() =>
      validateEdgeManifest({
        ...BASE_MANIFEST,
        runtimes: [{ ...BASE_MANIFEST.runtimes![1], sha256: 'not-a-sha' }],
      }),
    ).toThrow(ModelFetchError);
    expect(() =>
      validateEdgeManifest({
        ...BASE_MANIFEST,
        runtimes: [{ ...BASE_MANIFEST.runtimes![1], bytes: -1 }],
      }),
    ).toThrow(ModelFetchError);
  });

  it('throws on sha256 mismatch and wraps digest failures in ModelIntegrityUnavailableError', async () => {
    const expectedSha = 'a'.repeat(64);
    const manifestWithSha: EdgeManifest = {
      ...BASE_MANIFEST,
      runtimes: [{ ...BASE_MANIFEST.runtimes![1], sha256: expectedSha }],
    };
    global.fetch = jest.fn(
      async () => new Response(JSON.stringify(manifestWithSha), { status: 200 }),
    ) as typeof fetch;

    mockCryptoDigest.mockResolvedValue(new Uint8Array(32).fill(0xbb).buffer);
    await expect(loadEdgePackage('https://cdn.example.com/models/risk')).rejects.toThrow(
      ModelFetchError,
    );

    mockCryptoDigest.mockRejectedValue(new Error('crypto failure'));
    await expect(loadEdgePackage('https://cdn.example.com/models/risk')).rejects.toThrow(
      ModelIntegrityUnavailableError,
    );

    const skipped = await loadEdgePackage('https://cdn.example.com/models/risk', {
      verifyIntegrity: false,
    });
    expect(skipped.runtime).toBe('compact');
  });

  it('verifies integrity even when cache is false', async () => {
    const manifestWithBytes: EdgeManifest = {
      ...BASE_MANIFEST,
      runtimes: [{ ...BASE_MANIFEST.runtimes![1], bytes: 3 }],
    };
    global.fetch = jest.fn(async (url) => {
      if (String(url).endsWith('manifest.json')) {
        return new Response(JSON.stringify(manifestWithBytes), { status: 200 });
      }
      return new Response(new Uint8Array([1, 2]), { status: 200 });
    }) as typeof fetch;

    await expect(
      loadEdgePackage('https://cdn.example.com/models/risk', { cache: false }),
    ).rejects.toThrow(ModelFetchError);
  });
});
