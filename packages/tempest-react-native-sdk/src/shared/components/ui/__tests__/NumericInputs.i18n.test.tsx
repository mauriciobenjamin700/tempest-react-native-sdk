import { render, renderHook, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { RangeSlider, type RangeSliderProps } from '../RangeSlider';
import { useOptionLabels } from '../Select/useOptionLabels';
import { StepperInput, type StepperInputProps } from '../StepperInput';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));
jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: (config: unknown) => config,
  useTapGesture: (config: unknown) => config,
  useExclusiveGestures: (...gestures: unknown[]) => gestures,
  GestureDetector: ({ children }: { children: unknown }) => children,
}));

const stepper = (props: Partial<StepperInputProps> = {}) => (
  <StepperInput value={1} onChange={jest.fn()} max={5} {...props} />
);
const range = (props: Partial<RangeSliderProps> = {}) => (
  <RangeSlider value={[20, 80]} onChange={jest.fn()} {...props} />
);

describe('StepperInput i18n', () => {
  it('speaks pt-BR with no provider', async () => {
    await render(stepper());
    expect(screen.getByRole('button', { name: 'Diminuir' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Aumentar' })).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', stepper()));
    expect(screen.getByRole('button', { name: 'Decrease' })).toBeTruthy();
  });

  it('lets the app catalog override the tempest key', async () => {
    await render(withLocale('es', stepper(), { es: { 'tempest.stepper.increment': 'Aumentar uno' } }));
    expect(screen.getByRole('button', { name: 'Aumentar uno' })).toBeTruthy();
  });

  it('gives the locale prop and the labels prop precedence', async () => {
    await render(withLocale('pt-BR', stepper({ locale: 'en' })));
    expect(screen.getByRole('button', { name: 'Increase' })).toBeTruthy();
    await render(withLocale('en', stepper({ labels: { increment: 'Mais' } })));
    expect(screen.getByRole('button', { name: 'Mais' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Decrease' })).toBeTruthy();
  });
});

describe('RangeSlider i18n', () => {
  it('speaks pt-BR with no provider', async () => {
    await render(range({ label: 'Preço' }));
    expect(screen.getByRole('adjustable', { name: 'Preço (mínimo)' })).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', range()));
    expect(screen.getByRole('adjustable', { name: 'Minimum' })).toBeTruthy();
    expect(screen.getByRole('adjustable', { name: 'Maximum' })).toBeTruthy();
  });

  it('lets the app catalog override the tempest key', async () => {
    await render(withLocale('es', range({ label: 'Precio' }), { es: { 'tempest.rangeSlider.namedMax': '{name} (máx.)' } }));
    expect(screen.getByRole('adjustable', { name: 'Precio (máx.)' })).toBeTruthy();
  });

  it('gives the locale prop precedence over the provider', async () => {
    await render(withLocale('pt-BR', range({ locale: 'en', label: 'Price' })));
    expect(screen.getByRole('adjustable', { name: 'Price (minimum)' })).toBeTruthy();
  });
});

describe('useOptionLabels i18n', () => {
  const wrap = (locale: string, messages = {}) =>
    function Wrapper({ children }: { children: ReactNode }) {
      return withLocale(locale, children, messages);
    };

  it('returns pt-BR with no provider and English under an en provider', async () => {
    const pt = await renderHook(() => useOptionLabels());
    expect(pt.result.current).toEqual({ all: 'Todos', empty: '— Não definido —' });
    const en = await renderHook(() => useOptionLabels(), { wrapper: wrap('en') });
    expect(en.result.current).toEqual({ all: 'All', empty: '— Not set —' });
  });

  it('reads the app catalog, and the locale argument wins over the provider', async () => {
    const es = await renderHook(() => useOptionLabels(), {
      wrapper: wrap('es', { es: { 'tempest.select.all': 'Todas' } }),
    });
    expect(es.result.current.all).toBe('Todas');
    const forced = await renderHook(() => useOptionLabels('en'), { wrapper: wrap('pt-BR') });
    expect(forced.result.current.all).toBe('All');
  });
});
