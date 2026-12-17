import crypto from 'node:crypto';
import { buildSubsetFontCss } from './fonts.mjs';

export function escXml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function shortHash(input) {
  return crypto.createHash('sha1').update(String(input)).digest('hex').slice(0, 7);
}

/**
 * Deterministic PRNG in [0, 1) from integer/string seed.
 */
export function seededRandom(seed) {
  let h = 2166136261 >>> 0;
  const s = String(seed);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Word-wrap text into lines of at most `maxChars` characters.
 */
export function wrapText(text, maxChars, maxLines = 3) {
  const words = String(text).trim().split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }

  const remainingStart = lines.join(' ').split(/\s+/).filter(Boolean).length;
  if (lines.length < maxLines && current) {
    lines.push(current);
  } else if (lines.length === maxLines && remainingStart < words.length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > maxChars - 3 ? `${last.slice(0, maxChars - 3)}...` : `${last}...`;
  }

  return lines.slice(0, maxLines);
}

/**
 * Format SVG document with subsetted embedded JetBrains Mono font, card frame,
 * CSS animations, and prefers-reduced-motion fallback.
 */
export async function buildSvg({
  width,
  height,
  palette,
  css = '',
  body = '',
  textSamples = [],
  includeBold = true,
  title = '',
}) {
  const fontCss = await buildSubsetFontCss(textSamples, { includeBold });

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escXml(title)}">
  <title>${escXml(title)}</title>
  <style>
    ${fontCss}
    svg {
      font-family: 'JetBrains Mono', monospace;
    }
    text {
      font-family: 'JetBrains Mono', monospace;
    }
    ${css}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="${palette.card}" fill-opacity="${palette.cardFillOpacity ?? 1}" stroke="${palette.border}" stroke-opacity="${palette.borderOpacity ?? 1}" stroke-width="1"/>
  ${body}
</svg>
`;
}

export function renderSampleBadge(x, y, palette) {
  const w = 96;
  const h = 22;
  return `
    <g transform="translate(${x - w}, ${y})">
      <rect width="${w}" height="${h}" rx="4" fill="${palette.badgeBg}" stroke="${palette.border}" stroke-width="1"/>
      <rect x="8" y="8" width="6" height="6" rx="1.5" fill="${palette.squares[3]}"/>
      <text x="19" y="14.5" font-size="10.5" fill="${palette.secondaryText}" font-weight="400">Sample data</text>
    </g>
  `;
}
