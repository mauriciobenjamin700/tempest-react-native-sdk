import { act, render } from '@testing-library/react-native';
import { Dimensions, Text, View } from 'react-native';

import { ConditionalWrapper } from '../ConditionalWrapper';
import { For } from '../For';
import { Hide, Show } from '../Responsive';
import { breakpointForWidth, pickResponsive } from '../internal/breakpoints';

async function setWindowWidth(width: number): Promise<void> {
  const metrics = { width, height: 800, scale: 1, fontScale: 1 };
  await act(async () => {
    Dimensions.set({ window: metrics, screen: metrics });
  });
}

describe('Logic helpers', () => {
  afterEach(async () => {
    await setWindowWidth(390);
  });

  describe('ConditionalWrapper', () => {
    test('wraps children only when the condition holds', async () => {
      const wrapper = (children: React.ReactNode) => <View testID="wrap">{children}</View>;
      const { getByTestId, queryByTestId, rerender } = await render(
        <ConditionalWrapper condition wrapper={wrapper}>
          <Text>conteúdo</Text>
        </ConditionalWrapper>
      );
      expect(getByTestId('wrap')).toHaveTextContent('conteúdo');

      await rerender(
        <ConditionalWrapper condition={false} wrapper={wrapper}>
          <Text>conteúdo</Text>
        </ConditionalWrapper>
      );
      expect(queryByTestId('wrap')).toBeNull();
    });
  });

  describe('For', () => {
    test('renders one entry per item with its index', async () => {
      const { getByText } = await render(
        <For each={['a', 'b']}>{(item, index) => <Text>{`${index}:${item}`}</Text>}</For>
      );
      expect(getByText('0:a')).toBeTruthy();
      expect(getByText('1:b')).toBeTruthy();
    });

    test('renders the fallback when the list is empty', async () => {
      const { getByText } = await render(
        <For each={[] as string[]} fallback={<Text>vazio</Text>}>
          {(item) => <Text>{item}</Text>}
        </For>
      );
      expect(getByText('vazio')).toBeTruthy();
    });
  });

  describe('Show / Hide', () => {
    test('follow the window width with the web breakpoints', async () => {
      await setWindowWidth(390);
      const { queryByText } = await render(
        <>
          <Show above="md">
            <Text>desktop</Text>
          </Show>
          <Hide above="md">
            <Text>mobile</Text>
          </Hide>
          <Show only={['lg', 'xl']}>
            <Text>lg-xl</Text>
          </Show>
        </>
      );
      expect(queryByText('desktop')).toBeNull();
      expect(queryByText('mobile')).toBeTruthy();

      await setWindowWidth(1100);
      expect(queryByText('desktop')).toBeTruthy();
      expect(queryByText('mobile')).toBeNull();
      expect(queryByText('lg-xl')).toBeTruthy();
    });

    test('breakpointForWidth and pickResponsive match the web SDK', () => {
      expect(breakpointForWidth(300)).toBe('xs');
      expect(breakpointForWidth(768)).toBe('md');
      expect(breakpointForWidth(1600)).toBe('2xl');
      expect(pickResponsive({ mobile: 1, desktop: 3 }, 'tablet')).toBe(1);
      expect(pickResponsive({ tablet: 2 }, 'desktop')).toBe(2);
      expect(pickResponsive(4, 'mobile')).toBe(4);
    });
  });
});
