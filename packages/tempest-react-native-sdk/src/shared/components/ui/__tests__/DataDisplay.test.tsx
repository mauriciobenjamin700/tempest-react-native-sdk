import { act, fireEvent, render } from '@testing-library/react-native';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { Accordion } from '../Accordion';
import { Collapsible } from '../Collapsible';
import { Money } from '../Money';
import { RatingStars } from '../RatingStars';
import { RelativeTime } from '../RelativeTime';
import { SectionHeader } from '../SectionHeader';
import { Stat } from '../Stat';
import { TruncateText } from '../TruncateText';
import { formatRelativeTime } from '../RelativeTime/format';

const items = [
  { id: 'a', title: 'A', children: <Text>panel-a</Text> },
  { id: 'b', title: 'B', children: <Text>panel-b</Text> },
];

const flat = (node: { props: Record<string, unknown> }) =>
  (StyleSheet.flatten(node.props.style as never) ?? {}) as Record<string, unknown>;

describe('Data display primitives', () => {
  describe('Accordion', () => {
    test('opens one panel at a time in single mode', async () => {
      const { getByRole, getByText, queryByText } = await render(<Accordion items={items} />);

      expect(queryByText('panel-a')).toBeNull();
      await fireEvent.press(getByRole('button', { name: 'A' }));
      expect(getByText('panel-a')).toBeTruthy();
      expect(getByRole('button', { name: 'A' }).props.accessibilityState.expanded).toBe(true);

      await fireEvent.press(getByRole('button', { name: 'B' }));
      expect(queryByText('panel-a')).toBeNull();
      expect(getByText('panel-b')).toBeTruthy();
    });

    test('multiple mode keeps several panels open and closes only the pressed one', async () => {
      const { getByRole, getByText, queryByText } = await render(
        <Accordion items={items} multiple defaultValue={['a', 'b']} />
      );

      expect(getByText('panel-a')).toBeTruthy();
      await fireEvent.press(getByRole('button', { name: 'A' }));
      expect(queryByText('panel-a')).toBeNull();
      expect(getByText('panel-b')).toBeTruthy();
    });

    test('controlled value only changes through onChange', async () => {
      const onChange = jest.fn();
      const { getByRole, getByText, queryByText, rerender } = await render(
        <Accordion items={items} value={['a']} onChange={onChange} />
      );

      expect(getByText('panel-a')).toBeTruthy();
      await fireEvent.press(getByRole('button', { name: 'A' }));
      expect(onChange).toHaveBeenCalledWith([]);
      expect(getByText('panel-a')).toBeTruthy();

      await rerender(<Accordion items={items} value={[]} onChange={onChange} />);
      expect(queryByText('panel-a')).toBeNull();
    });

    test('disabled item does not toggle and exposes disabled state', async () => {
      const onChange = jest.fn();
      const { getByRole, queryByText } = await render(
        <Accordion
          onChange={onChange}
          items={[
            {
              id: 'x',
              title: 'X',
              children: <Text>panel-x</Text>,
              disabled: true,
            },
          ]}
        />
      );

      const trigger = getByRole('button', { name: 'X' });
      expect(trigger.props.accessibilityState.disabled).toBe(true);
      await fireEvent.press(trigger);
      expect(onChange).not.toHaveBeenCalled();
      expect(queryByText('panel-x')).toBeNull();
    });
    test('wraps number and mixed text titles in a Text and names the trigger', async () => {
      const { getByRole, getByText } = await render(
        <Accordion
          items={[
            { id: 'y', title: 2024, children: <Text>panel-y</Text> },
            { id: 'z', title: ['Você tem ', 3, ' itens'], children: <Text>panel-z</Text> },
          ]}
        />
      );

      expect(getByRole('button', { name: '2024' })).toBeTruthy();
      expect(getByText('2024').type).toBe('Text');
      expect(getByRole('button', { name: 'Você tem 3 itens' })).toBeTruthy();
    });
    test('has no separator after the last item and no nested panel border', async () => {
      const { getByTestId, getByText } = await render(
        <Accordion testID="acc" items={items} defaultValue={['a']} />
      );
      type Styled = { props: Record<string, unknown> };
      const rows = getByTestId('acc').children as unknown as Styled[];
      const border = (node: Styled) =>
        StyleSheet.flatten(node.props.style as never) as Record<string, unknown>;

      expect(border(rows[0]).borderBottomWidth).toBeGreaterThan(0);
      expect(border(rows[rows.length - 1]).borderBottomWidth).toBe(0);
      const panel = getByText('panel-a').parent as unknown as Styled;
      expect(border(panel).borderWidth).toBe(0);
    });

    test('wraps text panel content in a Text', async () => {
      const n = 3;
      const { getByText } = await render(
        <Accordion
          multiple
          defaultValue={['a', 'b']}
          items={[
            { id: 'a', title: 'A', children: 'Resposta' },
            { id: 'b', title: 'B', children: <>Restam {n} itens</> },
          ]}
        />
      );
      expect(getByText('Resposta').type).toBe('Text');
      expect(getByText('Restam 3 itens').type).toBe('Text');
    });

    test('Collapsible wraps a text icon and lets a long title shrink', async () => {
      const { getByText } = await render(<Collapsible title="Título" icon="+" />);
      expect(getByText('+').type).toBe('Text');
      expect(flat(getByText('Título')).flexShrink).toBe(1);
    });
  });

  describe('SectionHeader', () => {
    test('renders every slot and marks the title as header', async () => {
      const { getByRole, getByText } = await render(
        <SectionHeader
          eyebrow="Soluções"
          title="O que fazemos"
          description="Descrição"
          actions={<Text>Ação</Text>}
          level={1}
          id="heading-id"
        />
      );

      const heading = getByRole('header', { name: 'O que fazemos' });
      expect(heading.props['aria-level']).toBe(1);
      expect(heading.props.nativeID).toBe('heading-id');
      expect(getByText('Soluções')).toBeTruthy();
      expect(getByText('Descrição')).toBeTruthy();
      expect(getByText('Ação')).toBeTruthy();
    });

    test('renders element slots as they are and wraps text-like ones', async () => {
      const { getByTestId, getByText } = await render(
        <SectionHeader
          eyebrow={<View testID="badge" />}
          title="T"
          description={['Você tem ', 3, ' itens']}
        />
      );

      expect(getByTestId('badge').parent?.type).not.toBe('Text');
      expect(getByText('Você tem 3 itens').type).toBe('Text');
    });

    test('renders nothing when all slots are empty and centers on align="center"', async () => {
      const empty = await render(<SectionHeader testID="empty" />);
      expect(empty.queryByTestId('empty')).toBeNull();

      const centered = await render(<SectionHeader testID="hdr" title="T" align="center" />);
      expect(StyleSheet.flatten(centered.getByTestId('hdr').props.style).alignItems).toBe('center');
    });

    test('wraps text actions in a Text', async () => {
      const { getByText } = await render(<SectionHeader title="T" actions="Ver tudo" />);
      expect(getByText('Ver tudo').type).toBe('Text');
    });
  });

  describe('Stat', () => {
    const colorOf = (node: { props: Record<string, unknown> }) =>
      StyleSheet.flatten(node.props.style as never).color;

    test('infers trend from the delta sign and paints by higherIsBetter', async () => {
      const { getByText, rerender } = await render(
        <Stat label="Receita" value="R$ 12.345" delta="+12%" hint="vs. mês anterior" />
      );

      expect(getByText('Receita')).toBeTruthy();
      expect(getByText('R$ 12.345')).toBeTruthy();
      expect(getByText('vs. mês anterior')).toBeTruthy();
      expect(colorOf(getByText('+12%'))).toBe(lightTheme.colors.success);

      await rerender(<Stat label="Faltas" value="7%" delta="+1 p.p." higherIsBetter={false} />);
      expect(colorOf(getByText('+1 p.p.'))).toBe(lightTheme.colors.danger);

      await rerender(<Stat label="X" value="1" delta="0" trend="flat" />);
      expect(colorOf(getByText('0'))).toBe(lightTheme.colors.textSecondary);

      await rerender(<Stat label="X" value="1" delta="-3%" />);
      expect(colorOf(getByText('-3%'))).toBe(lightTheme.colors.danger);
    });
    test('wraps mixed text values in a Text', async () => {
      const { getByText } = await render(<Stat label="Total" value={['R$ ', 12]} />);
      expect(getByText('R$ 12').type).toBe('Text');
    });

    test('wraps a text icon and lets the label shrink beside it', async () => {
      const { getByText } = await render(<Stat label="Receita" value="1" icon="💰" />);
      expect(getByText('💰').type).toBe('Text');
      expect(flat(getByText('Receita')).flexShrink).toBe(1);
    });
  });

  describe('Money', () => {
    test('formats cents as BRL by default and honors currency/locale', async () => {
      const { getByTestId, rerender } = await render(<Money testID="m" cents={1990} />);
      const text = (getByTestId('m').props.children as string).replace(/\s/g, ' ');
      expect(text).toBe('R$ 19,90');
      expect(getByTestId('m').props.accessibilityLabel).toBe(getByTestId('m').props.children);

      await rerender(<Money testID="m" cents={500} currency="USD" locale="en-US" />);
      expect(getByTestId('m').props.children).toBe('$5.00');
    });
  });

  describe('RelativeTime', () => {
    const NOW = new Date('2026-05-17T12:00:00Z').getTime();

    test('formats past and future with the web SDK table and the given locale', async () => {
      const { getByTestId, rerender } = await render(
        <RelativeTime testID="t" date={NOW - 5 * 60_000} now={NOW} />
      );
      expect(getByTestId('t').props.children).toBe('5 min atrás');
      expect(getByTestId('t').props.accessibilityHint).toMatch(/17 de maio de 2026/);

      await rerender(<RelativeTime testID="t" date={NOW + 2 * 86_400_000} now={NOW} locale="en" />);
      expect(getByTestId('t').props.children).toBe('in 2d');

      await rerender(<RelativeTime testID="t" date="invalid" now={NOW} />);
      expect(getByTestId('t').props.children).toBe('');
      expect(getByTestId('t').props.accessibilityHint).toBeUndefined();
    });

    test.each([
      [NOW - 10_000, 'pt', 'agora há pouco'],
      [NOW - 3 * 3_600_000, 'pt', '3 horas atrás'],
      [NOW - 86_400_000, 'pt', 'ontem'],
      [NOW - 7 * 86_400_000, 'pt', 'semana passada'],
      [NOW + 60_000, 'pt', 'em 1 min'],
      [NOW - 86_400_000, 'en', 'yesterday'],
      [NOW + 3 * 3_600_000, 'en', 'in 3h'],
    ] as const)('matches the web SDK wording for %p (%s)', (date, locale, expected) => {
      expect(formatRelativeTime(date, NOW, locale)).toBe(expected);
    });

    test('wording does not depend on Intl.RelativeTimeFormat (absent on Hermes)', () => {
      const original = Intl.RelativeTimeFormat;
      const withIntl = formatRelativeTime(NOW - 86_400_000, NOW, 'pt');
      Object.defineProperty(Intl, 'RelativeTimeFormat', {
        value: undefined,
        configurable: true,
      });
      try {
        expect(formatRelativeTime(NOW - 86_400_000, NOW, 'pt')).toBe(withIntl);
      } finally {
        Object.defineProperty(Intl, 'RelativeTimeFormat', {
          value: original,
          configurable: true,
        });
      }
    });

    test('updateEvery refreshes the label periodically', async () => {
      jest.useFakeTimers({ now: NOW });
      try {
        const { getByTestId } = await render(
          <RelativeTime testID="t" date={NOW - 60_000} updateEvery={60_000} />
        );
        expect(getByTestId('t').props.children).toBe('1 min atrás');
        await act(async () => {
          jest.advanceTimersByTime(120_000);
        });
        expect(getByTestId('t').props.children).toBe('3 min atrás');
      } finally {
        jest.useRealTimers();
      }
    });
    test('turning updateEvery on after mount reads the clock right away', async () => {
      jest.useFakeTimers({ now: NOW });
      try {
        const { getByTestId, rerender } = await render(
          <RelativeTime testID="t" date={NOW - 60_000} />
        );
        await act(async () => {
          jest.advanceTimersByTime(10 * 60_000);
        });
        await rerender(<RelativeTime testID="t" date={NOW - 60_000} updateEvery={60_000} />);
        expect(getByTestId('t').props.children).toBe('11 min atrás');
      } finally {
        jest.useRealTimers();
      }
    });
  });

  describe('TruncateText', () => {
    const textLayout = (count: number) => ({
      nativeEvent: {
        lines: Array.from({ length: count }, () => ({ text: 'x' })),
      },
    });

    test('does not flash the toggle on native before the text is measured', async () => {
      const { getByTestId, queryByRole } = await render(
        <TruncateText testID="tt" lines={2} expandable>
          Texto curto
        </TruncateText>
      );

      expect(queryByRole('button')).toBeNull();

      await fireEvent(
        getByTestId('tt-measure', { includeHiddenElements: true }),
        'textLayout',
        textLayout(3)
      );
      expect(queryByRole('button', { name: 'Ver mais' })).toBeTruthy();
    });

    test('clamps to lines and has no toggle by default', async () => {
      const { getByText, queryByRole } = await render(
        <TruncateText lines={2}>Texto longo</TruncateText>
      );
      expect(getByText('Texto longo').props.numberOfLines).toBe(2);
      expect(queryByRole('button')).toBeNull();
    });

    test('uncontrolled expandable toggle expands and collapses', async () => {
      const onExpandedChange = jest.fn();
      const { getByText, getByRole, getByTestId } = await render(
        <TruncateText testID="tt" expandable onExpandedChange={onExpandedChange}>
          Texto longo
        </TruncateText>
      );
      await fireEvent(
        getByTestId('tt-measure', { includeHiddenElements: true }),
        'textLayout',
        textLayout(2)
      );

      await fireEvent.press(getByRole('button', { name: 'Ver mais' }));
      expect(getByText('Texto longo').props.numberOfLines).toBeUndefined();
      expect(getByRole('button').props.accessibilityState.expanded).toBe(true);
      expect(onExpandedChange).toHaveBeenCalledWith(true);

      await fireEvent.press(getByRole('button', { name: 'Ver menos' }));
      expect(getByText('Texto longo').props.numberOfLines).toBe(1);
    });

    test('expandable hides the toggle when the measured text fits within lines', async () => {
      const layout = (count: number) => ({
        nativeEvent: {
          lines: Array.from({ length: count }, () => ({ text: 'x' })),
        },
      });
      const { getByTestId, queryByRole } = await render(
        <TruncateText testID="tt" lines={2} expandable>
          Texto curto
        </TruncateText>
      );

      await fireEvent(
        getByTestId('tt-measure', { includeHiddenElements: true }),
        'textLayout',
        layout(2)
      );
      expect(queryByRole('button')).toBeNull();

      await fireEvent(
        getByTestId('tt-measure', { includeHiddenElements: true }),
        'textLayout',
        layout(3)
      );
      expect(queryByRole('button', { name: 'Ver mais' })).toBeTruthy();
    });

    test('keeps the toggle on web, where onTextLayout is not available', async () => {
      const original = Platform.OS;
      Object.defineProperty(Platform, 'OS', {
        value: 'web',
        configurable: true,
      });
      try {
        const { queryByTestId, getByRole } = await render(
          <TruncateText testID="tt" lines={2} expandable>
            Texto curto
          </TruncateText>
        );
        expect(queryByTestId('tt-measure', { includeHiddenElements: true })).toBeNull();
        expect(getByRole('button', { name: 'Ver mais' })).toBeTruthy();
      } finally {
        Object.defineProperty(Platform, 'OS', {
          value: original,
          configurable: true,
        });
      }
    });

    test('controlled expanded ignores presses until the parent updates', async () => {
      const onExpandedChange = jest.fn();
      const { getByText, getByRole, getByTestId } = await render(
        <TruncateText
          testID="tt"
          expandable
          expanded={false}
          onExpandedChange={onExpandedChange}>
          Texto longo
        </TruncateText>
      );
      await fireEvent(
        getByTestId('tt-measure', { includeHiddenElements: true }),
        'textLayout',
        textLayout(2)
      );

      await fireEvent.press(getByRole('button'));
      expect(onExpandedChange).toHaveBeenCalledWith(true);
      expect(getByText('Texto longo').props.numberOfLines).toBe(1);
    });

    test('measures at the same width as the text when style has padding', async () => {
      const { getByTestId } = await render(
        <TruncateText testID="tt" expandable style={{ padding: 16 }}>
          Texto
        </TruncateText>
      );
      const measure = getByTestId('tt-measure', { includeHiddenElements: true });
      expect(measure.parent).toBe(getByTestId('tt-text').parent);
      expect(flat(measure.parent as never).padding).toBeUndefined();
    });
  });

  describe('RatingStars', () => {
    test('interactive: pressing a star calls onChange and checks the current value', async () => {
      const onChange = jest.fn();
      const { getByRole, getAllByRole, getByTestId } = await render(
        <RatingStars testID="rating" value={3} onChange={onChange} />
      );

      const group = getByTestId('rating');
      expect(group.props.accessibilityRole).toBe('radiogroup');
      expect(group.props.accessibilityLabel).toBe('Avaliação');
      expect(group.props.accessibilityValue).toEqual({
        min: 0,
        max: 5,
        now: 3,
        text: '3/5',
      });
      expect(getAllByRole('radio')).toHaveLength(5);
      expect(getByRole('radio', { name: '3 estrelas' }).props.accessibilityState.checked).toBe(
        true
      );

      await fireEvent.press(getByRole('radio', { name: '1 estrela' }));
      expect(onChange).toHaveBeenCalledWith(1);
    });

    test('hover preview does not stick when the control turns readonly mid-hover', async () => {
      type JsonNode = { props: Record<string, unknown>; children?: JsonNode[] | null };
      const pathFill = (node: JsonNode): unknown =>
        node.props.d !== undefined
          ? node.props.fill
          : (node.children ?? []).map(pathFill).find((fill) => fill !== undefined);
      const fillOf = (tree: JsonNode, star: number) =>
        pathFill((tree.children ?? [])[star - 1]);
      const { getByTestId, rerender, toJSON } = await render(
        <RatingStars testID="rating" value={1} onChange={jest.fn()} />
      );
      const tree = () => toJSON() as unknown as JsonNode;
      const filledFill = fillOf(tree(), 1);

      await fireEvent(getByTestId('rating-star-4'), 'hoverIn');
      expect(fillOf(tree(), 4)).toEqual(filledFill);

      await rerender(<RatingStars testID="rating" value={1} readonly />);
      expect(fillOf(tree(), 1)).toEqual(filledFill);
      expect(fillOf(tree(), 4)).not.toEqual(filledFill);
    });

    test('hover preview does not resurface when the control turns interactive again', async () => {
      type JsonNode = { props: Record<string, unknown>; children?: JsonNode[] | null };
      const pathFill = (node: JsonNode): unknown =>
        node.props.d !== undefined
          ? node.props.fill
          : (node.children ?? []).map(pathFill).find((fill) => fill !== undefined);
      const fillOf = (tree: JsonNode, star: number) =>
        pathFill((tree.children ?? [])[star - 1]);
      const { getByTestId, rerender, toJSON } = await render(
        <RatingStars testID="rating" value={1} onChange={jest.fn()} />
      );
      const tree = () => toJSON() as unknown as JsonNode;
      const filledFill = fillOf(tree(), 1);

      await fireEvent(getByTestId('rating-star-4'), 'hoverIn');
      await rerender(<RatingStars testID="rating" value={1} disabled />);
      await rerender(<RatingStars testID="rating" value={1} onChange={jest.fn()} />);

      expect(fillOf(tree(), 1)).toEqual(filledFill);
      expect(fillOf(tree(), 4)).not.toEqual(filledFill);
    });

    test('readonly blocks onChange without being announced as disabled; disabled does both', async () => {
      const onChange = jest.fn();
      const { getByRole, getByTestId, rerender } = await render(
        <RatingStars testID="rating" value={2} max={3} readonly onChange={onChange} label="Nota" />
      );

      const star = getByRole('radio', { name: '3 estrelas' });
      expect(star.props.accessibilityState.disabled).toBe(false);
      expect(getByTestId('rating').props.accessibilityState.disabled).toBe(false);
      await fireEvent.press(star);

      await rerender(
        <RatingStars testID="rating" value={2} max={3} disabled onChange={onChange} label="Nota" />
      );
      expect(getByTestId('rating').props.accessibilityLabel).toBe('Nota');
      expect(getByTestId('rating').props.accessibilityState.disabled).toBe(true);
      expect(getByRole('radio', { name: '1 estrela' }).props.accessibilityState.disabled).toBe(
        true
      );
      await fireEvent.press(getByRole('radio', { name: '1 estrela' }));
      expect(onChange).not.toHaveBeenCalled();
    });

    test.each([
      [0, []],
      [4.5, ['4 estrelas']],
      [7, ['5 estrelas']],
    ])('value %p checks the last filled star', async (value, expected) => {
      const { getAllByRole } = await render(<RatingStars value={value} readonly />);
      const checked = getAllByRole('radio').filter((star) => star.props.accessibilityState.checked);
      expect(checked.map((star) => star.props.accessibilityLabel)).toEqual(expected);
    });

    test('Space selects a star on web, unless readonly', async () => {
      const originalOS = Platform.OS;
      Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
      try {
        const onChange = jest.fn();
        const event = { nativeEvent: { key: ' ', repeat: false }, preventDefault: jest.fn() };
        const { getByRole, rerender } = await render(<RatingStars value={1} onChange={onChange} />);
        await fireEvent(getByRole('radio', { name: '3 estrelas' }), 'keyDown', event);
        expect(onChange).toHaveBeenCalledWith(3);

        await rerender(<RatingStars value={1} onChange={onChange} readonly />);
        await fireEvent(getByRole('radio', { name: '2 estrelas' }), 'keyDown', event);
        expect(onChange).toHaveBeenCalledTimes(1);
      } finally {
        Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
      }
    });
  });
});
