import { fireEvent, render, screen } from '@testing-library/react-native';
import { Image as ExpoImage } from 'expo-image';
import { Text } from 'react-native';

import { computeAnchorPosition } from '../internal/anchorPosition';
import { Lightbox, type LightboxItem } from '../Lightbox';
import { Tour, TourTarget } from '../Tour';
import { tourTargetKey } from '../Tour/tourTargetRegistry';
import { backdropRects, placeCard } from '../Tour/tourPosition';

const prefetch = jest.spyOn(ExpoImage, 'prefetch').mockResolvedValue(true);

const PHOTOS: LightboxItem[] = [
  { src: 'https://x/1.jpg', alt: 'Praia', caption: 'Verão' },
  { src: 'https://x/2.jpg', alt: 'Serra' },
  { src: 'https://x/3.jpg', alt: 'Cidade', thumbnail: 'https://x/3-t.jpg' },
];

describe('computeAnchorPosition', () => {
  const viewport = { width: 400, height: 800 };
  const floating = { width: 200, height: 100 };

  test('places below and centers, flips to top when there is no room, and clamps', () => {
    expect(
      computeAnchorPosition({ anchor: { x: 100, y: 100, width: 100, height: 40 }, floating, viewport, side: 'bottom' })
    ).toEqual({ side: 'bottom', top: 148, left: 50 });
    expect(
      computeAnchorPosition({ anchor: { x: 300, y: 740, width: 100, height: 40 }, floating, viewport, side: 'bottom', align: 'end' })
    ).toEqual({ side: 'top', top: 632, left: 192 });
  });
});

describe('Tour positioning (ported)', () => {
  test('placeCard centers without target and backdropRects surrounds it', () => {
    const viewport = { width: 400, height: 800 };
    expect(placeCard({ target: null, card: { width: 200, height: 100 }, viewport }).placement).toBe('center');
    expect(
      placeCard({ target: { top: 700, left: 10, width: 50, height: 50 }, card: { width: 200, height: 100 }, viewport })
    ).toEqual({ placement: 'top', top: 588, left: 8 });
    expect(backdropRects({ top: 100, left: 100, width: 50, height: 50 }, viewport, 0)).toHaveLength(4);
    expect(backdropRects(null, viewport)).toEqual([{ top: 0, left: 0, width: 400, height: 800 }]);
  });

  test('tourTargetKey accepts names, ids and data-tour selectors', () => {
    expect(tourTargetKey('novo')).toBe('novo');
    expect(tourTargetKey('#novo')).toBe('novo');
    expect(tourTargetKey("[data-tour='novo']")).toBe('novo');
  });
});

describe('Lightbox', () => {
  test('renders nothing while closed', async () => {
    await render(<Lightbox items={PHOTOS} open={false} onClose={jest.fn()} />);
    expect(screen.queryByText('1 / 3')).toBeNull();
  });

  test('walks the gallery uncontrolled with wrap, thumbnails and prefetch', async () => {
    const onClose = jest.fn();
    await render(<Lightbox items={PHOTOS} open onClose={onClose} />);
    expect(screen.getByText('1 / 3')).toBeTruthy();
    expect(screen.getByText('Verão')).toBeTruthy();
    expect(prefetch).toHaveBeenCalledWith(['https://x/3.jpg', 'https://x/2.jpg']);

    await fireEvent.press(screen.getByRole('button', { name: 'Imagem anterior' }));
    expect(screen.getByText('3 / 3')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Serra' }));
    expect(screen.getByText('2 / 3')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Fechar' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('is controlled through onIndexChange and clamps without loop', async () => {
    const onIndexChange = jest.fn();
    await render(
      <Lightbox items={PHOTOS} open index={0} loop={false} onIndexChange={onIndexChange} onClose={jest.fn()} closeLabel="Close" />
    );
    expect(screen.getByRole('button', { name: 'Imagem anterior' }).props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Próxima imagem' }));
    expect(onIndexChange).toHaveBeenCalledWith(1);
    expect(screen.getByText('1 / 3')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  test('hides counter, thumbnails and nav for a single item', async () => {
    await render(<Lightbox items={[PHOTOS[0]]} open onClose={jest.fn()} />);
    expect(screen.queryByText('1 / 1')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Próxima imagem' })).toBeNull();
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
  });
});

describe('Tour', () => {
  const steps = [
    { target: '#novo', title: 'Comece aqui', body: 'Todo pedido nasce aqui.' },
    { target: 'filtros', body: 'Filtre por período.' },
  ];

  test('walks the steps, finishes and closes', async () => {
    const onClose = jest.fn();
    const onFinish = jest.fn();
    await render(
      <>
        <TourTarget name="novo">
          <Text>Novo pedido</Text>
        </TourTarget>
        <Tour open steps={steps} onClose={onClose} onFinish={onFinish} />
      </>
    );
    expect(screen.getByText('Passo 1 de 2')).toBeTruthy();
    expect(screen.getByText('Comece aqui')).toBeTruthy();
    await fireEvent.press(screen.getByText('Próximo'));
    expect(screen.getByText('Filtre por período.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Voltar'));
    expect(screen.getByText('Passo 1 de 2')).toBeTruthy();
    await fireEvent.press(screen.getByText('Próximo'));
    await fireEvent.press(screen.getByText('Concluir'));
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('skips, closes from backdrop, uses English labels and resets when reopened', async () => {
    const onClose = jest.fn();
    function Harness({ open }: { open: boolean }) {
      return <Tour open={open} locale="en" steps={steps} onClose={onClose} />;
    }
    await render(<Harness open />);
    await fireEvent.press(screen.getByText('Next'));
    expect(screen.getByText('Step 2 of 2')).toBeTruthy();
    await fireEvent.press(screen.getAllByTestId('tour-backdrop', { includeHiddenElements: true })[0]);
    expect(onClose).toHaveBeenCalledTimes(1);
    await screen.rerender(<Harness open={false} />);
    expect(screen.queryByText('Step 2 of 2')).toBeNull();
    await screen.rerender(<Harness open />);
    expect(screen.getByText('Step 1 of 2')).toBeTruthy();
    await fireEvent.press(screen.getByText('Skip'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  test('follows a controlled index', async () => {
    const onIndexChange = jest.fn();
    await render(<Tour open steps={steps} index={1} onIndexChange={onIndexChange} onClose={jest.fn()} />);
    expect(screen.getByText('Passo 2 de 2')).toBeTruthy();
    await fireEvent.press(screen.getByText('Voltar'));
    expect(onIndexChange).toHaveBeenCalledWith(0);
    expect(screen.getByText('Passo 2 de 2')).toBeTruthy();
  });
});
