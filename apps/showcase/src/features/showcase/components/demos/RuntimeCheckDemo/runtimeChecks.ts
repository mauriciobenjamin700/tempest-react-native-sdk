import { ModelLoadError as TabularModelLoadError } from 'tempest-react-native-sdk/tabular';
import {
  isOrtRuntimeAvailable,
  ModelLoadError as VisionModelLoadError,
  OrtRuntimeUnavailableError,
  OrtSession,
} from 'tempest-react-native-sdk/vision';

export type CheckResult = {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
};

export type EngineName = 'Hermes' | 'outro';

function formatError(error: unknown): string {
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}

function runCheck(
  id: string,
  label: string,
  check: () => { passed: boolean; detail: string }
): CheckResult {
  try {
    const { passed, detail } = check();
    return { id, label, passed, detail };
  } catch (error) {
    return { id, label, passed: false, detail: formatError(error) };
  }
}

/**
 * Detects whether the current JavaScript engine exposes `HermesInternal`.
 *
 * @returns `'Hermes'` when running on Hermes, otherwise `'outro'`.
 */
export function detectEngine(): EngineName {
  return 'HermesInternal' in globalThis ? 'Hermes' : 'outro';
}

/**
 * Runs pure synchronous `instanceof OrtRuntimeUnavailableError` checks using
 * only `/vision` and `/tabular` error classes. Never loads `onnxruntime-react-native`.
 *
 * @returns Ordered list of check results.
 */
export function runInstanceofChecks(): CheckResult[] {
  return [
    runCheck('direct', 'Erro direto é reconhecido', () => {
      const error = new OrtRuntimeUnavailableError('x');
      const passed = error instanceof OrtRuntimeUnavailableError;
      return {
        passed,
        detail: passed
          ? 'OrtRuntimeUnavailableError direto casou'
          : 'OrtRuntimeUnavailableError direto não casou',
      };
    }),
    runCheck('vision', 'Embrulhado no ModelLoadError do /vision', () => {
      const cause = new OrtRuntimeUnavailableError('x');
      const wrapped = new VisionModelLoadError('x', { cause });
      const matchesUnavailable = wrapped instanceof OrtRuntimeUnavailableError;
      const matchesModelLoad = wrapped instanceof VisionModelLoadError;
      const passed = matchesUnavailable && matchesModelLoad;
      return {
        passed,
        detail: passed
          ? 'Casou com OrtRuntimeUnavailableError e ModelLoadError'
          : `unavailable=${String(matchesUnavailable)}, modelLoad=${String(matchesModelLoad)}`,
      };
    }),
    runCheck('tabular', 'Embrulhado no ModelLoadError do /tabular', () => {
      const cause = new OrtRuntimeUnavailableError('x');
      const wrapped = new TabularModelLoadError('x', { cause });
      const matchesUnavailable = wrapped instanceof OrtRuntimeUnavailableError;
      const matchesModelLoad = wrapped instanceof TabularModelLoadError;
      const passed = matchesUnavailable && matchesModelLoad;
      return {
        passed,
        detail: passed
          ? 'Casou com OrtRuntimeUnavailableError e ModelLoadError'
          : `unavailable=${String(matchesUnavailable)}, modelLoad=${String(matchesModelLoad)}`,
      };
    }),
    runCheck('cause', 'O cause é preservado', () => {
      const cause = new OrtRuntimeUnavailableError('x');
      const wrappedVision = new VisionModelLoadError('x', { cause });
      const wrappedTabular = new TabularModelLoadError('x', { cause });
      const passed = wrappedVision.cause === cause && wrappedTabular.cause === cause;
      return {
        passed,
        detail: passed
          ? 'wrapped.cause mantém a mesma instância'
          : `visionSame=${String(wrappedVision.cause === cause)}, tabularSame=${String(wrappedTabular.cause === cause)}`,
      };
    }),
    runCheck('other', 'Outro erro não é confundido', () => {
      const visionEmpty = new VisionModelLoadError('x') instanceof OrtRuntimeUnavailableError;
      const visionOther =
        new VisionModelLoadError('x', { cause: new Error('y') }) instanceof
        OrtRuntimeUnavailableError;
      const tabularEmpty = new TabularModelLoadError('x') instanceof OrtRuntimeUnavailableError;
      const tabularOther =
        new TabularModelLoadError('x', { cause: new Error('y') }) instanceof
        OrtRuntimeUnavailableError;
      const passed = !visionEmpty && !visionOther && !tabularEmpty && !tabularOther;
      return {
        passed,
        detail: passed
          ? 'ModelLoadError sem cause ou com outro cause não casou'
          : `visionEmpty=${String(visionEmpty)}, visionOther=${String(visionOther)}, tabularEmpty=${String(tabularEmpty)}, tabularOther=${String(tabularOther)}`,
      };
    }),
  ];
}

/**
 * Attempts a real `OrtSession.create(new Uint8Array([0]))` call to verify how
 * the current binary reports a missing runtime or invalid model. Never rejects.
 *
 * @returns The `real-load` check result.
 */
export async function checkRealLoad(): Promise<CheckResult> {
  const id = 'real-load';
  const label = 'Carregamento real do ONNX';
  try {
    await OrtSession.create(new Uint8Array([0]));
    return {
      id,
      label,
      passed: false,
      detail: 'Promessa resolveu inesperadamente',
    };
  } catch (error) {
    const isModelLoad = error instanceof VisionModelLoadError;
    const isOrtUnavailable = error instanceof OrtRuntimeUnavailableError;
    if (isModelLoad && isOrtUnavailable) {
      return { id, label, passed: true, detail: 'ONNX ausente, erro reconhecido' };
    }
    if (isModelLoad) {
      if (isOrtRuntimeAvailable()) {
        return { id, label, passed: true, detail: 'ONNX presente, modelo inválido recusado' };
      }
      return { id, label, passed: false, detail: formatError(error) };
    }
    return { id, label, passed: false, detail: formatError(error) };
  }
}
