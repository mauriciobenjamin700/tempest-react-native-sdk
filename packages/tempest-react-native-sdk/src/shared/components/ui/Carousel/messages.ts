import type { MessageTable } from '../internal/messages';

/** Carousel strings, ported from the web SDK `CAROUSEL_MESSAGES`. */
export const CAROUSEL_MESSAGES: MessageTable<
  'previous' | 'next' | 'slides' | 'goTo' | 'position' | 'carousel'
> = {
  'pt-BR': {
    previous: 'Slide anterior',
    next: 'Próximo slide',
    slides: 'Slides',
    goTo: 'Ir para o slide {index}',
    position: '{index} de {count}',
    carousel: 'Carrossel',
  },
  en: {
    previous: 'Previous slide',
    next: 'Next slide',
    slides: 'Slides',
    goTo: 'Go to slide {index}',
    position: '{index} of {count}',
    carousel: 'Carousel',
  },
};
