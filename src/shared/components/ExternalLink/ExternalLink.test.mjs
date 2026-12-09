import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'react-native') {
      return nextResolve('react-native-web', context);
    }
    if (specifier.startsWith('@/')) {
      const target = path.join(root, 'src', specifier.slice(2));
      for (const ext of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) {
        try {
          return nextResolve(target + ext, context);
        } catch {}
      }
    }
    return nextResolve(specifier, context);
  },
});

test('resolveExternalLinkStyle omits default link style when asChild is true', async () => {
  const mod = await import('./styles.module.ts');

  assert.equal(typeof mod.resolveExternalLinkStyle, 'function');
  assert.equal(mod.resolveExternalLinkStyle(true, undefined), undefined);

  const customStyle = { opacity: 0.8 };
  assert.equal(mod.resolveExternalLinkStyle(true, customStyle), customStyle);
  assert.deepEqual(mod.resolveExternalLinkStyle(false, customStyle), [mod.styles.link, customStyle]);
});
