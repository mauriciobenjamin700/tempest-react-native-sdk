import { render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { isTextLike, renderTextChildren, textOf } from '../renderTextChildren';

function Host({ children, wrapFn }: { children?: ReactNode; wrapFn?: boolean }) {
  return (
    <View testID="host">
      {renderTextChildren(
        children,
        wrapFn ? (text) => <Text testID="wrapped">{text}</Text> : { color: 'red' }
      )}
    </View>
  );
}

describe('renderTextChildren', () => {
  test('wraps interpolated text in a single Text', async () => {
    const count = 3;
    await render(<Host>Você tem {count} itens</Host>);
    expect(screen.getByText('Você tem 3 itens')).toBeTruthy();
  });

  test('uses the wrap function when one is given', async () => {
    await render(<Host wrapFn>{2024}</Host>);
    expect(screen.getByTestId('wrapped').props.children).toBe('2024');
  });

  test('keeps elements raw and wraps each text run around them', async () => {
    await render(
      <Host wrapFn>
        <View testID="icon" /> Negrito {1}
      </Host>
    );
    expect(screen.getByTestId('icon')).toBeTruthy();
    expect(screen.getByTestId('wrapped').props.children).toBe(' Negrito 1');
  });

  test('returns element-only children untouched', async () => {
    const element = <View testID="only" />;
    expect(renderTextChildren(element, {})).toBe(element);
  });

  test('returns null for empty content, including empty strings', async () => {
    expect(renderTextChildren(null)).toBeNull();
    expect(renderTextChildren([false, undefined, ''])).toBeNull();
  });

  test('does not repeat keys when a fragment sits next to elements', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await render(
      <Host>
        <View testID="a" />
        <>
          <View testID="b" />
          texto
        </>
      </Host>
    );
    expect(screen.getByTestId('a')).toBeTruthy();
    expect(screen.getByTestId('b')).toBeTruthy();
    expect(screen.getByText('texto')).toBeTruthy();
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe('isTextLike and textOf', () => {
  test('detect text inside arrays and fragments', async () => {
    expect(isTextLike(['a', 1])).toBe(true);
    expect(isTextLike(<>{'x'}</>)).toBe(true);
    expect(isTextLike(<View />)).toBe(false);
    expect(isTextLike('')).toBe(false);
  });

  test('textOf joins text-only content and refuses elements', async () => {
    expect(textOf(['Olá ', 2])).toBe('Olá 2');
    expect(textOf([<View key="v" />, 'x'])).toBeUndefined();
    expect(textOf(null)).toBeUndefined();
  });
});
