import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cardsDir = path.join(__dirname, 'cards');

function assertWellFormedXml(svgText, fileName) {
  // Basic strict XML tag balance & attribute checks
  if (!svgText.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) {
    throw new Error(`${fileName}: missing XML declaration`);
  }
  if (!/<svg\b[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"[^>]*>/.test(svgText)) {
    throw new Error(`${fileName}: missing SVG namespace`);
  }
  if (!svgText.includes('data:font/woff2;base64,')) {
    throw new Error(`${fileName}: missing embedded subsetted JetBrains Mono woff2`);
  }
  if (!svgText.includes('prefers-reduced-motion: reduce')) {
    throw new Error(`${fileName}: missing prefers-reduced-motion rule`);
  }
  if (/<script\b/i.test(svgText) || /on(load|click|mouseover)\s*=/i.test(svgText)) {
    throw new Error(`${fileName}: disallowed JavaScript found`);
  }
  if (/:hover\b/i.test(svgText)) {
    throw new Error(`${fileName}: disallowed :hover selector found`);
  }
  // Check no external URLs (allow xmlns SVG/W3C namespace only)
  const strippedNs = svgText.replaceAll('http://www.w3.org/2000/svg', '');
  if (/https?:\/\//i.test(strippedNs)) {
    throw new Error(`${fileName}: unexpected external URL reference`);
  }

  // Verify XML tag stack balance (strip style/title inner text so CSS/text '>' doesn't confuse regex)
  const tagRegex = /<\/?([a-zA-Z0-9:_-]+)(?:\s+[^>]*?)?(\/?)>/g;
  const stack = [];
  const noHeader = svgText
    .replace(/<\?[\s\S]*?\?>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<style>[\s\S]*?<\/style>/g, '<style></style>')
    .replace(/<title>[\s\S]*?<\/title>/g, '<title></title>');
  let m;
  while ((m = tagRegex.exec(noHeader)) !== null) {
    const full = m[0];
    const tag = m[1];
    const selfClosing = m[2] === '/';
    if (full.startsWith('</')) {
      const top = stack.pop();
      if (top !== tag) {
        throw new Error(`${fileName}: mismatched closing tag </${tag}> (expected </${top}>)`);
      }
    } else if (!selfClosing) {
      stack.push(tag);
    }
  }
  if (stack.length > 0) {
    throw new Error(`${fileName}: unclosed tags: ${stack.join(', ')}`);
  }
}

async function main() {
  const files = fs.readdirSync(cardsDir).filter((f) => f.endsWith('.svg')).sort();
  if (files.length === 0) {
    throw new Error('No SVG files found in profile/cards/');
  }

  for (const file of files) {
    const fullPath = path.join(cardsDir, file);
    const content = fs.readFileSync(fullPath, 'utf8');
    assertWellFormedXml(content, file);
    const meta = await sharp(Buffer.from(content)).metadata();
    if (!meta.width || !meta.height) {
      throw new Error(`${file}: sharp failed to parse SVG dimensions`);
    }
  }

  console.log(`Validated ${files.length} SVG files: all well-formed, rasterizable, JS-free, hover-free, with embedded font and reduced-motion support.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
