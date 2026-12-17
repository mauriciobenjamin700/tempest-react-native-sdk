/** Labels of a {@link Tour}, per locale. */
export type TourStrings = {
  next: string;
  back: string;
  finish: string;
  skip: string;
  close: string;
  /** `{current}` and `{total}` filled with the step number and the step count. */
  progress: string;
};

/** Both label tables, ported from tempest-react-sdk's `TOUR_STRINGS`. */
export const TOUR_STRINGS: Readonly<Record<'pt-BR' | 'en', TourStrings>> = {
  'pt-BR': {
    next: 'Próximo',
    back: 'Voltar',
    finish: 'Concluir',
    skip: 'Pular',
    close: 'Fechar tour',
    progress: 'Passo {current} de {total}',
  },
  en: {
    next: 'Next',
    back: 'Back',
    finish: 'Done',
    skip: 'Skip',
    close: 'Close tour',
    progress: 'Step {current} of {total}',
  },
};

/** Fills `{name}` placeholders of a label. */
export function fillTourText(template: string, values: Record<string, number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}
