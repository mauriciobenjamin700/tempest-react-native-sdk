import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SignaturePad, type SignaturePadHandle } from '../index';
import { signatureToSvg, strokeToPath } from '../SignaturePad/signatureSvg';

function touch(x: number, y: number) {
  return { nativeEvent: { locationX: x, locationY: y } };
}

describe('SignaturePad', () => {
  test('draws strokes, notifies the lifecycle and exports SVG', async () => {
    const ref = createRef<SignaturePadHandle>();
    const onBegin = jest.fn();
    const onEnd = jest.fn();
    const onEmptyChange = jest.fn();
    await render(
      <SignaturePad ref={ref} width={100} height={50} penColor="#123456" onBegin={onBegin} onEnd={onEnd} onEmptyChange={onEmptyChange} />
    );
    const surface = screen.getByLabelText('Assinatura');
    expect(ref.current?.isEmpty()).toBe(true);
    expect(screen.getByRole('button', { name: 'Limpar' })).toBeDisabled();

    await fireEvent(surface, 'responderGrant', touch(10, 10));
    await fireEvent(surface, 'responderMove', touch(20, 15));
    await fireEvent(surface, 'responderMove', touch(500, -5));
    await fireEvent(surface, 'responderRelease', touch(100, 0));

    expect(onBegin).toHaveBeenCalledTimes(1);
    expect(onEmptyChange).toHaveBeenCalledWith(false);
    expect(ref.current?.isEmpty()).toBe(false);
    const svg = ref.current?.toSVG() ?? '';
    expect(svg).toContain('d="M10 10 L20 15 L100 0"');
    expect(svg).toContain('stroke="#123456"');
    expect(onEnd).toHaveBeenCalledWith(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
    expect(ref.current?.toDataURL('image/png')).toBe('');
    await expect(ref.current?.toBlob('image/png')).resolves.toBeNull();
  });

  test('undo and clear drop strokes and report emptiness', async () => {
    const ref = createRef<SignaturePadHandle>();
    const onEmptyChange = jest.fn();
    await render(<SignaturePad ref={ref} onEmptyChange={onEmptyChange} clearLabel="Apagar" undoLabel="Voltar" />);
    const surface = screen.getByLabelText('Assinatura');
    await fireEvent(surface, 'responderGrant', touch(1, 1));
    await fireEvent(surface, 'responderGrant', touch(5, 5));

    await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
    expect(ref.current?.toSVG().match(/<path/g)).toHaveLength(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Apagar' }));
    expect(ref.current?.isEmpty()).toBe(true);
    expect(onEmptyChange.mock.calls).toEqual([[false], [true]]);
  });

  test('does not draw while disabled and hides actions on request', async () => {
    await render(<SignaturePad disabled showActions={false} label="Cliente" />);
    const surface = screen.getByLabelText('Cliente');
    expect(surface.props.onStartShouldSetResponder()).toBe(false);
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('builds paths and SVG markup', () => {
    expect(strokeToPath([])).toBe('');
    expect(strokeToPath([{ x: 1, y: 2 }])).toBe('M1 2 L1.1 2');
    expect(signatureToSvg([], { width: 10, height: 5, penColor: '#000', penWidth: 2 })).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="5" viewBox="0 0 10 5"></svg>'
    );
  });
});
