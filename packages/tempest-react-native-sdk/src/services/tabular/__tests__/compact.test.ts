import { CompactPredictor, SUPPORTED_COMPACT_SCHEMA } from '../compact';
import { CompactFormatError, FeatureShapeError, ModelFetchError } from '../exceptions';

import { COMPACT_EXPECTED, COMPACT_FIXTURES } from '../__fixtures__/compactFixtures';

function fixture(name: string): Uint8Array {
  const binary = atob(COMPACT_FIXTURES[name.replace(/\.tmc$/, '')]);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

const expected = COMPACT_EXPECTED;

const CLASSIFIERS = ['logreg_multi', 'logreg_binary', 'pipeline', 'tree', 'forest', 'iris_forest'];
const REGRESSORS = ['regressor', 'forest_regressor'];

describe('CompactPredictor · agreement with scikit-learn', () => {
  it.each(CLASSIFIERS)('reproduces %s labels and probabilities', async (name) => {
    const predictor = await CompactPredictor.create(fixture(`${name}.tmc`));
    const { labels, probabilities, numRows } = await predictor.predict(expected[name].rows);
    expect(labels.map(String)).toEqual(expected[name].labels);
    expect(numRows).toBe(expected[name].rows.length);
    probabilities.forEach((row, rowIndex) =>
      row.forEach((value, column) =>
        expect(value).toBeCloseTo(expected[name].probabilities![rowIndex][column], 4)
      )
    );
  });

  it.each(REGRESSORS)('reproduces %s values', async (name) => {
    const predictor = await CompactPredictor.create(fixture(`${name}.tmc`));
    const { labels, probabilities } = await predictor.predict(expected[name].rows);
    expect(probabilities).toEqual([]);
    labels.forEach((value, index) => expect(value).toBeCloseTo(expected[name].values![index], 3));
    expect(predictor.info.isClassifier).toBe(false);
  });
});

describe('CompactPredictor · contract', () => {
  it('returns integer classes as numbers', async () => {
    const predictor = await CompactPredictor.create(fixture('tree.tmc'));
    const { labels } = await predictor.predict([expected.tree.rows[0]]);
    expect(typeof labels[0]).toBe('number');
    expect(predictor.info.kind).toBe('tree_ensemble');
  });

  it('rejects bytes that are not a compact file or a newer layout', async () => {
    await expect(CompactPredictor.create(new Uint8Array([1, 2, 3, 4, 0, 0, 0, 0]))).rejects.toThrow(
      CompactFormatError
    );
    const bytes = fixture('regressor.tmc');
    const view = new DataView(bytes.buffer, bytes.byteOffset);
    const length = view.getUint32(4, true);
    const header = JSON.parse(String.fromCharCode(...bytes.subarray(8, 8 + length)));
    header.schema_version = SUPPORTED_COMPACT_SCHEMA + 1;
    const text = JSON.stringify(header).padEnd(length, ' ');
    const patched = Uint8Array.from(text, (char) => char.charCodeAt(0));
    const copy = new Uint8Array(bytes);
    copy.set(patched.subarray(0, length), 8);
    await expect(CompactPredictor.create(copy)).rejects.toThrow(/layout 2/);
  });

  it('decodes the header without TextDecoder, as on Hermes builds that lack it', async () => {
    const original = globalThis.TextDecoder;
    Object.defineProperty(globalThis, 'TextDecoder', { configurable: true, value: undefined });
    try {
      const predictor = await CompactPredictor.create(fixture('logreg_multi.tmc'));
      expect(predictor.info.numFeatures).toBe(5);
    } finally {
      Object.defineProperty(globalThis, 'TextDecoder', { configurable: true, value: original });
    }
  });

  it('validates the batch shape', async () => {
    const predictor = await CompactPredictor.create(fixture('regressor.tmc'));
    await expect(predictor.predict([])).rejects.toThrow(FeatureShapeError);
    await expect(predictor.predict([[1]])).rejects.toThrow(/expects/);
  });

  it('downloads a URL source and reports HTTP failures', async () => {
    const bytes = fixture('regressor.tmc');
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, arrayBuffer: async () => bytes.slice().buffer })
      .mockResolvedValueOnce({ ok: false, status: 404, statusText: 'Not Found' });
    const original = globalThis.fetch;
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    try {
      const predictor = await CompactPredictor.create('https://cdn.test/model.tmc');
      expect(predictor.info.kind).toBe('linear');
      await expect(CompactPredictor.create('https://cdn.test/missing.tmc')).rejects.toThrow(
        ModelFetchError
      );
    } finally {
      globalThis.fetch = original;
    }
  });
});
