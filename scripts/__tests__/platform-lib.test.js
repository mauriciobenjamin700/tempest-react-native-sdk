const { checkFile, extractSpecifiers, resolveSpecifier } = require('../platform-lib.cjs');

describe('extractSpecifiers', () => {
  it('finds static, dynamic, require, re-export and jest.mock specifiers', () => {
    const source = [
      "import { A } from '@/ios';",
      "import './side-effect';",
      "export { B } from \"../android/B\";",
      "const C = require('@/ios/C');",
      "const D = import('@/android/D');",
      "jest.mock('@/ios/haptics', () => ({}));",
    ].join('\n');

    expect(extractSpecifiers(source)).toEqual([
      '@/ios',
      './side-effect',
      '../android/B',
      '@/ios/C',
      '@/android/D',
      '@/ios/haptics',
    ]);
  });
});

describe('resolveSpecifier', () => {
  it('maps the alias and relative paths to repo paths and ignores packages', () => {
    expect(resolveSpecifier('src/sdk/index.ts', '@/ios')).toBe('src/ios');
    expect(resolveSpecifier('src/sdk/index.ts', './ios')).toBe('src/sdk/ios');
    expect(resolveSpecifier('src/features/x/a.tsx', '../../ios/index.ts')).toBe('src/ios');
    expect(resolveSpecifier('src/a.ts', 'expo-haptics')).toBeNull();
  });
});

describe('checkFile', () => {
  it('rejects imports of src/ios and src/android from outside them', () => {
    const source = "import { A } from '@/ios';\nimport { B } from '../../android/B';";

    const violations = checkFile('src/features/demo/index.tsx', source);

    expect(violations).toHaveLength(2);
    expect(violations[0]).toContain("'@/ios'");
    expect(violations[1]).toContain("'../../android/B'");
  });

  it('allows the platform folder itself and its sdk entry', () => {
    expect(checkFile('src/ios/DatePicker/index.tsx', "import { x } from '@/ios/internal';")).toEqual([]);
    expect(checkFile('src/sdk/ios.ts', "export * from '@/ios';")).toEqual([]);
    expect(checkFile('src/sdk/android.ts', "export * from '@/android';")).toEqual([]);
  });

  it('does not let one platform entry import the other platform', () => {
    expect(checkFile('src/sdk/ios.ts', "export * from '@/android';")).toHaveLength(1);
  });

  it('keeps the root entry free of the platform entries', () => {
    expect(checkFile('src/sdk/index.ts', "export * from './ios';")).toHaveLength(1);
    expect(checkFile('src/sdk/index.ts', "export * from '@/sdk/android';")).toHaveLength(1);
  });

  it('keeps the platform entries out of everything the root entry can reach', () => {
    const source = "import { Switch } from '@/sdk/ios';";

    expect(checkFile('src/shared/components/ui/Card/index.tsx', source)).toHaveLength(1);
    expect(checkFile('src/android/Switch/index.tsx', source)).toHaveLength(1);
    expect(checkFile('src/sdk/index.ts', source)).toHaveLength(1);
    expect(checkFile('src/app/index.tsx', source)).toEqual([]);
    expect(checkFile('src/sdk/__tests__/iosApi.test.ts', source)).toEqual([]);
  });

  it('lets regular code use the public platform entry', () => {
    expect(checkFile('src/features/demo/index.tsx', "import { A } from '@/sdk/ios';")).toEqual([]);
  });

  it('lets test files import the platform test doubles under __mocks__ only', () => {
    const mock = "jest.mock('@expo/ui/jetpack-compose', () => require('@/android/__mocks__/jetpackCompose'));";

    expect(checkFile('src/features/demo/__tests__/Demo.test.tsx', mock)).toEqual([]);
    expect(checkFile('src/sdk/__tests__/androidApi.test.ts', "import x from '../../android/__mocks__/m';")).toEqual([]);
    expect(checkFile('src/features/demo/index.tsx', mock)).toHaveLength(1);
    expect(checkFile('src/features/demo/__tests__/Demo.test.tsx', "import { A } from '@/android';")).toHaveLength(1);
  });
});
