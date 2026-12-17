import { renderHook } from '@testing-library/react-native';

import { foldText } from '../internal/picker/foldText';
import {
  ALL_OPTION_VALUE,
  toOptions,
  withAllOption,
  withEmptyOption,
} from '../Select/options';
import { useOptionLabels } from '../Select/useOptionLabels';

describe('option helpers', () => {
  test('toOptions keeps Map order and stringifies keys', () => {
    const humor = new Map([
      [5, 'Ótimo'],
      [3, 'Ok'],
      [1, 'Ruim'],
    ]);
    expect(toOptions(humor)).toEqual([
      { value: '5', label: 'Ótimo' },
      { value: '3', label: 'Ok' },
      { value: '1', label: 'Ruim' },
    ]);
    expect(toOptions({ active: 'Ativo', paused: 'Pausado' })[1]).toEqual({
      value: 'paused',
      label: 'Pausado',
    });
  });

  test('withAllOption and withEmptyOption prepend without mutating', () => {
    const base = [{ value: 'a', label: 'A' }];
    expect(withAllOption(base)).toEqual([{ value: ALL_OPTION_VALUE, label: 'Todos' }, ...base]);
    expect(withEmptyOption(base, 'Particular')[0]).toEqual({ value: '', label: 'Particular' });
    expect(base).toHaveLength(1);
  });

  test('useOptionLabels returns stable PT-BR labels', async () => {
    const { result, rerender } = await renderHook(() => useOptionLabels());
    const first = result.current;
    expect(first).toEqual({ all: 'Todos', empty: '— Não definido —' });
    await rerender({});
    expect(result.current).toBe(first);
  });

  test('foldText drops accents and case', () => {
    expect(foldText('São Paulo')).toBe('sao paulo');
    expect(foldText('Ação')).toBe('acao');
  });
});
