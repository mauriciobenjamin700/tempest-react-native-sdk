import { Text, View } from 'react-native';

import { isTextLike, renderTextChildren, textOf } from '@/shared/utils';

const wrap = (text: React.ReactNode) => <Text testID="wrapped">{text}</Text>;

describe('renderTextChildren', () => {
  test('wraps strings, numbers and arrays mixing them', () => {
    expect(isTextLike('a')).toBe(true);
    expect(isTextLike(0)).toBe(true);
    expect(isTextLike(['Você tem ', 3, ' itens'])).toBe(true);
    expect(isTextLike([[<View key="v" />, 'x']])).toBe(true);
    expect((renderTextChildren(2024, wrap) as React.ReactElement).type).toBe(Text);
  });

  test('returns elements, empty values and element-only arrays as they are', () => {
    const element = <View />;
    const elements = [<View key="a" />, null, false];
    expect(renderTextChildren(element, wrap)).toBe(element);
    expect(renderTextChildren(elements, wrap)).toBe(elements);
    expect(renderTextChildren(null, wrap)).toBeNull();
    expect(isTextLike(true)).toBe(false);
  });

  test('textOf flattens text-like content and gives up on elements', () => {
    expect(textOf(2024)).toBe('2024');
    expect(textOf(['Você tem ', 3, null, ' itens'])).toBe('Você tem 3 itens');
    expect(textOf(['a', <View key="v" />])).toBeUndefined();
    expect(textOf(<Text>a</Text>)).toBeUndefined();
  });
});
