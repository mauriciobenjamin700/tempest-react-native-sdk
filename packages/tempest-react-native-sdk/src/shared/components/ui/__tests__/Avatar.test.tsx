import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { Avatar } from '../Avatar';

const PHOTO = 'https://example.com/a.png';

describe('Avatar', () => {
  it('loads src like the web and keeps the deprecated uri working', async () => {
    await render(<Avatar src={PHOTO} name="Ana Lima" />);
    expect(screen.getByTestId('avatar-image').props.source).toEqual({ uri: PHOTO });
    await render(<Avatar uri={PHOTO} name="Ana Lima" />);
    expect(screen.getByTestId('avatar-image').props.source).toEqual({ uri: PHOTO });
  });

  it('prefers src over uri', async () => {
    await render(<Avatar src={PHOTO} uri="https://example.com/old.png" />);
    expect(screen.getByTestId('avatar-image').props.source).toEqual({ uri: PHOTO });
  });

  it('names the avatar with alt over name', async () => {
    await render(<Avatar name="Ana Lima" alt="Foto de Ana" />);
    expect(screen.getByRole('image', { name: 'Foto de Ana' })).toBeTruthy();
  });

  it('becomes a button with onPress', async () => {
    const onPress = jest.fn();
    await render(<Avatar name="Ana Lima" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Ana Lima' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('draws a hidden status dot in the status color', async () => {
    await render(<Avatar name="Ana" status="online" />);
    const dot = screen.getByTestId('avatar-status', { includeHiddenElements: true });
    expect(StyleSheet.flatten(dot.props.style).backgroundColor).toBe(lightTheme.colors.success);
  });

  it('has xs and xl sizes', async () => {
    await render(<Avatar testID="av" name="Ana" size="xs" />);
    expect(StyleSheet.flatten(screen.getByTestId('av').props.style).width).toBe(24);
    await render(<Avatar testID="av" name="Ana" size="xl" />);
    expect(StyleSheet.flatten(screen.getByTestId('av').props.style).width).toBe(80);
  });
});
