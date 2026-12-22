import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { Badge } from '../Badge';

const boxStyle = () => StyleSheet.flatten(screen.getByTestId('badge').props.style);

describe('Badge', () => {
  it('renders children like the web and keeps label working', async () => {
    await render(<Badge testID="badge">Novo</Badge>);
    expect(screen.getByText('Novo')).toBeTruthy();
    await render(<Badge testID="badge" label="Antigo" />);
    expect(screen.getByText('Antigo')).toBeTruthy();
  });

  it('keeps the current look by default (neutral, soft, md, pill)', async () => {
    await render(<Badge testID="badge" label="x" />);
    const style = boxStyle();
    expect(style.backgroundColor).toBe(lightTheme.colors.surfaceSubtle);
    expect(style.borderRadius).toBe(lightTheme.radius.full);
    expect(style.paddingHorizontal).toBe(lightTheme.spacing.md);
  });

  it('accepts variant="primary" and the deprecated tone="accent" with the same paint', async () => {
    await render(<Badge testID="badge" variant="primary">x</Badge>);
    const primary = boxStyle().backgroundColor;
    await render(<Badge testID="badge" tone="accent">x</Badge>);
    expect(boxStyle().backgroundColor).toBe(primary);
    expect(primary).toBe(lightTheme.colors.accentTint);
  });

  it('paints solid and outline appearances', async () => {
    await render(<Badge testID="badge" variant="danger" appearance="solid">x</Badge>);
    expect(boxStyle().backgroundColor).toBe(lightTheme.colors.dangerSolid);
    await render(<Badge testID="badge" variant="success" appearance="outline">x</Badge>);
    const outline = boxStyle();
    expect(outline.backgroundColor).toBe('transparent');
    expect(outline.borderColor).toBe(lightTheme.colors.success);
  });

  it('supports info, square shape, sizes and a hidden status dot', async () => {
    await render(
      <Badge testID="badge" variant="info" shape="square" size="sm" dot>
        x
      </Badge>
    );
    const style = boxStyle();
    expect(style.backgroundColor).toBe(lightTheme.colors.infoTint);
    expect(style.borderRadius).toBe(lightTheme.radius.sm);
    expect(screen.getByTestId('badge-dot', { includeHiddenElements: true })).toBeTruthy();
  });
});
