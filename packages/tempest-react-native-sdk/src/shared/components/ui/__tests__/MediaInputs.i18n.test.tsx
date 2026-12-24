import 'react-native-gesture-handler/jestSetup';
import { render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Image } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { FileUpload, type FileUploadProps } from '../FileUpload';
import { ImageCropper, type ImageCropperProps } from '../ImageCropper';
import { SignaturePad, type SignaturePadProps } from '../SignaturePad';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: jest.fn() },
  SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
}));

const root = (ui: ReactElement) => <GestureHandlerRootView>{ui}</GestureHandlerRootView>;
const pad = (props: Partial<SignaturePadProps> = {}) => root(<SignaturePad width={200} {...props} />);
const upload = (props: Partial<FileUploadProps> = {}) => (
  <FileUpload value={[{ uri: 'file:///a.pdf', name: 'a.pdf' }]} onChange={jest.fn()} {...props} />
);
const cropper = (props: Partial<ImageCropperProps> = {}) => root(<ImageCropper src="file:///p.png" {...props} />);

describe('SignaturePad i18n', () => {
  it('speaks pt-BR with no provider', async () => {
    await render(pad());
    expect(screen.getByLabelText('Assinatura')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Limpar' })).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', pad()));
    expect(screen.getByLabelText('Signature')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeTruthy();
  });

  it('lets the app catalog override the tempest key', async () => {
    await render(withLocale('es', pad(), { es: { 'tempest.signaturePad.clear': 'Borrar' } }));
    expect(screen.getByRole('button', { name: 'Borrar' })).toBeTruthy();
  });

  it('gives the locale prop and the label props precedence', async () => {
    await render(withLocale('pt-BR', pad({ locale: 'en' })));
    expect(screen.getByRole('button', { name: 'Clear' })).toBeTruthy();
    await render(withLocale('en', pad({ clearLabel: 'Apagar' })));
    expect(screen.getByRole('button', { name: 'Apagar' })).toBeTruthy();
  });
});

describe('FileUpload i18n', () => {
  it('speaks pt-BR with no provider', async () => {
    await render(upload());
    expect(screen.getByRole('button', { name: 'Toque para selecionar arquivos' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remover a.pdf' })).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', upload()));
    expect(screen.getByRole('button', { name: 'Tap to select files' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove a.pdf' })).toBeTruthy();
  });

  it('lets the app catalog override the tempest key', async () => {
    await render(withLocale('es', upload(), { es: { 'tempest.upload.remove': 'Quitar {name}' } }));
    expect(screen.getByRole('button', { name: 'Quitar a.pdf' })).toBeTruthy();
  });

  it('gives the locale prop and the title prop precedence', async () => {
    await render(withLocale('pt-BR', upload({ locale: 'en' })));
    expect(screen.getByRole('button', { name: 'Remove a.pdf' })).toBeTruthy();
    await render(withLocale('en', upload({ title: 'Anexar' })));
    expect(screen.getByRole('button', { name: 'Anexar' })).toBeTruthy();
  });
});

describe('ImageCropper i18n', () => {
  beforeEach(() => {
    jest.spyOn(Image, 'getSize').mockImplementation((_uri, success) => success(400, 200));
  });

  afterEach(() => jest.restoreAllMocks());

  it('speaks pt-BR with no provider', async () => {
    await render(cropper());
    expect(screen.getByRole('adjustable', { name: 'Área de recorte' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Centralizar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Zoom +' })).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', cropper()));
    expect(screen.getByRole('adjustable', { name: 'Crop area' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeTruthy();
  });

  it('lets the app catalog override the tempest key', async () => {
    await render(withLocale('es', cropper(), { es: { 'tempest.imageCropper.reset': 'Centrar' } }));
    expect(screen.getByRole('button', { name: 'Centrar' })).toBeTruthy();
  });

  it('gives the locale prop and the label prop precedence', async () => {
    await render(withLocale('pt-BR', cropper({ locale: 'en' })));
    expect(screen.getByRole('button', { name: 'Center' })).toBeTruthy();
    await render(withLocale('en', cropper({ label: 'Recorte' })));
    expect(screen.getByRole('adjustable', { name: 'Recorte' })).toBeTruthy();
  });
});
