import { render } from '@testing-library/react-native';

import { Sparkline } from '../index';

describe('Sparkline', () => {
  test('is an image named by a description of the series', async () => {
    const { getByRole } = await render(<Sparkline data={[10, 40, 20]} />);
    const image = getByRole('image');
    expect(image.props.accessibilityLabel).toBe('3 pontos, subindo. Início 10, fim 20. Mínimo 10, máximo 40.');
  });

  test('describes in English with locale="en" and uses the formatter', async () => {
    const { getByRole } = await render(<Sparkline data={[3, 1]} locale="en" valueFormatter={(n) => `$${n}`} />);
    expect(getByRole('image').props.accessibilityLabel).toBe(
      '2 points, falling. Start $3, end $1. Minimum $1, maximum $3.'
    );
  });

  test('an explicit label wins', async () => {
    const { getByLabelText } = await render(<Sparkline data={[1, 2]} label="Receita do mês" />);
    expect(getByLabelText('Receita do mês')).toBeTruthy();
  });

  test('draws one bar per finite point in the bar variant and no end dot', async () => {
    const { toJSON } = await render(<Sparkline data={[1, Number.NaN, 3, 2]} variant="bar" />);
    const json = JSON.stringify(toJSON());
    expect(json.match(/RNSVGRect/g)).toHaveLength(3);
    expect(json).not.toContain('RNSVGCircle');
  });

  test('line variant ends in a dot by default and can hide it', async () => {
    const { toJSON, rerender } = await render(<Sparkline data={[1, 2]} />);
    expect(JSON.stringify(toJSON())).toContain('RNSVGCircle');
    await rerender(<Sparkline data={[1, 2]} showEnd={false} />);
    expect(JSON.stringify(toJSON())).not.toContain('RNSVGCircle');
  });
});
