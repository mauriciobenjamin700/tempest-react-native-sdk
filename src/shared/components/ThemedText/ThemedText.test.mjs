import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

globalThis.__DEV__ = true;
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
    if (specifier.startsWith('.') && context.parentURL) {
      const base = path.resolve(path.dirname(context.parentURL.replace('file://', '')), specifier);
      for (const ext of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) {
        try {
          return nextResolve(base + ext, context);
        } catch {}
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith('.css')) {
      return { format: 'module', source: '', shortCircuit: true };
    }
    if (url.endsWith('.tsx')) {
      const code = readFileSync(new URL(url), 'utf8');
      const { outputText } = ts.transpileModule(code, {
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          jsx: ts.JsxEmit.ReactJSX,
          target: ts.ScriptTarget.ES2022,
        },
      });
      return { format: 'module', source: outputText, shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});

test('ThemedText applies explicit themeColor over linkPrimary default color', async () => {
  const { StyleSheet } = await import('react-native-web');
  const { ThemedText } = await import('./index.tsx');

  const html = renderToStaticMarkup(
    React.createElement(ThemedText, { type: 'linkPrimary', themeColor: 'danger' }, 'Delete')
  );
  const inlineColor = html.match(/style="[^"]*color:([^;"]+)/)?.[1];
  const match = html.match(/class="([^"]+)"/);
  assert.ok(match, 'expected rendered class names');
  const classes = match[1].split(' ');
  const sheet = StyleSheet.getSheet().textContent;
  const classColor = classes
    .map((cls) => sheet.match(new RegExp(`\\.${cls}\\{color:([^;\\}]+)`))?.[1])
    .find(Boolean);

  assert.equal(inlineColor ?? classColor, 'rgba(220,38,38,1.00)');
});
