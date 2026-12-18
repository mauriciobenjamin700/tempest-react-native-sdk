import { fireEvent, render, screen } from '@testing-library/react-native';
import { Platform, Pressable, type PressableProps, StyleSheet, Text } from 'react-native';

import { Tooltip, type TooltipPlacement } from '../Tooltip';
import { TOOLTIP_MAX_WIDTH } from '../Tooltip/styles.module';

async function openTooltip(placement: TooltipPlacement) {
  await render(
    <Tooltip content="Um texto de dica bem mais largo que o gatilho" placement={placement}>
      <Pressable>
        <Text>i</Text>
      </Pressable>
    </Tooltip>
  );
  await fireEvent(screen.getByText('i'), 'longPress');
  const railNode = screen.getByTestId('tooltip-rail');
  const bubbleNode = railNode.children[0];
  if (typeof bubbleNode === 'string') throw new Error('bubble missing');
  expect(bubbleNode.props.role).toBe('tooltip');
  const rail = StyleSheet.flatten(railNode.props.style);
  const bubble = StyleSheet.flatten(bubbleNode.props.style);
  const wrapper = StyleSheet.flatten(railNode.parent?.props.style);
  return { rail, bubble, wrapper };
}

describe('Tooltip placement', () => {
  test.each(['top', 'bottom'] as const)(
    'centers a %s bubble on the trigger in a rail wider than the trigger',
    async (placement) => {
      const { rail, bubble } = await openTooltip(placement);
      expect(rail.position).toBe('absolute');
      expect(rail.left).toBe('50%');
      expect(rail.width).toBe(TOOLTIP_MAX_WIDTH * 2);
      expect(rail.marginLeft).toBe(-TOOLTIP_MAX_WIDTH);
      expect(rail.alignItems).toBe('center');
      expect(bubble.maxWidth).toBe(TOOLTIP_MAX_WIDTH);
      expect(bubble.position).toBeUndefined();
    }
  );

  test.each([
    ['left', 'flex-end'],
    ['right', 'flex-start'],
  ] as const)('centers a %s bubble vertically and lets it grow to its max width', async (placement, align) => {
    const { rail } = await openTooltip(placement);
    expect(rail.top).toBe('50%');
    expect(rail.width).toBe(TOOLTIP_MAX_WIDTH);
    expect(rail.justifyContent).toBe('center');
    expect(rail.alignItems).toBe(align);
  });

  test('raises the trigger wrapper while open so later siblings do not cover the bubble', async () => {
    const { wrapper } = await openTooltip('top');
    expect(wrapper.zIndex).toBeGreaterThan(0);
  });
});

describe('Tooltip on web', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  test('does not inject long-press handlers that would swallow the child press', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const received: PressableProps[] = [];
    function Probe(props: PressableProps) {
      received.push(props);
      return (
        <Pressable {...props}>
          <Text>Alvo</Text>
        </Pressable>
      );
    }
    await render(
      <Tooltip content="Dica">
        <Probe />
      </Tooltip>
    );
    const props = received[received.length - 1];
    expect(props.onHoverIn).toBeDefined();
    expect(props.onLongPress).toBeUndefined();
    expect(props.onPressOut).toBeUndefined();
  });
});
