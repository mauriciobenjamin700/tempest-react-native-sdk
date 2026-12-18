/**
 * Loads the web-only CSS custom properties (`--font-display`, `--font-mono`,
 * ...) that the web `Fonts` stacks reference. Native platforms and Jest
 * resolve `globalCss.ts` instead, so no consumer has to transform `.css`.
 */
import './global.css';
