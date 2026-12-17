import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);
const fontsourceDir = path.dirname(require.resolve('@fontsource/jetbrains-mono/package.json'));

const FONT_400 = fs.readFileSync(
  path.join(fontsourceDir, 'files', 'jetbrains-mono-latin-400-normal.woff2')
);
const FONT_700 = fs.readFileSync(
  path.join(fontsourceDir, 'files', 'jetbrains-mono-latin-700-normal.woff2')
);

/**
 * Subset JetBrains Mono (400 and optionally 700) to only the unique characters
 * rendered inside a given SVG card, returning CSS @font-face rules with base64 woff2.
 */
export async function buildSubsetFontCss(textSamples, { includeBold = true } = {}) {
  const uniqueChars = [...new Set(Array.from(textSamples.join('')))].join('');
  if (!uniqueChars) return '';

  const sub400 = await subsetFont(FONT_400, uniqueChars, { targetFormat: 'woff2' });
  let css = `
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      src: url(data:font/woff2;base64,${sub400.toString('base64')}) format('woff2');
    }`;

  if (includeBold) {
    const sub700 = await subsetFont(FONT_700, uniqueChars, { targetFormat: 'woff2' });
    css += `
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 700;
      src: url(data:font/woff2;base64,${sub700.toString('base64')}) format('woff2');
    }`;
  }

  return css;
}
