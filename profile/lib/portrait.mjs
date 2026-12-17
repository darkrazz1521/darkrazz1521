import sharp from 'sharp';

/**
 * Crop photo to face and sample into a 40x40 grid of 0..6 shade indices,
 * or -1 for transparent/plain background cells.
 */
export async function extractPortraitGrid(avatarPath, gridSize = 40) {
  const img = sharp(avatarPath).ensureAlpha();
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;

  // Detect subject top and horizontal center in upper half to frame the face
  let minY = height;
  let sumX = 0;
  let countX = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const a = data[idx + 3];
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const isForeground = a > 32 && !(r > 246 && g > 246 && b > 246);
      if (isForeground) {
        if (y < minY) minY = y;
        if (y < height * 0.55) {
          sumX += x;
          countX += 1;
        }
      }
    }
  }

  if (minY >= height) minY = 0;
  const centerX = countX > 0 ? Math.round(sumX / countX) : Math.round(width / 2);
  const cropSize = Math.round(Math.min(width, height) * 0.56);
  const top = Math.max(0, Math.min(height - cropSize, minY - Math.round(cropSize * 0.08)));
  const left = Math.max(0, Math.min(width - cropSize, centerX - Math.round(cropSize / 2)));

  const sampled = await sharp(avatarPath)
    .ensureAlpha()
    .extract({ left, top, width: cropSize, height: cropSize })
    .resize(gridSize, gridSize, { kernel: sharp.kernel.lanczos3 })
    .raw()
    .toBuffer();

  const luminances = [];
  const rawCells = [];

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      const i = (row * gridSize + col) * 4;
      const r = sampled[i];
      const g = sampled[i + 1];
      const b = sampled[i + 2];
      const a = sampled[i + 3];

      const isBg = a < 48 || (a > 200 && r > 244 && g > 244 && b > 244);
      if (isBg) {
        rawCells.push({ row, col, isBg: true, lum: 0 });
      } else {
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        rawCells.push({ row, col, isBg: false, lum });
        luminances.push(lum);
      }
    }
  }

  // Stretch contrast using 4th..96th percentile so facial details span all 7 shades
  const sorted = [...luminances].sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.04)] ?? 0;
  const hi = sorted[Math.floor(sorted.length * 0.96)] ?? 255;
  const span = Math.max(1, hi - lo);

  return rawCells.map((cell) => {
    if (cell.isBg) {
      return { row: cell.row, col: cell.col, shade: -1 };
    }
    const norm = Math.max(0, Math.min(1, (cell.lum - lo) / span));
    // shade: 0 = darkest luminance, 6 = brightest luminance
    const shade = Math.min(6, Math.floor(norm * 7));
    return { row: cell.row, col: cell.col, shade };
  });
}
