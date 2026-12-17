import 'react-native-gesture-handler/jestSetup';
import { createRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Image } from 'react-native';
import { GestureHandlerRootView, State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { IMAGE_CROPPER_GESTURE_TEST_ID } from '../ImageCropper/useCropState';
import { ImageCropper, type ImageCropperHandle } from '../ImageCropper';

const mockContext = {
  crop: jest.fn(),
  resize: jest.fn(),
  renderAsync: jest.fn(),
};
const mockSaveAsync = jest.fn();
const mockManipulate = jest.fn((_src: string) => mockContext);

jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: (src: string) => mockManipulate(src) },
  SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
}));

async function pan(translationX: number, translationY: number, last: State = State.END): Promise<void> {
  await act(async () => {
    fireGestureHandler(getByGestureTestId(IMAGE_CROPPER_GESTURE_TEST_ID), [
      { state: State.BEGAN, translationX: 0, translationY: 0 },
      { state: State.ACTIVE, translationX: 0, translationY: 0 },
      { translationX, translationY },
      { state: last, translationX, translationY },
    ]);
  });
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
    const view = await render(
      <ImageCropper ref={ref} src="file:///photo.jpg" onCropChange={onCropChange} {...props} />,
      {
        wrapper: GestureHandlerRootView,
      }
    );
    const frame = screen.getByLabelText('Área de recorte');
    await fireEvent(frame, 'layout', { nativeEvent: { layout: { width: 200, height: 200 } } });
    return { ref, frame, onCropChange, view };
  }

  test('pans within the covered area and exports the natural-pixel crop', async () => {
    const { ref, frame, onCropChange } = await setup({ maxSize: 500, outputType: 'image/webp', outputQuality: 0.8 });
    expect(frame).toBeTruthy();
    await pan(500, 40);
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

  test('pans again from where the previous drag left the image, even after a cancel', async () => {
    const { onCropChange } = await setup();
    await pan(-30, 0, State.CANCELLED);
    expect(onCropChange).toHaveBeenLastCalledWith({ zoom: 1, offset: { x: -30, y: 0 } });
    await pan(-40, 0);
    expect(onCropChange).toHaveBeenLastCalledWith({ zoom: 1, offset: { x: -70, y: 0 } });
  });

  test('re-clamps the offset when the frame shrinks', async () => {
    const { ref, frame, onCropChange } = await setup();
    await pan(100, 0);
    await fireEvent(frame, 'layout', { nativeEvent: { layout: { width: 100, height: 100 } } });
    expect(onCropChange).toHaveBeenLastCalledWith({ zoom: 1, offset: { x: 50, y: 0 } });
    await ref.current?.crop();
    expect(mockContext.crop).toHaveBeenCalledWith({ originX: 0, originY: 0, width: 2000, height: 2000 });
  });

  test('recentres zoom and offset when src changes', async () => {
    const { ref, view } = await setup();
    await pan(100, 0);
    await fireEvent.press(screen.getByRole('button', { name: 'Zoom +' }));
    expect(screen.getByText('115%')).toBeTruthy();
    await view.rerender(<ImageCropper ref={ref} src="file:///other.jpg" />);
    expect(screen.getByText('100%')).toBeTruthy();
    await ref.current?.crop();
    expect(mockManipulate).toHaveBeenCalledWith('file:///other.jpg');
    expect(mockContext.crop).toHaveBeenCalledWith({ originX: 1000, originY: 0, width: 2000, height: 2000 });
  });

  test('does not export with the previous picture size while the new src is being measured', async () => {
    const { ref, view } = await setup();
    jest.spyOn(Image, 'getSize').mockImplementation(() => undefined);
    await view.rerender(<ImageCropper ref={ref} src="file:///other.jpg" />);
    await expect(ref.current?.crop()).resolves.toBeNull();
    expect(mockManipulate).not.toHaveBeenCalled();
  });

  test('ignores a size that resolves after src already changed', async () => {
    const pending = new Map<string, (width: number, height: number) => void>();
    jest.spyOn(Image, 'getSize').mockImplementation((uri, success) => {
      pending.set(uri, success);
    });
    const { ref, view } = await setup({ src: 'https://a.b/old.jpg' });
    await view.rerender(<ImageCropper ref={ref} src="https://a.b/new.jpg" />);
    await act(async () => pending.get('https://a.b/new.jpg')?.(4000, 2000));
    await act(async () => pending.get('https://a.b/old.jpg')?.(1000, 1000));
    await ref.current?.crop();
    expect(mockManipulate).toHaveBeenCalledWith('https://a.b/new.jpg');
    expect(mockContext.crop).toHaveBeenCalledWith({ originX: 1000, originY: 0, width: 2000, height: 2000 });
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
