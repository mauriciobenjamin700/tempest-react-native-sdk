import { act, renderHook, waitFor } from '@testing-library/react-native';
import React, { type PropsWithChildren } from 'react';
import { Linking } from 'react-native';

import { createExpoImagePickerAdapter, mapExpoPermissionStatus } from '../expoImagePickerAdapter';
import { createMockCameraAdapter } from '../mockCameraAdapter';
import { type CameraAdapter, type CapturedMedia } from '../types';
import { CameraContext, useCamera } from '../../../shared/hooks/useCamera';

const mockPicker = {
  CameraType: { back: 'back', front: 'front' },
  getCameraPermissionsAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  getMediaLibraryPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
};

jest.mock('expo-image-picker', () => mockPicker);

describe('createMockCameraAdapter', () => {
  test('transitions from undetermined to granted and captures mock media', async () => {
    const customMedia: CapturedMedia = {
      uri: 'mock://tempest/custom.jpg',
      width: 800,
      height: 600,
      mimeType: 'image/jpeg',
    };
    const adapter = createMockCameraAdapter({ mockMedia: customMedia });

    expect(await adapter.isAvailable()).toBe(true);
    expect(await adapter.getPermissionStatus()).toBe('undetermined');

    expect(await adapter.requestPermission()).toBe('granted');
    expect(await adapter.getPermissionStatus()).toBe('granted');

    const captured = await adapter.capturePhoto({ facing: 'front', base64: true });
    expect(captured).toEqual({
      ...customMedia,
      base64: 'bW9jay1pbWFnZQ==',
    });
  });

  test('returns null once when cancelNext is true then succeeds on next capture', async () => {
    const adapter = createMockCameraAdapter({
      initialStatus: 'granted',
      cancelNext: true,
    });

    expect(await adapter.capturePhoto()).toBeNull();
    const second = await adapter.capturePhoto();
    expect(second).not.toBeNull();
    expect(second?.uri).toContain('mock://');
  });

  test('keeps blocked status on requestPermission and rejects capturePhoto', async () => {
    const adapter = createMockCameraAdapter({ initialStatus: 'blocked' });

    expect(await adapter.getPermissionStatus()).toBe('blocked');
    expect(await adapter.requestPermission()).toBe('blocked');
    await expect(adapter.capturePhoto()).rejects.toThrow(/blocked/i);
  });

  test('handles unavailable device safely', async () => {
    const adapter = createMockCameraAdapter({ available: false });

    expect(await adapter.isAvailable()).toBe(false);
    expect(await adapter.requestPermission()).toBe('denied');
    await expect(adapter.capturePhoto()).rejects.toThrow(/not available/i);
  });

  test('pickFromLibrary returns media and respects cancelNext', async () => {
    const adapter = createMockCameraAdapter({ cancelNext: true });

    expect(await adapter.pickFromLibrary?.()).toBeNull();
    const picked = await adapter.pickFromLibrary?.();
    expect(picked?.uri).toBe('mock://tempest-camera/photo-1.jpg');
  });
});

describe('createExpoImagePickerAdapter', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('mapExpoPermissionStatus maps granted, blocked, undetermined, and denied', () => {
    expect(
      mapExpoPermissionStatus({ granted: true, status: 'granted', canAskAgain: true })
    ).toBe('granted');
    expect(
      mapExpoPermissionStatus({ granted: false, status: 'denied', canAskAgain: false })
    ).toBe('blocked');
    expect(
      mapExpoPermissionStatus({
        granted: false,
        status: 'undetermined',
        canAskAgain: true,
      })
    ).toBe('undetermined');
    expect(
      mapExpoPermissionStatus({ granted: false, status: 'denied', canAskAgain: true })
    ).toBe('denied');
  });

  test('lazy-loads expo-image-picker, maps blocked status, handles cancel, and opens settings', async () => {
    const openSettingsSpy = jest
      .spyOn(Linking, 'openSettings')
      .mockResolvedValue(undefined);

    const adapter = createExpoImagePickerAdapter();

    mockPicker.getCameraPermissionsAsync.mockResolvedValueOnce({
      granted: false,
      status: 'denied',
      canAskAgain: false,
    });
    expect(await adapter.getPermissionStatus()).toBe('blocked');

    mockPicker.getCameraPermissionsAsync.mockResolvedValueOnce({
      granted: true,
      status: 'granted',
      canAskAgain: true,
    });
    expect(await adapter.isAvailable()).toBe(true);

    mockPicker.getCameraPermissionsAsync.mockRejectedValueOnce(
      new Error('native unavailable')
    );
    expect(await adapter.isAvailable()).toBe(false);

    mockPicker.getCameraPermissionsAsync.mockResolvedValueOnce({
      granted: false,
      status: 'undetermined',
      canAskAgain: true,
    });
    mockPicker.requestCameraPermissionsAsync.mockResolvedValueOnce({
      granted: true,
      status: 'granted',
      canAskAgain: true,
    });
    mockPicker.launchCameraAsync.mockResolvedValueOnce({
      canceled: true,
      assets: null,
    });
    expect(await adapter.capturePhoto({ facing: 'back', quality: 0.8 })).toBeNull();

    mockPicker.getCameraPermissionsAsync.mockResolvedValueOnce({
      granted: true,
      status: 'granted',
      canAskAgain: true,
    });
    mockPicker.launchCameraAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [
        {
          uri: 'file:///captured.jpg',
          width: 1200,
          height: 900,
          mimeType: 'image/jpeg',
          fileSize: 99999,
          base64: null,
        },
      ],
    });
    expect(await adapter.capturePhoto({ facing: 'front' })).toEqual({
      uri: 'file:///captured.jpg',
      width: 1200,
      height: 900,
      mimeType: 'image/jpeg',
      fileSize: 99999,
    });

    mockPicker.getCameraPermissionsAsync.mockResolvedValueOnce({
      granted: false,
      status: 'denied',
      canAskAgain: false,
    });
    await expect(adapter.capturePhoto()).rejects.toThrow(/blocked/i);

    await adapter.openSettings();
    expect(openSettingsSpy).toHaveBeenCalledTimes(1);
  });

  test('returns isAvailable false safely when native module cannot be loaded', async () => {
    const missingAdapter = createExpoImagePickerAdapter(() => null);
    expect(await missingAdapter.isAvailable()).toBe(false);
    expect(await missingAdapter.getPermissionStatus()).toBe('denied');
    expect(await missingAdapter.requestPermission()).toBe('denied');
    await expect(missingAdapter.capturePhoto()).rejects.toThrow(/unavailable/i);

    const throwingAdapter = createExpoImagePickerAdapter(() => {
      throw new Error('module not found');
    });
    expect(await throwingAdapter.isAvailable()).toBe(false);
    expect(await throwingAdapter.getPermissionStatus()).toBe('denied');
  });
});

