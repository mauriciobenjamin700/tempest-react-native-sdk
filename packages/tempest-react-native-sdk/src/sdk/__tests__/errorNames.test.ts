import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import * as vision from '../vision';
import * as tabular from '../tabular';
import * as imaging from '../imaging';

const SRC = path.resolve(__dirname, '../..');

/**
 * List the non-test TypeScript sources under a directory.
 *
 * @param dir Absolute directory.
 * @returns Absolute file paths.
 */
function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sources(full);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

describe('error class names', () => {
  const files = sources(SRC);

  it('never derives name from new.target, which minifiers rename', () => {
    const offenders = files.filter((file) =>
      /=\s*new\.target\.name/.test(readFileSync(file, 'utf8')),
    );
    expect(offenders.map((file) => path.relative(SRC, file))).toEqual([]);
  });

  it('gives every error class a literal name equal to the class name', () => {
    const missing: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      for (const match of text.matchAll(/class (\w+) extends (\w*Error)\b/g)) {
        const name = match[1] as string;
        if (!new RegExp(`name = '${name}'`).test(text)) {
          missing.push(`${path.relative(SRC, file)}: ${name}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it.each([
    ['OrtVisionError', vision.OrtVisionError],
    ['ModelLoadError', vision.ModelLoadError],
    ['InferenceError', vision.InferenceError],
    ['ProviderNotAvailableError', vision.ProviderNotAvailableError],
    ['ImageLoadError', vision.ImageLoadError],
    ['LabelMapError', vision.LabelMapError],
    ['NoDetectionsError', vision.NoDetectionsError],
    ['OrtRuntimeUnavailableError', vision.OrtRuntimeUnavailableError],
    ['TabularError', tabular.TabularError],
    ['ModelFetchError', tabular.ModelFetchError],
    ['ImagingError', imaging.ImagingError],
  ])('%s survives a subclass with no constructor', (expected, Base) => {
    class Renamed extends Base {}
    expect(new Renamed('boom').name).toBe(expected);
  });
});
