import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Linking, StyleSheet, Text } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { Button, type ButtonSize, type ButtonVariant } from '../Button';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (href: string) => mockPush(href) } }));

function flat(node: { props: { style?: unknown } }) {
  return StyleSheet.flatten(node.props.style as never) ?? {};
}

function labelColor(text: string) {
  return StyleSheet.flatten(screen.getByText(text).props.style).color;
}

async function press(node: Parameters<typeof fireEvent.press>[0]) {
  await act(async () => {
    fireEvent.press(node);
  });
}

beforeEach(() => {
  mockPush.mockClear();
});

describe('Button variants', () => {
  it('paints success with the success solid tokens', async () => {
    await render(<Button label="Confirmar" variant="success" />);
    expect(flat(screen.getByRole('button')).backgroundColor).toBe(lightTheme.colors.successSolid);
    expect(labelColor('Confirmar')).toBe(lightTheme.colors.successOnSolid);
  });

  it('paints soft with the primary tint and its on-soft text', async () => {
    await render(<Button label="Filtrar" variant="soft" />);
    expect(flat(screen.getByRole('button')).backgroundColor).toBe(lightTheme.colors.primarySoft);
    expect(labelColor('Filtrar')).toBe(lightTheme.colors.primaryOnSoft);
  });

  it('draws outline as a primary border over a transparent fill', async () => {
    await render(<Button label="Editar" variant="outline" />);
    const style = flat(screen.getByRole('button'));
    expect(style.backgroundColor).toBe('transparent');
    expect(style.borderColor).toBe(lightTheme.colors.primary);
    expect(labelColor('Editar')).toBe(lightTheme.colors.primary);
  });

  it('draws link as text only, without horizontal padding', async () => {
    await render(<Button label="Saiba mais" variant="link" />);
    const style = flat(screen.getByRole('button'));
    expect(style.backgroundColor).toBe('transparent');
    expect(style.paddingHorizontal).toBe(0);
    expect(labelColor('Saiba mais')).toBe(lightTheme.colors.primary);
  });

  it('paints filled variants with their solid tokens', async () => {
    const cases: [ButtonVariant, string][] = [
      ['primary', lightTheme.colors.primarySolid],
      ['secondary', lightTheme.colors.surfaceSubtle],
      ['ghost', 'transparent'],
      ['danger', lightTheme.colors.dangerSolid],
    ];
    for (const [variant, background] of cases) {
      await render(<Button label="X" variant={variant} />);
      expect(flat(screen.getByRole('button')).backgroundColor).toBe(background);
    }
  });
});

describe('Button sizes', () => {
  it('keeps sm, md and lg padding and grows from xs to xl', async () => {
    const sizes: ButtonSize[] = ['xs', 'sm', 'md', 'lg', 'xl'];
    const paddings: number[] = [];
    for (const size of sizes) {
      await render(<Button label="X" size={size} />);
      paddings.push(flat(screen.getByRole('button')).paddingVertical as number);
    }
    expect(paddings.slice(1, 4)).toEqual([lightTheme.spacing.sm, lightTheme.spacing.md, lightTheme.spacing.lg]);
    expect(paddings[0]).toBeLessThan(paddings[1]);
    expect(paddings[4]).toBeGreaterThan(paddings[3]);
  });
});

describe('Button shape', () => {
  it('rounds fully with pill', async () => {
    await render(<Button label="Tag" pill />);
    expect(flat(screen.getByRole('button')).borderRadius).toBe(lightTheme.radius.full);
  });

  it('hides the label but keeps it as the name when iconOnly', async () => {
    await render(<Button label="Fechar" iconOnly leftIcon={<Text>×</Text>} />);
    const button = screen.getByRole('button', { name: 'Fechar' });
    expect(screen.queryByText('Fechar')).toBeNull();
    expect(screen.getByText('×')).toBeTruthy();
    const style = flat(button);
    expect(style.width).toBe(style.height);
    expect(style.paddingHorizontal).toBe(0);
  });

  it('prefers aria-label over label as the iconOnly name', async () => {
    await render(<Button label="X" aria-label="Fechar diálogo" iconOnly leftIcon={<Text>×</Text>} />);
    expect(screen.getByRole('button', { name: 'Fechar diálogo' })).toBeTruthy();
  });

  it('gives every iconOnly size a hit area of at least 44', async () => {
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl'] as ButtonSize[]) {
      await render(<Button label="Menu" size={size} iconOnly leftIcon={<Text>≡</Text>} />);
      const button = screen.getByRole('button');
      const side = flat(button).width as number;
      const slop = (button.props.hitSlop ?? {}) as { top?: number; bottom?: number; left?: number; right?: number };
      expect(side + (slop.left ?? 0) + (slop.right ?? 0)).toBeGreaterThanOrEqual(44);
      expect(side + (slop.top ?? 0) + (slop.bottom ?? 0)).toBeGreaterThanOrEqual(44);
    }
  });
});

describe('Button href', () => {
  it('announces a link and pushes an internal route', async () => {
    await render(<Button label="Perfil" href="/perfil" />);
    await press(screen.getByRole('link', { name: 'Perfil' }));
    expect(mockPush).toHaveBeenCalledWith('/perfil');
  });

  it('opens an external URL with Linking', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await render(<Button label="Site" href="https://example.com" />);
    await press(screen.getByRole('link'));
    expect(open).toHaveBeenCalledWith('https://example.com');
    expect(mockPush).not.toHaveBeenCalled();
    open.mockRestore();
  });

  it('runs onPress first and lets it cancel the navigation', async () => {
    const onPress = jest.fn((event: { preventDefault: () => void }) => event.preventDefault());
    await render(<Button label="Perfil" href="/perfil" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('link'), { preventDefault: jest.fn(), defaultPrevented: true });
    expect(onPress).toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('renders an unsafe href as a disabled link', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await render(<Button label="Mal" href="javascript:alert(1)" />);
    const link = screen.getByRole('link');
    expect(link.props.accessibilityState).toMatchObject({ disabled: true });
    await press(link);
    expect(open).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
    open.mockRestore();
  });

  it('does not navigate while loading or disabled', async () => {
    await render(<Button label="Perfil" href="/perfil" loading />);
    await press(screen.getByRole('link'));
    await render(<Button label="Perfil" href="/perfil" disabled />);
    await press(screen.getByRole('link'));
    expect(mockPush).not.toHaveBeenCalled();
  });
});