describe('useCamera hook', () => {
  test('uses CameraContext adapter, requests permission, captures, and clears', async () => {
    const adapter = createMockCameraAdapter({
      initialStatus: 'undetermined',
      mockMedia: { uri: 'mock://hook/photo.jpg', width: 640, height: 480 },
    });

    const wrapper = ({ children }: PropsWithChildren) =>
      React.createElement(CameraContext.Provider, { value: adapter }, children);

    const { result } = await renderHook(() => useCamera(), { wrapper });

    await waitFor(() => {
      expect(result.current.isAvailable).toBe(true);
    });
    expect(result.current.adapter).toBe(adapter);
    expect(result.current.status).toBe('undetermined');

    await act(async () => {
      const next = await result.current.requestPermission();
      expect(next).toBe('granted');
    });
    expect(result.current.status).toBe('granted');

    await act(async () => {
      const media = await result.current.capturePhoto({ quality: 0.9 });
      expect(media?.uri).toBe('mock://hook/photo.jpg');
    });

    expect(result.current.lastCapture).toEqual({
      uri: 'mock://hook/photo.jpg',
      width: 640,
      height: 480,
    });
    expect(result.current.isCapturing).toBe(false);
    expect(result.current.error).toBeNull();

    await act(async () => {
      result.current.clearCapture();
    });
    expect(result.current.lastCapture).toBeNull();
  });

  test('supports overrideAdapter, cancel returning null, and blocked/error states', async () => {
    const contextAdapter = createMockCameraAdapter({ initialStatus: 'granted' });
    const blockedAdapter = createMockCameraAdapter({ initialStatus: 'blocked' });
    const openSettingsSpy = jest.spyOn(blockedAdapter, 'openSettings');

    const wrapper = ({ children }: PropsWithChildren) =>
      React.createElement(
        CameraContext.Provider,
        { value: contextAdapter },
        children
      );

    const { result } = await renderHook(() => useCamera(blockedAdapter), {
      wrapper,
    });

    await waitFor(() => {
      expect(result.current.status).toBe('blocked');
    });
    expect(result.current.adapter).toBe(blockedAdapter);

    await act(async () => {
      const media = await result.current.capturePhoto();
      expect(media).toBeNull();
    });

    expect(result.current.error).toMatch(/blocked/i);
    expect(result.current.lastCapture).toBeNull();
    expect(result.current.isCapturing).toBe(false);

    await act(async () => {
      await result.current.openSettings();
    });
    expect(openSettingsSpy).toHaveBeenCalledTimes(1);

    const cancelingAdapter = createMockCameraAdapter({
      initialStatus: 'granted',
      cancelNext: true,
    });
    const { result: cancelResult } = await renderHook(() =>
      useCamera(cancelingAdapter)
    );

    await waitFor(() => {
      expect(cancelResult.current.status).toBe('granted');
    });

    await act(async () => {
      const canceled = await cancelResult.current.capturePhoto();
      expect(canceled).toBeNull();
    });

    expect(cancelResult.current.error).toBeNull();
    expect(cancelResult.current.lastCapture).toBeNull();
  });

  test('supports pickFromLibrary and handles adapters without pickFromLibrary', async () => {
    const adapterWithLibrary = createMockCameraAdapter({
      initialStatus: 'granted',
      mockMedia: { uri: 'mock://library/image.png', mimeType: 'image/png' },
    });

    const { result } = await renderHook(() => useCamera(adapterWithLibrary));

    await waitFor(() => {
      expect(result.current.isAvailable).toBe(true);
    });

    await act(async () => {
      const picked = await result.current.pickFromLibrary();
      expect(picked?.uri).toBe('mock://library/image.png');
    });
    expect(result.current.lastCapture?.uri).toBe('mock://library/image.png');

    const minimalAdapter: CameraAdapter = {
      isAvailable: async () => true,
      getPermissionStatus: async () => 'granted',
      requestPermission: async () => 'granted',
      openSettings: async () => {},
      capturePhoto: async () => null,
    };

    const { result: minimalResult } = await renderHook(() =>
      useCamera(minimalAdapter)
    );

    await waitFor(() => {
      expect(minimalResult.current.isAvailable).toBe(true);
    });

    await act(async () => {
      const picked = await minimalResult.current.pickFromLibrary();
      expect(picked).toBeNull();
    });
    expect(minimalResult.current.error).toMatch(/not supported/i);
  });
});
