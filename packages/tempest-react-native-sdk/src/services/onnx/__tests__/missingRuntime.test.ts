type VisionEntry = typeof import('../../../sdk/vision');
type TabularEntry = typeof import('../../../sdk/tabular');

/**
 * Load both entries against a binary without `onnxruntime-react-native`.
 *
 * @returns The freshly evaluated `/vision` and `/tabular` entries.
 */
function withoutRuntime(): { vision: VisionEntry; tabular: TabularEntry } {
  jest.resetModules();
  jest.doMock('onnxruntime-react-native', () => {
    throw new Error("Cannot find module 'onnxruntime-react-native'");
  });
  return {
    vision: require('../../../sdk/vision') as VisionEntry,
    tabular: require('../../../sdk/tabular') as TabularEntry,
  };
}

afterEach(() => {
  jest.dontMock('onnxruntime-react-native');
});

describe('missing ONNX runtime contract', () => {
  it('rejects a vision task with the module ModelLoadError, still matching OrtRuntimeUnavailableError', async () => {
    const { vision } = withoutRuntime();
    const error = await vision.Classifier.create(new Uint8Array(1)).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(vision.ModelLoadError);
    expect(error).toBeInstanceOf(vision.OrtVisionError);
    expect(error).toBeInstanceOf(vision.OrtRuntimeUnavailableError);
    expect((error as Error).name).toBe('ModelLoadError');
    expect((error as Error).message).toMatch(/npx expo install onnxruntime-react-native/);
  });

  it('rejects a tabular predictor the same way', async () => {
    const { tabular } = withoutRuntime();
    const error = await tabular.TabularPredictor.create(new Uint8Array(1)).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(tabular.ModelLoadError);
    expect(error).toBeInstanceOf(tabular.OrtRuntimeUnavailableError);
    expect((error as Error).name).toBe('ModelLoadError');
  });

  it('shares one OrtRuntimeUnavailableError between both entries', () => {
    const { vision, tabular } = withoutRuntime();
    expect(vision.OrtRuntimeUnavailableError).toBe(tabular.OrtRuntimeUnavailableError);
  });

  it('does not match load failures with another cause', () => {
    const { vision, tabular } = withoutRuntime();
    expect(new vision.ModelLoadError('corrupt')).not.toBeInstanceOf(
      vision.OrtRuntimeUnavailableError,
    );
    expect(
      new tabular.ModelLoadError('corrupt', { cause: new Error('bad bytes') }),
    ).not.toBeInstanceOf(tabular.OrtRuntimeUnavailableError);
    expect(null).not.toBeInstanceOf(vision.OrtRuntimeUnavailableError);
    expect(new vision.OrtRuntimeUnavailableError('direct')).toBeInstanceOf(
      vision.OrtRuntimeUnavailableError,
    );
  });
});
