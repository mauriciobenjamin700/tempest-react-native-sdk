import { SHOWCASE_REGISTRY, type ShowcaseItem } from '../data/registry';

const { readFileSync } = jest.requireActual<{
  readFileSync: (path: string, encoding: 'utf8') => string;
}>('fs');
const { join } = jest.requireActual<{ join: (...parts: string[]) => string }>('path');

/**
 * Showcase root, where Jest runs and where `app.json` lives.
 */
const SHOWCASE_ROOT: string = jest.requireActual<{ cwd: () => string }>('process').cwd();

/**
 * Bundle identifier declared in `app.json`: every flow must target it.
 */
const APP_ID: string = JSON.parse(readFileSync(join(SHOWCASE_ROOT, 'app.json'), 'utf8')).expo.ios
  .bundleIdentifier;

/**
 * Every flow file, relative to `.maestro/`.
 */
const FLOW_FILES: readonly string[] = ['smoke.yaml', 'ios-native.yaml', 'catalog.yaml', 'subflows/onboarding.yaml'];

/**
 * Reads one flow file as text.
 *
 * @param name File name relative to `.maestro/`.
 * @returns The YAML source.
 */
function readFlow(name: string): string {
  return readFileSync(join(SHOWCASE_ROOT, '.maestro', name), 'utf8');
}

describe('Maestro flows', () => {
  it('opens every catalog demo, in registry order', () => {
    const linked: string[] = [
      ...readFlow('catalog.yaml').matchAll(/openLink: tempestnativesdk:\/\/components\/([a-z0-9-]+)/g),
    ].map((match: RegExpMatchArray) => match[1]);

    expect(linked).toEqual(SHOWCASE_REGISTRY.map((item: ShowcaseItem) => item.slug));
  });

  it('targets the bundle identifier from app.json in every flow', () => {
    for (const file of FLOW_FILES) {
      expect(readFlow(file).split('\n')[0]).toBe(`appId: ${APP_ID}`);
    }
  });
});
