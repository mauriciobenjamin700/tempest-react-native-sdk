import { useCallback, useEffect, useRef, useState } from 'react';

import { useOptionalI18n } from '../i18n/i18nContext';

/** ViaCEP address payload. */
export interface ViaCEPResult {
  cep: string;
  logradouro: string;
  complemento: string;
  bairro: string;
  localidade: string;
  uf: string;
  ibge?: string;
  gia?: string;
  ddd?: string;
  siafi?: string;
}

/** Why a lookup failed. */
export type ViaCEPErrorCode = 'invalid' | 'not-found' | 'unavailable';

/** Options of `useViaCEP`. */
export interface UseViaCEPOptions {
  /** Override the message of each error code. */
  messages?: Partial<Record<ViaCEPErrorCode, string>>;
}

/** What `useViaCEP` returns. */
export interface UseViaCEPResult {
  loading: boolean;
  error: string | null;
  errorCode: ViaCEPErrorCode | null;
  data: ViaCEPResult | null;
  lookup: (cep: string) => Promise<ViaCEPResult | null>;
  reset: () => void;
}

/** Built-in messages, by locale prefix. */
export const VIACEP_MESSAGES: Record<'pt' | 'en', Record<ViaCEPErrorCode, string>> = {
  pt: {
    invalid: 'CEP inválido.',
    'not-found': 'CEP não encontrado.',
    unavailable: 'Serviço de CEP indisponível. Tente novamente.',
  },
  en: {
    invalid: 'Invalid CEP.',
    'not-found': 'CEP not found.',
    unavailable: 'The CEP service is unavailable. Try again.',
  },
};

/**
 * Looks up a Brazilian CEP on ViaCEP. A new lookup aborts the previous one,
 * and unmounting aborts the pending request. Messages follow the active
 * `I18nProvider` locale (`pt*` -> Portuguese, anything else -> English;
 * Portuguese without a provider). Every failed lookup (`invalid`, `not-found`,
 * `unavailable`) clears `data`, so a form never keeps the address of a
 * previous CEP next to an error.
 *
 * @param options - Message overrides.
 * @returns State plus `lookup` and `reset`.
 */
export function useViaCEP(options: UseViaCEPOptions = {}): UseViaCEPResult {
  const { messages } = options;
  const i18n = useOptionalI18n();
  const [loading, setLoading] = useState(false);
  const [errorCode, setErrorCode] = useState<ViaCEPErrorCode | null>(null);
  const [data, setData] = useState<ViaCEPResult | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const lookup = useCallback(async (cep: string): Promise<ViaCEPResult | null> => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const digits = cep.replace(/\D/g, '');
    if (digits.length !== 8) {
      setLoading(false);
      setErrorCode('invalid');
      setData(null);
      return null;
    }
    setLoading(true);
    setErrorCode(null);
    let code: ViaCEPErrorCode | null = null;
    let result: ViaCEPResult | null = null;
    try {
      const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`, { signal: controller.signal });
      if (!response.ok) {
        code = 'unavailable';
      } else {
        const json = (await response.json()) as ViaCEPResult & { erro?: unknown };
        if (json.erro === true || json.erro === 'true') code = 'not-found';
        else result = json;
      }
    } catch {
      code = 'unavailable';
    }
    if (controller.signal.aborted) return null;
    controllerRef.current = null;
    setErrorCode(code);
    setData(result);
    setLoading(false);
    return result;
  }, []);

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setLoading(false);
    setErrorCode(null);
    setData(null);
  }, []);

  const table = !i18n || i18n.locale.toLowerCase().startsWith('pt') ? VIACEP_MESSAGES.pt : VIACEP_MESSAGES.en;
  return {
    loading,
    error: errorCode ? (messages?.[errorCode] ?? table[errorCode]) : null,
    errorCode,
    data,
    lookup,
    reset,
  };
}
