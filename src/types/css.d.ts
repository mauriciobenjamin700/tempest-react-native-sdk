/**
 * Ambient module for side-effect CSS imports (e.g. `import './global.css'`).
 *
 * Expo generates `expo-env.d.ts` (which pulls in `expo/types`) only at dev
 * time and the file is gitignored, so a clean clone needs this committed
 * declaration for `tsc --noEmit` to resolve `.css` imports.
 */
declare module '*.css';
