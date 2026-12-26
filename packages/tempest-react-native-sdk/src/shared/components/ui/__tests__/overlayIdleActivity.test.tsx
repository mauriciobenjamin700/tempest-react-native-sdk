import { fireEvent, render, screen } from '@testing-library/react-native';
import { readdirSync, readFileSync } from 'fs';
import { join, relative } from 'path';
import { Text } from 'react-native';

import { createLogBuffer, LogViewer } from '../../../../services/logger';
import { notifyUserActivity } from '../../../hooks/useIdle';
import { Button } from '../Button';
import { Drawer } from '../Drawer';
import { Modal } from '../Modal';
import { Popover } from '../Popover';

jest.mock('../../../hooks/useIdle', () => ({
  ...jest.requireActual<typeof import('../../../hooks/useIdle')>('../../../hooks/useIdle'),
  notifyUserActivity: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

const notify = jest.mocked(notifyUserActivity);
const SRC = join(__dirname, '..', '..', '..', '..');

/**
 * Lists the non-test TypeScript sources under a directory.
 *
 * @param dir Absolute directory.
 * @returns Absolute file paths.
 */
function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sources(full);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

beforeEach(() => {
  notify.mockClear();
});

describe('SDK overlays report touches to useIdle from their own native window', () => {
  test('Modal', async () => {
    await render(
      <Modal open onClose={jest.fn()} title="Editar">
        <Text>conteúdo</Text>
      </Modal>
    );
    await fireEvent(screen.getByText('conteúdo'), 'touchStart', { nativeEvent: {} });
    expect(notify).toHaveBeenCalledTimes(1);
  });

  test('Drawer', async () => {
    await render(
      <Drawer open onClose={jest.fn()} title="Filtros">
        <Text>filtros</Text>
      </Drawer>
    );
    await fireEvent(screen.getByText('filtros', { includeHiddenElements: true }), 'touchStart', { nativeEvent: {} });
    expect(notify).toHaveBeenCalledTimes(1);
  });

  test('Popover (FloatingLayer)', async () => {
    await render(
      <Popover trigger={<Button label="Abrir" />} open>
        <Text>painel</Text>
      </Popover>
    );
    await fireEvent(screen.getByText('painel', { includeHiddenElements: true }), 'touchStart', { nativeEvent: {} });
    expect(notify).toHaveBeenCalledTimes(1);
  });

  test('LogViewer', async () => {
    const buffer = createLogBuffer();
    buffer.push({ level: 'info', message: '[http] GET /items', timestamp: 1000 });
    await render(<LogViewer buffer={buffer} visible onClose={jest.fn()} />);
    await fireEvent(screen.getByText('[http] GET /items'), 'touchStart', { nativeEvent: {} });
    expect(notify).toHaveBeenCalledTimes(1);
  });

  test('no SDK source renders React Native Modal without the activity boundary', () => {
    const offenders = sources(SRC)
      .filter((file) => /import\s*{[^}]*\bModal\b[^}]*}\s*from\s*'react-native'/.test(readFileSync(file, 'utf8')))
      .map((file) => relative(SRC, file).split('\\').join('/'));
    expect(offenders).toEqual(['shared/components/ui/internal/ActivityModal.tsx']);
  });
});
