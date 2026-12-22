import type { MessageTable } from '../tempestLocale';

/** `Carousel` defaults, ported from the web SDK; `label` (the region name) is a native addition. */
export const CAROUSEL_MESSAGES = {
  'pt-BR': {
    'tempest.carousel.previous': 'Slide anterior',
    'tempest.carousel.next': 'Próximo slide',
    'tempest.carousel.slides': 'Slides',
    'tempest.carousel.goTo': 'Ir para o slide {index}',
    'tempest.carousel.position': '{index} de {count}',
    'tempest.carousel.label': 'Carrossel',
  },
  en: {
    'tempest.carousel.previous': 'Previous slide',
    'tempest.carousel.next': 'Next slide',
    'tempest.carousel.slides': 'Slides',
    'tempest.carousel.goTo': 'Go to slide {index}',
    'tempest.carousel.position': '{index} of {count}',
    'tempest.carousel.label': 'Carousel',
  },
} as const satisfies MessageTable<string>;
