import { type Href, useRouter } from 'expo-router';
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler } from 'react-native';

import {
  CameraCaptureError,
  type CameraBarcodeResult,
  type CameraFlashMode,
  type CameraLightReading,
  type CameraPicture,
  type CameraPreviewHandle,
} from 'tempest-react-native-sdk/camera';
import { measurePhotoLuminance } from 'tempest-react-native-sdk/imaging';

export const MIN_PHOTO_LUMINANCE = 70;

export type CameraMode = 'photo' | 'qr';

export type LuminanceState =
  | { status: 'idle' }
  | { status: 'measuring' }
  | { status: 'done'; value: number }
  | { status: 'error' };

function formatCaptureError(caught: unknown): string {
  if (caught instanceof CameraCaptureError) {
    if (caught.code === 'not-ready') {
      return 'A câmera ainda está abrindo. Tente de novo.';
    }
    if (caught.code === 'permission') {
      return 'Permita o uso da câmera para tirar fotos.';
    }
    if (caught.code === 'unavailable') {
      return 'Câmera indisponível neste aparelho.';
    }
  }
  return 'Não foi possível tirar a foto. Tente de novo.';
}

/**
 * State and actions for the full-screen showcase camera screen.
 */
export function useCameraScreen(cameraRef: RefObject<CameraPreviewHandle | null>) {
  const router = useRouter();
  const capturingRef = useRef(false);
  const measureTokenRef = useRef(0);
  const mountedRef = useRef(true);

  const [mode, setMode] = useState<CameraMode>('photo');
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [flash, setFlash] = useState<CameraFlashMode>('off');
  const [light, setLight] = useState<CameraLightReading | null>(null);
  const [lastBarcode, setLastBarcode] = useState<CameraBarcodeResult | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reviewPhoto, setReviewPhoto] = useState<CameraPicture | null>(null);
  const [lastPhoto, setLastPhoto] = useState<CameraPicture | null>(null);
  const [luminance, setLuminance] = useState<LuminanceState>({ status: 'idle' });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      measureTokenRef.current += 1;
    };
  }, []);

  const measure = useCallback((photo: CameraPicture) => {
    const token = ++measureTokenRef.current;
    setLuminance({ status: 'measuring' });
    measurePhotoLuminance(photo.uri).then(
      (value) => {
        if (mountedRef.current && measureTokenRef.current === token) {
          setLuminance({ status: 'done', value });
        }
      },
      () => {
        if (mountedRef.current && measureTokenRef.current === token) {
          setLuminance({ status: 'error' });
        }
      },
    );
  }, []);

  const retake = useCallback(() => {
    measureTokenRef.current += 1;
    setReviewPhoto(null);
    setLuminance({ status: 'idle' });
  }, []);

  useEffect(() => {
    if (!reviewPhoto) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      retake();
      return true;
    });
    return () => subscription.remove();
  }, [reviewPhoto, retake]);

  const takePicture = useCallback(async () => {
    if (capturingRef.current) return;
    const camera = cameraRef.current;
    if (!camera) return;

    capturingRef.current = true;
    setIsCapturing(true);
    setError(null);
    try {
      const photo = await camera.takePicture({ quality: 0.8 });
      if (!mountedRef.current) return;
      setReviewPhoto(photo);
      measure(photo);
    } catch (caught) {
      if (!mountedRef.current) return;
      setError(formatCaptureError(caught));
    } finally {
      capturingRef.current = false;
      if (mountedRef.current) {
        setIsCapturing(false);
      }
    }
  }, [cameraRef, measure]);

  const usePhoto = useCallback(() => {
    if (!reviewPhoto) return;
    measureTokenRef.current += 1;
    setLastPhoto(reviewPhoto);
    setReviewPhoto(null);
    setLuminance({ status: 'idle' });
  }, [reviewPhoto]);

  const openLastPhoto = useCallback(() => {
    if (!lastPhoto) return;
    setError(null);
    setReviewPhoto(lastPhoto);
    measure(lastPhoto);
  }, [lastPhoto, measure]);

  const selectMode = useCallback(
    (nextMode: CameraMode) => {
      if (nextMode === mode) return;
      setMode(nextMode);
      setLight(null);
      setError(null);
      setLastBarcode(null);
      if (nextMode === 'qr') {
        setFlash('off');
      }
    },
    [mode],
  );

  const cycleFlash = useCallback(() => {
    setFlash((prev) => {
      const next: CameraFlashMode = prev === 'off' ? 'on' : prev === 'on' ? 'auto' : 'off';
      if (next !== 'off') {
        setLight(null);
      }
      return next;
    });
  }, []);

  const toggleFacing = useCallback(() => {
    setFacing((prev) => (prev === 'back' ? 'front' : 'back'));
    setLight(null);
  }, []);

  const handleBarcodeScanned = useCallback((result: CameraBarcodeResult) => {
    setLastBarcode((prev) => prev ?? result);
  }, []);

  const clearBarcode = useCallback(() => {
    setLastBarcode(null);
  }, []);

  const close = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)' as Href);
    }
  }, [router]);

  return {
    mode,
    facing,
    flash,
    light,
    lastBarcode,
    isCapturing,
    error,
    reviewPhoto,
    lastPhoto,
    luminance,
    setLight,
    takePicture,
    retake,
    usePhoto,
    openLastPhoto,
    selectMode,
    cycleFlash,
    toggleFacing,
    handleBarcodeScanned,
    clearBarcode,
    close,
  };
}
