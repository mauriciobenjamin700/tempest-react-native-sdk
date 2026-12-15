import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Image } from 'react-native';

import { ImageCropper, type ImageCropperHandle } from '../index';

const mockContext = {
  crop: jest.fn(),
  resize: jest.fn(),
  renderAsync: jest.fn(),
};
const mockSaveAsync = jest.fn();
const mockManipulate = jest.fn((_src: string) => mockContext);

jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: (src: string) => mockManipulate(src) },
}));

function event(x: number, y: number) {
  return { nativeEvent: { pageX: x, pageY: y } };
}

describe('ImageCropper', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockContext.crop.mockReturnValue(mockContext);
    mockContext.resize.mockReturnValue(mockContext);
    mockContext.renderAsync.mockResolvedValue({ saveAsync: mockSaveAsync });
    mockSaveAsync.mockResolvedValue({ uri: 'file:///crop.webp', width: 500, height: 500 });
    jest.spyOn(Image, 'getSize').mockImplementation((_uri, success) => success(4000, 2000));
  });

  afterEach(() => jest.restoreAllMocks());

  async function setup(props: Partial<Parameters<typeof ImageCropper>[0]> = {}) {
    const ref = createRef<ImageCropperHandle>();
    const onCropChange = jest.fn();
    await render(<ImageCropper ref={ref} src="file:///photo.jpg" onCropChange={onCropChange} {...props} />);
    const frame = screen.getByLabelText('Área de recorte');
    await fireEvent(frame, 'layout', { nativeEvent: { layout: { width: 200, height: 200 } } });
    return { ref, frame, onCropChange };
  }

  test('pans within the covered area and exports the natural-pixel crop', async () => {
    const { ref, frame, onCropChange } = await setup({ maxSize: 500, outputType: 'image/webp', outputQuality: 0.8 });
    await fireEvent(frame, 'responderGrant', event(0, 0));
    await fireEvent(frame, 'responderMove', event(500, 40));
    expect(onCropChange).toHaveBeenLastCalledWith({ zoom: 1, offset: { x: 100, y: 0 } });

    const result = await ref.current?.crop();
    expect(mockManipulate).toHaveBeenCalledWith('file:///photo.jpg');
    expect(mockContext.crop).toHaveBeenCalledWith({ originX: 0, originY: 0, width: 2000, height: 2000 });
    expect(mockContext.resize).toHaveBeenCalledWith({ width: 500, height: 500 });
    expect(mockSaveAsync).toHaveBeenCalledWith({ format: 'webp', compress: 0.8 });
    expect(result).toEqual({ uri: 'file:///crop.webp', width: 500, height: 500 });
  });

  test('zooms with buttons and accessibility actions, clamped to maxZoom, and resets', async () => {
    const { frame, onCropChange } = await setup({ maxZoom: 1.2 });
    await fireEvent.press(screen.getByRole('button', { name: 'Zoom +' }));
    expect(screen.getByText('115%')).toBeTruthy();
    await fireEvent(frame, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(screen.getByText('120%')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Centralizar' }));
    expect(onCropChange).toHaveBeenLastCalledWith({ zoom: 1, offset: { x: 0, y: 0 } });
    await fireEvent.press(screen.getByRole('button', { name: 'Zoom −' }));
    expect(screen.getByText('100%')).toBeTruthy();
  });

  test('resolves null when the image cannot be measured or the export fails', async () => {
    jest.spyOn(Image, 'getSize').mockImplementation((_uri, _success, failure) => failure?.(new Error('x')));
    const { ref } = await setup();
    await expect(ref.current?.crop()).resolves.toBeNull();
    expect(mockManipulate).not.toHaveBeenCalled();
  });

  test('resolves null when the manipulator throws', async () => {
    mockContext.renderAsync.mockRejectedValue(new Error('decode'));
    const { ref } = await setup({ shape: 'circle' });
    await expect(ref.current?.crop()).resolves.toBeNull();
  });
});
