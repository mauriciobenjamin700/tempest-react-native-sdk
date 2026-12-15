import { createElement, Fragment, type ReactNode } from 'react';
import { Text, View } from 'react-native';

import { hasTextChildren, renderTextChildren } from '@/shared/utils';

const wrap = (text: ReactNode) => createElement(Text, { testID: 'wrapped' }, text);

describe('hasTextChildren', () => {
  test.each([
    ['string', 'Olá'],
    ['number', 3],
    ['zero', 0],
    ['mixed array', ['Você tem ', 3, ' itens']],
    ['element + text', [createElement(View, { key: 'v' }), 'texto']],
    ['fragment with text', createElement(Fragment, null, 'Você tem ', 2)],
  ])('detects %s', (_name, children) => {
    expect(hasTextChildren(children as ReactNode)).toBe(true);
  });

  test.each([
    ['null', null],
    ['undefined', undefined],
    ['boolean', false],
    ['empty string', ''],
    ['element', createElement(View)],
    ['array of elements', [createElement(View, { key: 'a' }), null]],
  ])('ignores %s', (_name, children) => {
    expect(hasTextChildren(children as ReactNode)).toBe(false);
  });
});

describe('renderTextChildren', () => {
  test('wraps text-like children whole', () => {
    const children = ['Você tem ', 3, ' itens'];
    const out = renderTextChildren(children, wrap) as ReturnType<typeof wrap>;

    expect(out.props).toEqual({ testID: 'wrapped', children });
  });

  test('returns elements untouched', () => {
    const icon = createElement(View);

    expect(renderTextChildren(icon, wrap)).toBe(icon);
  });
});
