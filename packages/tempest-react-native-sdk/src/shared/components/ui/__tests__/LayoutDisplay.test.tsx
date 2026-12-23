import { fireEvent, render } from '@testing-library/react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { AspectRatio } from '../AspectRatio';
import { Avatar } from '../Avatar';
import { AvatarGroup } from '../AvatarGroup';
import { Center } from '../Center';
import { Image } from '../Image';
import { Spacer } from '../Spacer';
import { Tag } from '../Tag';

const people = [
  { name: 'Ada Lovelace', src: 'https://example.com/ada.png' },
  { name: 'Grace Hopper' },
  { name: 'Alan Turing' },
  { name: 'Edsger Dijkstra' },
  { name: 'Barbara Liskov' },
];

describe('Layout & Display primitives', () => {
  describe('Tag', () => {
    test('renders string children and no remove button by default', async () => {
      const { getByText, queryByRole } = await render(<Tag>São Paulo</Tag>);

      expect(getByText('São Paulo')).toBeTruthy();
      expect(queryByRole('button')).toBeNull();
    });

    test('applies variant and size styles', async () => {
      const { getByTestId, getByText } = await render(
        <Tag testID="tag" variant="danger" size="lg">
          Erro
        </Tag>
      );
      const style = StyleSheet.flatten(getByTestId('tag').props.style);

      expect(style.backgroundColor).toBe(lightTheme.colors.dangerTint);
      expect(style.paddingHorizontal).toBe(lightTheme.spacing.md);
      expect(StyleSheet.flatten(getByText('Erro').props.style).color).toBe(
        lightTheme.colors.dangerFg
      );
    });

    test('fires onRemove from an accessible remove button with custom label', async () => {
      const onRemove = jest.fn();
      const { getByRole } = await render(
        <Tag variant="primary" onRemove={onRemove} removeLabel="Remover filtro">
          Filtro
        </Tag>
      );

      await fireEvent.press(getByRole('button', { name: 'Remover filtro' }));
      expect(onRemove).toHaveBeenCalledTimes(1);
    });

    test('wraps mixed string and number children in a single themed Text', async () => {
      const count = 3;
      const { getByText } = await render(<Tag variant="danger">Filtros ({count})</Tag>);

      expect(StyleSheet.flatten(getByText('Filtros (3)').props.style).color).toBe(
        lightTheme.colors.dangerFg
      );
    });

    test('defaults the remove label and accepts element children', async () => {
      const { getByRole, getByText } = await render(
        <Tag onRemove={() => undefined}>
          <Text>Custom</Text>
        </Tag>
      );

      expect(getByRole('button', { name: 'Remover' })).toBeTruthy();
      expect(getByText('Custom')).toBeTruthy();
    });

    test('long text wraps inside the parent instead of pushing the remove button out', async () => {
      const { getByTestId, getByText } = await render(
        <Tag testID="tag" onRemove={() => undefined}>
          Texto longo
        </Tag>
      );

      expect(StyleSheet.flatten(getByTestId('tag').props.style).maxWidth).toBe('100%');
      expect(StyleSheet.flatten(getByText('Texto longo').props.style).flexShrink).toBe(1);
    });
  });

  describe('Avatar', () => {
    test('shows the initials when the picture fails and retries on a new uri', async () => {
      const { getByTestId, getByText, queryByText, rerender } = await render(
        <Avatar testID="avatar" name="Ada Lovelace" uri="https://example.com/broken.png" />
      );

      await fireEvent(getByTestId('avatar-image'), 'error', { nativeEvent: { error: 'boom' } });
      expect(getByText('AL')).toBeTruthy();

      await rerender(<Avatar testID="avatar" name="Ada Lovelace" uri="https://example.com/ok.png" />);
      expect(queryByText('AL')).toBeNull();
      expect(getByTestId('avatar-image').props.source).toEqual({ uri: 'https://example.com/ok.png' });
    });

    test('falls back to a generic accessible name when the name is blank', async () => {
      const { getByRole } = await render(<Avatar name="  " />);

      expect(getByRole('image', { name: 'Avatar' })).toBeTruthy();
    });
  });

  describe('AvatarGroup', () => {
    test('shows up to max avatars and a +N chip labelled for screen readers', async () => {
      const { getByText, getByLabelText, queryByLabelText, queryByRole } = await render(
        <AvatarGroup label="Participantes" max={3} items={people} />
      );

      expect(getByLabelText('Ada Lovelace')).toBeTruthy();
      expect(getByLabelText('Alan Turing')).toBeTruthy();
      expect(queryByLabelText('Edsger Dijkstra')).toBeNull();
      expect(getByText('+2')).toBeTruthy();
      expect(getByLabelText('Mais 2')).toBeTruthy();
      expect(getByLabelText('Participantes')).toBeTruthy();
      expect(queryByRole('button')).toBeNull();
    });

    test('exposes each avatar as a focusable image named after the person', async () => {
      const { getByRole } = await render(<AvatarGroup max={2} items={people} />);

      const avatar = getByRole('image', { name: 'Ada Lovelace' });
      expect(avatar.props.accessible).toBe(true);
      expect(getByRole('image', { name: 'Grace Hopper' })).toBeTruthy();
    });

    test('renders the overflow chip as a button when onOverflowClick is set', async () => {
      const onOverflowClick = jest.fn();
      const { getByRole } = await render(
        <AvatarGroup
          items={people}
          max={2}
          overflowLabel={(count) => `${count} more`}
          onOverflowClick={onOverflowClick}
        />
      );

      await fireEvent.press(getByRole('button', { name: '3 more' }));
      expect(onOverflowClick).toHaveBeenCalledTimes(1);
    });

    test('omits the chip when every item fits and clamps negative max', async () => {
      const { queryByText, rerender } = await render(
        <AvatarGroup items={people.slice(0, 2)} />
      );
      expect(queryByText(/^\+/)).toBeNull();

      await rerender(<AvatarGroup items={people.slice(0, 2)} max={-1} />);
      expect(queryByText('+2')).toBeTruthy();
    });
  });

  describe('Spacer', () => {
    test('fills the main axis and is hidden from assistive tech', async () => {
      const { getByTestId, rerender } = await render(<Spacer testID="spacer" />);
      let node = getByTestId('spacer', { includeHiddenElements: true });

      expect(StyleSheet.flatten(node.props.style)).toMatchObject({ flexGrow: 1, flexShrink: 1 });
      expect(node.props.importantForAccessibility).toBe('no-hide-descendants');

      await rerender(<Spacer testID="spacer" axis="x" />);
      node = getByTestId('spacer', { includeHiddenElements: true });
      expect(StyleSheet.flatten(node.props.style)).toMatchObject({ flexGrow: 1, flexShrink: 0 });
    });
  });

  describe('Center', () => {
    test('centers on both axes with full width and numeric minHeight', async () => {
      const { getByTestId, getByText } = await render(
        <Center testID="center" minHeight={120}>
          <Text>Conteúdo</Text>
        </Center>
      );
      const style = StyleSheet.flatten(getByTestId('center').props.style);

      expect(getByText('Conteúdo')).toBeTruthy();
      expect(style).toMatchObject({
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        minHeight: 120,
      });
    });

    test('wraps text-like children in a themed Text', async () => {
      const count = 2;
      const { getByText } = await render(<Center>Você tem {count} itens</Center>);

      expect(StyleSheet.flatten(getByText('Você tem 2 itens').props.style).color).toBe(
        lightTheme.colors.text
      );
    });

    test('maps horizontal/vertical axes and respects fullWidth=false', async () => {
      const { getByTestId, rerender } = await render(
        <Center testID="center" axis="horizontal" fullWidth={false} />
      );
      let style = StyleSheet.flatten(getByTestId('center').props.style);
      expect(style.alignItems).toBe('center');
      expect(style.justifyContent).toBeUndefined();
      expect(style.width).toBeUndefined();

      await rerender(<Center testID="center" axis="vertical" />);
      style = StyleSheet.flatten(getByTestId('center').props.style);
      expect(style.justifyContent).toBe('center');
      expect(style.alignItems).toBeUndefined();
    });
  });

  describe('AspectRatio', () => {
    test('uses 16/9 by default and accepts a custom ratio', async () => {
      const { getByTestId, rerender } = await render(
        <AspectRatio testID="ratio">
          <Text>Mídia</Text>
        </AspectRatio>
      );
      expect(StyleSheet.flatten(getByTestId('ratio').props.style).aspectRatio).toBeCloseTo(16 / 9);

      await rerender(<AspectRatio testID="ratio" ratio={1} />);
      expect(StyleSheet.flatten(getByTestId('ratio').props.style).aspectRatio).toBe(1);

      await rerender(<AspectRatio testID="ratio" ratio={0} />);
      expect(StyleSheet.flatten(getByTestId('ratio').props.style).aspectRatio).toBeCloseTo(16 / 9);
    });
  });

  describe('AspectRatio children', () => {
    test('places children in the absolute fill layer and wraps text-like children', async () => {
      const { getByText, rerender } = await render(
        <AspectRatio>
          <Text>Mídia</Text>
        </AspectRatio>
      );
      const layer = StyleSheet.flatten(getByText('Mídia').parent?.props.style);
      expect(layer).toMatchObject({ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 });

      await rerender(<AspectRatio>Sem mídia ({0})</AspectRatio>);
      expect(StyleSheet.flatten(getByText('Sem mídia (0)').props.style).color).toBe(
        lightTheme.colors.text
      );
    });

    test('stretches each element child, letting its own size win', async () => {
      const { getByTestId } = await render(
        <AspectRatio>
          <Image testID="cover" src="https://example.com/a.png" alt="Capa" />
          <View testID="badge" style={{ width: 40, height: 20 }} />
        </AspectRatio>
      );

      expect(StyleSheet.flatten(getByTestId('cover').props.style)).toMatchObject({
        width: '100%',
        height: '100%',
      });
      expect(StyleSheet.flatten(getByTestId('badge').props.style)).toMatchObject({
        width: 40,
        height: 20,
      });
    });

    test('keeps function styles of a stretched child', async () => {
      const { getByTestId } = await render(
        <AspectRatio>
          <Pressable testID="press" style={() => ({ opacity: 0.5 })} />
        </AspectRatio>
      );

      expect(StyleSheet.flatten(getByTestId('press').props.style)).toMatchObject({
        width: '100%',
        height: '100%',
        opacity: 0.5,
      });
    });
  });

  describe('Image', () => {
    const uriOf = (node: { props: { source?: { uri?: string }[] } }) => node.props.source?.[0]?.uri;

    test('renders with alt text as accessible image and lazy loading by default', async () => {
      const { getByTestId } = await render(
        <Image testID="img" src="https://example.com/a.png" alt="Foto" />
      );
      const node = getByTestId('img');

      expect(node.props.accessibilityRole).toBe('image');
      expect(uriOf(node)).toBe('https://example.com/a.png');
      expect(node.props.loading).toBe('lazy');
    });

    test('loads eagerly when lazy is false and keeps src without fallback on error', async () => {
      const { getByTestId } = await render(
        <Image testID="img" src="https://example.com/b.png" alt="Foto" lazy={false} />
      );
      expect(getByTestId('img').props.loading).toBe('eager');

      await fireEvent(getByTestId('img'), 'error', { nativeEvent: { error: 'boom' } });
      expect(uriOf(getByTestId('img'))).toBe('https://example.com/b.png');
    });

    test('swaps to fallback once on error and forwards onError', async () => {
      const onError = jest.fn();
      const { getByTestId } = await render(
        <Image
          testID="img"
          src="https://example.com/broken.png"
          fallback="https://example.com/fallback.png"
          alt="Foto"
          onError={onError}
        />
      );

      await fireEvent(getByTestId('img'), 'error', { nativeEvent: { error: 'boom' } });
      expect(onError).toHaveBeenCalledTimes(1);
      expect(uriOf(getByTestId('img'))).toBe('https://example.com/fallback.png');

      await fireEvent(getByTestId('img'), 'error', { nativeEvent: { error: 'boom' } });
      expect(onError).toHaveBeenCalledTimes(2);
      expect(uriOf(getByTestId('img'))).toBe('https://example.com/fallback.png');
    });

    test('keeps the source when src equals fallback', async () => {
      const onError = jest.fn();
      const same = 'https://example.com/same.png';
      const { getByTestId } = await render(
        <Image testID="img" src={same} fallback={same} alt="Foto" onError={onError} />
      );

      await fireEvent(getByTestId('img'), 'error', { nativeEvent: { error: 'boom' } });
      expect(onError).toHaveBeenCalledTimes(1);
      expect(uriOf(getByTestId('img'))).toBe(same);
    });

    test('gives every new src a fresh attempt, even one that failed before', async () => {
      const a = 'https://example.com/a.png';
      const b = 'https://example.com/b.png';
      const fallback = 'https://example.com/fallback.png';
      const { getByTestId, rerender } = await render(
        <Image testID="img" src={a} fallback={fallback} alt="Foto" />
      );

      await fireEvent(getByTestId('img'), 'error', { nativeEvent: { error: 'boom' } });
      expect(uriOf(getByTestId('img'))).toBe(fallback);

      await rerender(<Image testID="img" src={b} fallback={fallback} alt="Foto" />);
      expect(uriOf(getByTestId('img'))).toBe(b);

      await rerender(<Image testID="img" src={a} fallback={fallback} alt="Foto" />);
      expect(uriOf(getByTestId('img'))).toBe(a);

      await fireEvent(getByTestId('img'), 'error', { nativeEvent: { error: 'boom' } });
      expect(uriOf(getByTestId('img'))).toBe(fallback);
    });

    test.each(['', '  ', null])('uses the fallback right away when src is blank (%p)', async (src) => {
      const { getByTestId } = await render(
        <Image testID="img" src={src as string} fallback="https://example.com/f.png" alt="Foto" />
      );

      expect(uriOf(getByTestId('img'))).toBe('https://example.com/f.png');
    });

    test('an empty alt hides the decorative image from screen readers', async () => {
      const { getByTestId } = await render(
        <Image testID="img" src="https://example.com/a.png" alt="" />
      );

      expect(getByTestId('img').props.accessible).toBe(false);
      expect(getByTestId('img').props.accessibilityRole).toBeUndefined();
    });
  });
});
