import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { createUploadFormData } from '../FileUpload/files';
import { FileUpload, type FileUploadFile } from '../FileUpload';

const mockGetDocumentAsync = jest.fn();

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: (...args: unknown[]) => mockGetDocumentAsync(...args),
}));

const pdf = { uri: 'file:///a.pdf', name: 'a.pdf', size: 2048, mimeType: 'application/pdf' };
const png = { uri: 'file:///b.png', name: 'b.png', size: 10, mimeType: 'image/png' };

beforeEach(() => mockGetDocumentAsync.mockReset());

describe('FileUpload', () => {
  test('opens the picker with the accept filter and appends accepted files', async () => {
    mockGetDocumentAsync.mockResolvedValue({ canceled: false, assets: [png] });
    const onChange = jest.fn();
    await render(<FileUpload value={[pdf]} onChange={onChange} accept="image/*" multiple label="Anexos" />);
    expect(screen.getByText('Anexos')).toBeTruthy();
    expect(screen.getByText('2.0 KB')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Toque para selecionar arquivos' }));
    expect(mockGetDocumentAsync).toHaveBeenCalledWith({ type: ['image/*'], multiple: true, copyToCacheDirectory: true });
    await waitFor(() => expect(onChange).toHaveBeenCalledWith([pdf, png]));
  });

  test('rejects by type and size, and keeps a single file without multiple', async () => {
    mockGetDocumentAsync.mockResolvedValue({ canceled: false, assets: [pdf, png, { ...png, name: 'c.png', size: 5 }] });
    const onChange = jest.fn();
    const onReject = jest.fn();
    await render(<FileUpload value={[]} onChange={onChange} onReject={onReject} accept=".png" maxSize={8} />);
    await fireEvent.press(screen.getByRole('button'));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onReject).toHaveBeenCalledWith([
      { file: pdf, reason: 'type' },
      { file: png, reason: 'size' },
    ]);
    expect(onChange).toHaveBeenCalledWith([{ ...png, name: 'c.png', size: 5 }]);
  });

  test('ignores a cancelled pick, removes a file and honours disabled', async () => {
    mockGetDocumentAsync.mockResolvedValue({ canceled: true, assets: null });
    const onChange = jest.fn();
    const view = await render(<FileUpload value={[pdf, png]} onChange={onChange} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Toque para selecionar arquivos' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Remover a.pdf' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith([png]);

    await view.rerender(<FileUpload value={[]} onChange={onChange} disabled title="Enviar" subtitle="PDF até 5 MB" />);
    expect(screen.getByRole('button', { name: 'Enviar. PDF até 5 MB' })).toBeDisabled();
  });
});

describe('FileUpload picker failures', () => {
  test('reports a rejected picker through onError instead of an unhandled rejection', async () => {
    const failure = new Error('Different document picking in progress');
    mockGetDocumentAsync.mockRejectedValue(failure);
    const onError = jest.fn();
    const onChange = jest.fn();
    await render(<FileUpload value={[]} onChange={onChange} onError={onError} />);
    await fireEvent.press(screen.getByRole('button'));
    await waitFor(() => expect(onError).toHaveBeenCalledWith(failure));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('button')).not.toBeDisabled();
  });

  test('ignores presses while the picker is open', async () => {
    let resolve: (value: unknown) => void = () => undefined;
    mockGetDocumentAsync.mockReturnValue(new Promise((done) => (resolve = done)));
    const onChange = jest.fn();
    await render(<FileUpload value={[]} onChange={onChange} />);
    await fireEvent.press(screen.getByRole('button'));
    await fireEvent.press(screen.getByRole('button'));
    expect(mockGetDocumentAsync).toHaveBeenCalledTimes(1);
    resolve({ canceled: false, assets: [png] });
    await waitFor(() => expect(onChange).toHaveBeenCalledWith([png]));
    mockGetDocumentAsync.mockResolvedValue({ canceled: true, assets: null });
    await fireEvent.press(screen.getByRole('button'));
    expect(mockGetDocumentAsync).toHaveBeenCalledTimes(2);
  });
});

describe('createUploadFormData', () => {
  test('appends native file parts with uri, name and type', () => {
    const append = jest.spyOn(FormData.prototype, 'append');
    const files: FileUploadFile[] = [pdf, { uri: 'file:///x', name: 'x' }];
    createUploadFormData(files, 'docs', { kind: 'receipt' });
    expect(append).toHaveBeenNthCalledWith(1, 'kind', 'receipt');
    expect(append).toHaveBeenNthCalledWith(2, 'docs', { uri: pdf.uri, name: 'a.pdf', type: 'application/pdf' });
    expect(append).toHaveBeenNthCalledWith(3, 'docs', { uri: 'file:///x', name: 'x', type: 'application/octet-stream' });
    append.mockRestore();
  });

  test('names recordings and photos that come without a name', () => {
    const append = jest.spyOn(FormData.prototype, 'append');
    const recording = { uri: 'file:///cache/rec-1.m4a', mimeType: 'audio/mp4', durationMs: 1200 };
    const photo = { uri: 'file:///cache/Camera/photo.jpg', width: 10, height: 10 };
    createUploadFormData([recording, photo]);
    expect(append).toHaveBeenNthCalledWith(1, 'file', {
      uri: 'file:///cache/rec-1.m4a',
      name: 'rec-1.m4a',
      type: 'audio/mp4',
    });
    expect(append).toHaveBeenNthCalledWith(2, 'file', {
      uri: 'file:///cache/Camera/photo.jpg',
      name: 'photo.jpg',
      type: 'image/jpeg',
    });
    append.mockRestore();
  });

  test('appends the browser File on web', () => {
    const original = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const append = jest.spyOn(FormData.prototype, 'append').mockImplementation(() => undefined);
    const file = { name: 'a.pdf' } as unknown as File;
    createUploadFormData([{ ...pdf, file }]);
    expect(append).toHaveBeenCalledWith('file', file, 'a.pdf');
    append.mockRestore();
    Object.defineProperty(Platform, 'OS', { value: original, configurable: true });
  });
});
