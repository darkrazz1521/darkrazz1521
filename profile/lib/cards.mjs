import { escXml, shortHash, seededRandom, wrapText, buildSvg, renderSampleBadge } from './svg.mjs';
import { renderIcon } from './icons.mjs';
import { buildPixelTextGrid } from './pixelFont.mjs';
import { extractPortraitGrid } from './portrait.mjs';
import { computeStreaks, formatDateRange } from './sampleData.mjs';

const CYCLE = '12s';

const BASE_POP_KEYFRAMES = `
  @keyframes popIn {
    0% { opacity: 0; transform: scale(0.35); }
    4% { opacity: 1; transform: scale(1); }
    80% { opacity: 1; transform: scale(1); }
    86% { opacity: 0; transform: scale(0.35); }
    100% { opacity: 0; transform: scale(0.35); }
  }
  @keyframes fadeSlide {
    0% { opacity: 0; transform: translateY(8px); }
    5% { opacity: 1; transform: translateY(0); }
    80% { opacity: 1; transform: translateY(0); }
    86% { opacity: 0; transform: translateY(4px); }
    100% { opacity: 0; transform: translateY(4px); }
  }
`;

export async function renderHeaderCard(config, palette, mode, avatarGrid) {
  const width = 1280;
  const height = 420;
  const textSamples = [config.name, config.role, config.location, `@${config.username}`];

  // Left: 40x40 portrait grid in 360x360 box
  const gridOriginX = 18;
  const gridOriginY = 30;
  const cellPitch = 9;
  const sqSize = 7.4;

  const portraitRects = avatarGrid
    .map((cell) => {
      const x = (gridOriginX + cell.col * cellPitch).toFixed(1);
      const y = (gridOriginY + cell.row * cellPitch).toFixed(1);
      const delay = ((cell.row + cell.col) * 0.017).toFixed(3);
      let fill;
      let opacityAttr = '';
      if (cell.shade === -1) {
        fill = palette.squares[0];
        opacityAttr = mode === 'dark' ? ' opacity="0.42"' : ' opacity="0.5"';
      } else {
        const shadeIdx = mode === 'light' ? 6 - cell.shade : cell.shade;
        fill = palette.portraitShades[shadeIdx];
      }
      return `<rect class="pop" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="1.8" fill="${fill}"${opacityAttr} style="animation-delay:${delay}s"/>`;
    })
    .join('');

  // Right: 5x7 pixel font on random contribution graph -> lights up left-to-right -> soft light sweep
  const { grid: nameGrid, cols, rows } = buildPixelTextGrid(config.name, 53, 11);
  const rightX = 406;
  const nameTopY = 52;
  const maxGridW = 856;
  const pitch = Math.min(15.5, maxGridW / cols);
  const nSqSize = (pitch * 0.83).toFixed(2);
  const rng = seededRandom(`header-grid-${config.username}`);

  const bgSquares = [];
  const nameSquares = [];
  const sweepSquares = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (rightX + c * pitch).toFixed(1);
      const y = (nameTopY + r * pitch).toFixed(1);
      const roll = rng();
      const randLevel = roll > 0.84 ? 2 : roll > 0.52 ? 1 : 0;
      const bgDelay = (c * 0.012 + r * 0.015).toFixed(3);

      bgSquares.push(
        `<rect class="grid-bg" x="${x}" y="${y}" width="${nSqSize}" height="${nSqSize}" rx="2.4" fill="${palette.squares[randLevel]}" style="animation-delay:${bgDelay}s"/>`
      );

      if (nameGrid[r][c]) {
        const litDelay = (c * 0.021).toFixed(3);
        const litFill = mode === 'light' ? palette.squares[4] : palette.squares[4];
        nameSquares.push(
          `<rect class="name-px" x="${x}" y="${y}" width="${nSqSize}" height="${nSqSize}" rx="2.4" fill="${litFill}" style="animation-delay:${litDelay}s"/>`
        );
        sweepSquares.push(
          `<rect class="sweep-px" x="${x}" y="${y}" width="${nSqSize}" height="${nSqSize}" rx="2.4" fill="${palette.glow}" style="animation-delay:${litDelay}s"/>`
        );
      }
    }
  }

  // Role & location below the grid
  const roleY = nameTopY + rows * pitch + 42;
  const roleLines = wrapText(config.role, 58, 2);
  const roleSvg = roleLines
    .map(
      (line, idx) =>
        `<text class="meta-text" x="${rightX}" y="${roleY + idx * 28}" font-size="19" font-weight="400" fill="${palette.text}" style="animation-delay:${(0.8 + idx * 0.1).toFixed(2)}s">${escXml(line)}</text>`
    )
    .join('');

  const metaY = roleY + roleLines.length * 28 + 26;
  const badgeX = rightX + 46 + config.location.length * 9;
  const locationSvg = `
    <g class="meta-text" style="animation-delay:1.05s">
      <rect x="${rightX}" y="${metaY - 14}" width="18" height="18" rx="4" fill="${palette.badgeBg}" stroke="${palette.border}" stroke-width="1"/>
      <rect x="${rightX + 5}" y="${metaY - 9}" width="8" height="8" rx="2" fill="${palette.squares[3]}"/>
      <text x="${rightX + 26}" y="${metaY}" font-size="14.5" fill="${palette.secondaryText}">${escXml(config.location)}</text>
      <rect x="${badgeX}" y="${metaY - 16}" width="${config.username.length * 9 + 26}" height="24" rx="5" fill="${palette.badgeBg}" stroke="${palette.border}" stroke-width="1"/>
      <text x="${badgeX + 13}" y="${metaY}" font-size="13.5" fill="${palette.secondaryText}">@${escXml(config.username)}</text>
    </g>
  `;

  const css = `
    ${BASE_POP_KEYFRAMES}
    .pop {
      transform-box: fill-box;
      transform-origin: center;
      animation: popIn ${CYCLE} cubic-bezier(0.2, 0.8, 0.2, 1) infinite both;
    }
    .grid-bg {
      opacity: 0.25;
      transform-box: fill-box;
      transform-origin: center;
      animation: bgGridPulse ${CYCLE} ease-in-out infinite both;
    }
    .name-px {
      opacity: 1;
      transform-box: fill-box;
      transform-origin: center;
      animation: nameLit ${CYCLE} ease-out infinite both;
    }
    .sweep-px {
      opacity: 0;
      animation: sweepWave ${CYCLE} ease-in-out infinite both;
    }
    .meta-text {
      animation: fadeSlide ${CYCLE} ease-out infinite both;
    }
    @keyframes bgGridPulse {
      0% { opacity: 0; transform: scale(0.45); }
      4% { opacity: 0.95; transform: scale(1); }
      11% { opacity: 0.95; }
      18% { opacity: 0.25; }
      80% { opacity: 0.25; transform: scale(1); }
      86% { opacity: 0; transform: scale(0.45); }
      100% { opacity: 0; transform: scale(0.45); }
    }
    @keyframes nameLit {
      0%, 9% { opacity: 0; transform: scale(0.5); }
      14% { opacity: 1; transform: scale(1.06); }
      18% { opacity: 1; transform: scale(1); }
      80% { opacity: 1; transform: scale(1); }
      86% { opacity: 0; transform: scale(0.5); }
      100% { opacity: 0; transform: scale(0.5); }
    }
    @keyframes sweepWave {
      0%, 20% { opacity: 0; }
      25% { opacity: 0.72; }
      32% { opacity: 0; }
      54% { opacity: 0; }
      58% { opacity: 0.5; }
      65% { opacity: 0; }
      100% { opacity: 0; }
    }
  `;

  return buildSvg({
    width,
    height,
    palette,
    css,
    body: `${portraitRects}${bgSquares.join('')}${nameSquares.join('')}${sweepSquares.join('')}${roleSvg}${locationSvg}`,
    textSamples,
    title: `${config.name} — ${config.role}`,
  });
}

export async function renderAboutCard(config, palette) {
  const commits = config.about || [];
  const rowHeight = 52;
  const startY = 92;
  const width = 1280;
  const height = Math.max(250, startY + commits.length * rowHeight + 28);
  const railX = 36;
  const lineLen = Math.max(10, (commits.length - 1) * rowHeight);

  const textSamples = ['git log --graph --oneline', 'main', '(HEAD -> main)'];
  for (const c of commits) {
    textSamples.push(shortHash(`${c.message}|${c.date}`), c.message, c.date);
  }

  const headerBar = `
    <g>
      <rect x="18" y="28" width="14" height="14" rx="3" fill="${palette.squares[3]}"/>
      <rect x="36" y="28" width="14" height="14" rx="3" fill="${palette.squares[2]}"/>
      <text x="62" y="40" font-size="14" font-weight="700" fill="${palette.text}">git log --graph --oneline</text>
      <rect x="1190" y="23" width="72" height="24" rx="5" fill="${palette.badgeBg}" stroke="${palette.border}" stroke-width="1"/>
      <rect x="1201" y="31" width="8" height="8" rx="2" fill="${palette.squares[3]}"/>
      <text x="1215" y="39" font-size="12.5" font-weight="700" fill="${palette.text}">main</text>
      <line x1="18" y1="60" x2="1262" y2="60" stroke="${palette.border}" stroke-width="1"/>
    </g>
  `;

  const branchLine = commits.length > 1
    ? `<line class="branch-line" x1="${railX}" y1="${startY}" x2="${railX}" y2="${startY + lineLen}" stroke="${palette.squares[2]}" stroke-width="3" stroke-linecap="square" stroke-dasharray="${lineLen}"/>`
    : '';

  const rowsSvg = commits
    .map((c, idx) => {
      const y = startY + idx * rowHeight;
      const hash = shortHash(`${c.message}|${c.date}`);
      const delay = (idx * 0.3).toFixed(2);
      const isHead = idx === 0;
      const nodeColor = isHead ? palette.squares[4] : palette.squares[3];
      const headBadge = isHead
        ? `<rect x="148" y="${y - 11}" width="122" height="22" rx="4" fill="${palette.badgeBg}" stroke="${palette.squares[3]}" stroke-width="1"/>
           <text x="156" y="${y + 4}" font-size="12" font-weight="700" fill="${palette.highlight}">(HEAD -&gt; main)</text>`
        : '';
      const msgX = isHead ? 284 : 148;

      return `
        <g class="commit-row" style="animation-delay:${delay}s">
          ${isHead ? `<rect x="${railX - 10}" y="${y - 10}" width="20" height="20" rx="4" fill="${palette.badgeBg}" stroke="${palette.squares[3]}" stroke-width="1.5"/>` : ''}
          <rect x="${railX - 6}" y="${y - 6}" width="12" height="12" rx="2.5" fill="${nodeColor}"/>
          <line x1="${railX + 12}" y1="${y}" x2="68" y2="${y}" stroke="${palette.border}" stroke-width="1.5"/>
          <text x="78" y="${y + 5}" font-size="14" font-weight="700" fill="${palette.highlight}">${hash}</text>
          ${headBadge}
          <text x="${msgX}" y="${y + 5}" font-size="15" font-weight="400" fill="${palette.text}">${escXml(c.message)}</text>
          <text x="1260" y="${y + 5}" text-anchor="end" font-size="13.5" fill="${palette.secondaryText}">${escXml(c.date)}</text>
        </g>
      `;
    })
    .join('');

  const css = `
    .branch-line {
      stroke-dashoffset: 0;
      animation: drawBranch ${CYCLE} ease-out infinite both;
    }
    .commit-row {
      animation: commitIn ${CYCLE} ease-out infinite both;
    }
    @keyframes drawBranch {
      0% { stroke-dashoffset: ${lineLen}; opacity: 0.3; }
      14% { stroke-dashoffset: 0; opacity: 1; }
      80% { stroke-dashoffset: 0; opacity: 1; }
      86% { stroke-dashoffset: ${lineLen}; opacity: 0; }
      100% { stroke-dashoffset: ${lineLen}; opacity: 0; }
    }
    @keyframes commitIn {
      0% { opacity: 0; transform: translateX(-10px); }
      5% { opacity: 1; transform: translateX(0); }
      80% { opacity: 1; transform: translateX(0); }
      86% { opacity: 0; transform: translateX(-6px); }
      100% { opacity: 0; transform: translateX(-6px); }
    }
  `;

  return buildSvg({
    width,
    height,
    palette,
    css,
    body: `${headerBar}${branchLine}${rowsSvg}`,
    textSamples,
    title: `About ${config.name} — git log graph`,
  });
}

export async function renderStackCard(config, palette) {
  const stack = config.stack || [];
  const cols = 8;
  const rows = Math.max(1, Math.ceil(stack.length / cols));
  const tileSize = 142;
  const gap = 15;
  const totalW = cols * tileSize + (cols - 1) * gap;
  const startX = Math.round((1280 - totalW) / 2);
  const startY = 74;
  const width = 1280;
  const height = startY + rows * tileSize + (rows - 1) * gap + 24;

  const textSamples = ['Tech Stack', `${stack.length} tools`, ...stack];

  const header = `
    <g>
      <rect x="${startX}" y="28" width="14" height="14" rx="3" fill="${palette.squares[3]}"/>
      <rect x="${startX + 18}" y="28" width="14" height="14" rx="3" fill="${palette.squares[2]}"/>
      <text x="${startX + 44}" y="40" font-size="16" font-weight="700" fill="${palette.text}">Tech Stack</text>
      <text x="${startX + totalW}" y="40" text-anchor="end" font-size="13" fill="${palette.secondaryText}">${stack.length} tools</text>
    </g>
  `;

  const tilesSvg = stack
    .map((name, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const x = startX + c * (tileSize + gap);
      const y = startY + r * (tileSize + gap);
      const delay = (idx * 0.08).toFixed(2);
      const iconHtml = renderIcon(name, x + (tileSize - 42) / 2, y + 26, 42, palette.text);
      const dotColor = palette.squares[1 + ((idx + r) % 4)];

      return `
        <g class="tile" style="animation-delay:${delay}s">
          <rect x="${x}" y="${y}" width="${tileSize}" height="${tileSize}" rx="10" fill="${palette.tileBg}" stroke="${palette.border}" stroke-width="1"/>
          <rect x="${x + tileSize - 16}" y="${y + 10}" width="7" height="7" rx="1.8" fill="${dotColor}"/>
          ${iconHtml}
          <text x="${x + tileSize / 2}" y="${y + 104}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${palette.text}">${escXml(name)}</text>
        </g>
      `;
    })
    .join('');

  const css = `
    .tile {
      transform-box: fill-box;
      transform-origin: center;
      animation: flipTile ${CYCLE} cubic-bezier(0.22, 1, 0.36, 1) infinite both;
    }
    @keyframes flipTile {
      0% { opacity: 0; transform: scaleX(0.06) scaleY(0.9); }
      5% { opacity: 1; transform: scaleX(1.04) scaleY(1); }
      7% { opacity: 1; transform: scaleX(1) scaleY(1); }
      80% { opacity: 1; transform: scaleX(1) scaleY(1); }
      86% { opacity: 0; transform: scaleX(0.06) scaleY(0.9); }
      100% { opacity: 0; transform: scaleX(0.06) scaleY(0.9); }
    }
  `;

  return buildSvg({
    width,
    height,
    palette,
    css,
    body: `${header}${tilesSvg}`,
    textSamples,
    title: 'Tech Stack',
  });
}

export async function renderStatsCard(ghData, palette) {
  const width = 630;
  const height = 370;
  const metrics = [
    { label: 'Commits', value: ghData.stats.commits },
    { label: 'PRs', value: ghData.stats.prs },
    { label: 'Issues', value: ghData.stats.issues },
    { label: 'Stars', value: ghData.stats.stars },
    { label: 'Repos', value: ghData.stats.repos },
  ];

  const textSamples = [
    'GitHub Stats',
    ghData.isSample ? 'Sample data' : '',
    ...metrics.map((m) => `${m.label}${m.value}`),
  ];

  const maxBlocks = 12;
  const maxVal = Math.max(10, ...metrics.map((m) => m.value));
  const sqSize = 16;
  const sqGap = 3;
  const baseBottomY = 320;
  const colPositions = [88, 202, 315, 428, 542];

  const header = `
    <g>
      <rect x="32" y="26" width="14" height="14" rx="3" fill="${palette.squares[3]}"/>
      <text x="56" y="38" font-size="16" font-weight="700" fill="${palette.text}">GitHub Stats</text>
      ${ghData.isSample ? renderSampleBadge(width - 28, 22, palette) : ''}
    </g>
  `;

  const towersSvg = metrics
    .map((m, colIdx) => {
      const cx = colPositions[colIdx];
      const blocks =
        m.value <= 0
          ? 0
          : Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(m.value + 1) / Math.log10(maxVal + 1)) * maxBlocks)));

      const guideBlocks = [];
      const activeBlocks = [];

      for (let b = 0; b < maxBlocks; b++) {
        const bx = cx - sqSize / 2;
        const by = baseBottomY - (b + 1) * (sqSize + sqGap);
        guideBlocks.push(
          `<rect x="${bx}" y="${by}" width="${sqSize}" height="${sqSize}" rx="3" fill="${palette.squares[0]}" opacity="0.45"/>`
        );

        if (b < blocks) {
          const level = Math.min(4, 1 + Math.floor((b / Math.max(1, maxBlocks - 1)) * 3.9));
          const delay = (colIdx * 0.14 + b * 0.045).toFixed(3);
          activeBlocks.push(
            `<rect class="drop-block" x="${bx}" y="${by}" width="${sqSize}" height="${sqSize}" rx="3" fill="${palette.squares[level]}" style="animation-delay:${delay}s"/>`
          );
        }
      }

      const topY = baseBottomY - blocks * (sqSize + sqGap) - 10;
      const numDelay = (colIdx * 0.14 + blocks * 0.045 + 0.06).toFixed(3);

      return `
        <g>
          ${guideBlocks.join('')}
          ${activeBlocks.join('')}
          <text class="drop-num" x="${cx}" y="${topY}" text-anchor="middle" font-size="16" font-weight="700" fill="${palette.text}" style="animation-delay:${numDelay}s">${m.value}</text>
          <text x="${cx}" y="344" text-anchor="middle" font-size="13" fill="${palette.secondaryText}">${escXml(m.label)}</text>
        </g>
      `;
    })
    .join('');

  const css = `
    .drop-block {
      animation: dropBlock ${CYCLE} cubic-bezier(0.22, 1, 0.36, 1) infinite both;
    }
    .drop-num {
      animation: numPop ${CYCLE} ease-out infinite both;
    }
    @keyframes dropBlock {
      0% { opacity: 0; transform: translateY(-28px); }
      5% { opacity: 1; transform: translateY(0); }
      80% { opacity: 1; transform: translateY(0); }
      86% { opacity: 0; transform: translateY(10px); }
      100% { opacity: 0; transform: translateY(10px); }
    }
    @keyframes numPop {
      0% { opacity: 0; transform: translateY(-10px); }
      5% { opacity: 1; transform: translateY(0); }
      80% { opacity: 1; transform: translateY(0); }
      86% { opacity: 0; transform: translateY(4px); }
      100% { opacity: 0; transform: translateY(4px); }
    }
  `;

  return buildSvg({
    width,
    height,
    palette,
    css,
    body: `${header}${towersSvg}`,
    textSamples,
    title: 'GitHub Stats',
  });
}

function allocate100(languages) {
  const valid = (languages || []).filter((l) => l.size > 0);
  if (!valid.length) return [];
  const total = valid.reduce((s, l) => s + l.size, 0);
  const top = valid.slice(0, 4);
  const restSize = valid.slice(4).reduce((s, l) => s + l.size, 0);
  const items = top.map((l) => ({ name: l.name, exact: (l.size / total) * 100 }));
  if (restSize > 0) {
    items.push({ name: 'Other', exact: (restSize / total) * 100 });
  }

  // Largest remainder rounding so percentages always sum to 100
  const floored = items.map((it) => ({
    name: it.name,
    pct: Math.floor(it.exact),
    rem: it.exact - Math.floor(it.exact),
  }));
  let diff = 100 - floored.reduce((s, it) => s + it.pct, 0);
  const byRem = [...floored].sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < diff; i++) {
    byRem[i % byRem.length].pct += 1;
  }
  return floored.filter((it) => it.pct > 0);
}

export async function renderLanguagesCard(ghData, palette) {
  const width = 630;
  const height = 370;
  const slices = allocate100(ghData.languages);
  const colors = [
    palette.squares[4],
    palette.squares[3],
    palette.squares[2],
    palette.squares[1],
    palette.squares[0],
  ];

  const textSamples = [
    'Top Languages',
    '100% = 10x10',
    ghData.isSample ? 'Sample data' : '',
    ...slices.map((s) => `${s.name}${s.pct}%`),
  ];

  const header = `
    <g>
      <rect x="32" y="26" width="14" height="14" rx="3" fill="${palette.squares[3]}"/>
      <text x="56" y="38" font-size="16" font-weight="700" fill="${palette.text}">Top Languages</text>
      ${ghData.isSample ? renderSampleBadge(width - 28, 22, palette) : ''}
    </g>
  `;

  // Flatten 100 cells from slices
  const cellColors = [];
  slices.forEach((s, i) => {
    const c = colors[i % colors.length];
    for (let k = 0; k < s.pct; k++) cellColors.push(c);
  });
  while (cellColors.length < 100) cellColors.push(palette.squares[0]);

  const gridX = 36;
  const gridY = 78;
  const sqSize = 22;
  const gap = 4;

  const gridSquares = cellColors
    .map((fill, idx) => {
      const r = Math.floor(idx / 10);
      const c = idx % 10;
      const x = gridX + c * (sqSize + gap);
      const y = gridY + r * (sqSize + gap);
      const delay = (idx * 0.013).toFixed(3);
      return `<rect class="pop" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="4" fill="${fill}" stroke="${palette.border}" stroke-width="0.6" style="animation-delay:${delay}s"/>`;
    })
    .join('');

  const legendX = 330;
  const legendY = 92;
  const legendSvg = slices
    .map((s, idx) => {
      const y = legendY + idx * 46;
      const fill = colors[idx % colors.length];
      const delay = (0.25 + idx * 0.14).toFixed(2);
      return `
        <g class="legend-item" style="animation-delay:${delay}s">
          <rect x="${legendX}" y="${y}" width="18" height="18" rx="4" fill="${fill}" stroke="${palette.border}" stroke-width="0.8"/>
          <text x="${legendX + 28}" y="${y + 14}" font-size="14.5" font-weight="700" fill="${palette.text}">${escXml(s.name)}</text>
          <text x="594" y="${y + 14}" text-anchor="end" font-size="14.5" font-weight="700" fill="${palette.secondaryText}">${s.pct}%</text>
          <line x1="${legendX}" y1="${y + 29}" x2="594" y2="${y + 29}" stroke="${palette.border}" stroke-width="1" opacity="0.6"/>
        </g>
      `;
    })
    .join('');

  const footerNote = `<text x="36" y="352" font-size="11.5" fill="${palette.secondaryText}">1 square = 1%</text>`;

  const css = `
    ${BASE_POP_KEYFRAMES}
    .pop {
      transform-box: fill-box;
      transform-origin: center;
      animation: popIn ${CYCLE} cubic-bezier(0.2, 0.8, 0.2, 1) infinite both;
    }
    .legend-item {
      animation: fadeSlide ${CYCLE} ease-out infinite both;
    }
  `;

  return buildSvg({
    width,
    height,
    palette,
    css,
    body: `${header}${gridSquares}${legendSvg}${footerNote}`,
    textSamples,
    title: 'Top Languages',
  });
}

export async function renderStreakCard(ghData, palette) {
  const width = 1280;
  const height = 296;
  const weeks = ghData.calendar.weeks || [];
  const streakInfo = computeStreaks(weeks);

  const totalRange = formatDateRange(streakInfo.rangeStart, streakInfo.rangeEnd);
  const curRange = formatDateRange(streakInfo.current.start, streakInfo.current.end);
  const longRange = formatDateRange(streakInfo.longest.start, streakInfo.longest.end);

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const textSamples = [
    'Contribution Streak',
    'Total Contributions',
    'Current Streak',
    'Longest Streak',
    `${streakInfo.totalContributions}`,
    `${streakInfo.current.length} days`,
    `${streakInfo.longest.length} days`,
    totalRange,
    curRange,
    longRange,
    ghData.isSample ? 'Sample data' : '',
    ...months,
  ];

  const header = `
    <g>
      <rect x="18" y="26" width="14" height="14" rx="3" fill="${palette.squares[3]}"/>
      <text x="42" y="38" font-size="16" font-weight="700" fill="${palette.text}">Contribution Streak</text>
      ${ghData.isSample ? renderSampleBadge(1262, 22, palette) : ''}
    </g>
  `;

  const gridX = 18;
  const gridY = 82;
  const sqSize = 12.4;
  const pitch = 14.8;

  // Month labels
  let lastMonth = -1;
  const monthLabels = [];
  weeks.forEach((week, wIdx) => {
    const first = week[0];
    if (!first?.date) return;
    const m = Number(first.date.split('-')[1]) - 1;
    if (m !== lastMonth && wIdx < weeks.length - 1) {
      lastMonth = m;
      monthLabels.push(
        `<text x="${(gridX + wIdx * pitch).toFixed(1)}" y="${gridY - 10}" font-size="11" fill="${palette.secondaryText}">${months[m]}</text>`
      );
    }
  });

  // Base contribution squares + sequential longest-streak highlights
  const baseSquares = [];
  const streakSquares = [];
  const orderedStreakDates = [...streakInfo.longest.dates];
  const streakIndexMap = new Map(orderedStreakDates.map((d, i) => [d, i]));
  const streakLen = Math.max(1, orderedStreakDates.length);

  weeks.forEach((week, wIdx) => {
    week.forEach((day, dIdx) => {
      const x = (gridX + wIdx * pitch).toFixed(1);
      const y = (gridY + dIdx * pitch).toFixed(1);
      const baseDelay = (wIdx * 0.015 + dIdx * 0.012).toFixed(3);
      const lvl = Math.max(0, Math.min(4, day.level ?? 0));
      baseSquares.push(
        `<rect class="pop" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.4" fill="${palette.squares[lvl]}" style="animation-delay:${baseDelay}s"/>`
      );

      if (streakIndexMap.has(day.date)) {
        const sIdx = streakIndexMap.get(day.date);
        const sDelay = (1.1 + (sIdx / streakLen) * 1.2).toFixed(3);
        streakSquares.push(
          `<rect class="streak-px" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.4" fill="${palette.squares[4]}" stroke="${palette.glow}" stroke-width="1.3" style="animation-delay:${sDelay}s"/>`
        );
      }
    });
  });

  // Legend below graph
  const graphFooterY = gridY + 7 * pitch + 24;
  const legendRow = `
    <g>
      <text x="${gridX}" y="${graphFooterY}" font-size="11.5" fill="${palette.secondaryText}">Longest streak highlighted sequentially</text>
      <text x="${gridX + 634}" y="${graphFooterY}" font-size="11" fill="${palette.secondaryText}">Less</text>
      ${palette.squares
        .map(
          (col, i) =>
            `<rect x="${gridX + 668 + i * 15}" y="${graphFooterY - 10}" width="11" height="11" rx="2.2" fill="${col}"/>`
        )
        .join('')}
      <text x="${gridX + 748}" y="${graphFooterY}" font-size="11" fill="${palette.secondaryText}">More</text>
    </g>
  `;

  // Right side stat panels
  const panelX = 824;
  const panelW = 438;
  const statPanels = [
    {
      title: 'Total Contributions',
      value: `${streakInfo.totalContributions}`,
      sub: totalRange,
      y: 74,
      delay: '0.35s',
      accent: palette.squares[3],
    },
    {
      title: 'Current Streak',
      value: `${streakInfo.current.length} days`,
      sub: curRange,
      y: 140,
      delay: '0.55s',
      accent: palette.squares[2],
    },
    {
      title: 'Longest Streak',
      value: `${streakInfo.longest.length} days`,
      sub: longRange,
      y: 206,
      delay: '0.75s',
      accent: palette.squares[4],
    },
  ];

  const panelsSvg = statPanels
    .map(
      (p) => `
      <g class="stat-box" style="animation-delay:${p.delay}">
        <rect x="${panelX}" y="${p.y}" width="${panelW}" height="56" rx="8" fill="${palette.tileBg}" stroke="${palette.border}" stroke-width="1"/>
        <rect x="${panelX + 12}" y="${p.y + 14}" width="6" height="28" rx="2" fill="${p.accent}"/>
        <text x="${panelX + 28}" y="${p.y + 24}" font-size="12.5" font-weight="700" fill="${palette.text}">${escXml(p.title)}</text>
        <text x="${panelX + 28}" y="${p.y + 43}" font-size="11" fill="${palette.secondaryText}">${escXml(p.sub)}</text>
        <text x="${panelX + panelW - 16}" y="${p.y + 34}" text-anchor="end" font-size="18" font-weight="700" fill="${palette.highlight}">${escXml(p.value)}</text>
      </g>
    `
    )
    .join('');

  const css = `
    ${BASE_POP_KEYFRAMES}
    .pop {
      transform-box: fill-box;
      transform-origin: center;
      animation: popIn ${CYCLE} cubic-bezier(0.2, 0.8, 0.2, 1) infinite both;
    }
    .streak-px {
      opacity: 1;
      transform-box: fill-box;
      transform-origin: center;
      animation: streakGlow ${CYCLE} ease-out infinite both;
    }
    .stat-box {
      animation: fadeSlide ${CYCLE} ease-out infinite both;
    }
    @keyframes streakGlow {
      0%, 10% { opacity: 0; transform: scale(0.5); }
      15% { opacity: 1; transform: scale(1.22); }
      20% { opacity: 1; transform: scale(1); }
      80% { opacity: 1; transform: scale(1); }
      86% { opacity: 0; transform: scale(0.5); }
      100% { opacity: 0; transform: scale(0.5); }
    }
  `;

  return buildSvg({
    width,
    height,
    palette,
    css,
    body: `${header}${monthLabels.join('')}${baseSquares.join('')}${streakSquares.join('')}${legendRow}${panelsSvg}`,
    textSamples,
    title: 'Contribution Streak',
  });
}

export async function renderProjectsHeadingCard(config, palette) {
  const width = 1280;
  const height = 74;
  const count = (config.projects || []).length;
  const textSamples = ['Projects', `${count} repositories`, 'click any card to open repository'];

  const squares = [1, 2, 3, 4]
    .map(
      (lvl, idx) =>
        `<rect class="pop" x="${18 + idx * 14}" y="30" width="11" height="11" rx="2.5" fill="${palette.squares[lvl]}" style="animation-delay:${(idx * 0.1).toFixed(2)}s"/>`
    )
    .join('');

  const body = `
    ${squares}
    <text class="meta" x="86" y="42" font-size="18" font-weight="700" fill="${palette.text}">Projects</text>
    <text class="meta" x="1262" y="42" text-anchor="end" font-size="13" fill="${palette.secondaryText}">${count} repositories</text>
  `;

  const css = `
    ${BASE_POP_KEYFRAMES}
    .pop {
      transform-box: fill-box;
      transform-origin: center;
      animation: popIn ${CYCLE} cubic-bezier(0.2, 0.8, 0.2, 1) infinite both;
    }
    .meta {
      animation: fadeSlide ${CYCLE} ease-out infinite both;
    }
  `;

  return buildSvg({
    width,
    height,
    palette,
    css,
    body,
    textSamples,
    title: 'Projects Heading',
  });
}

export async function renderProjectCard(project, index, palette) {
  const width = 630;
  const height = 248;
  const lines = wrapText(project.description, 52, 3);
  const tags = (project.tags || []).slice(0, 4);
  const textSamples = [project.name, project.language, ...lines, ...tags, '↗'];

  const cornerSquares = [1, 2, 3, 4]
    .map((lvl, i) => {
      const delay = (index * 0.15 + i * 0.08).toFixed(2);
      return `<rect class="pop" x="${width - 96 + i * 16}" y="28" width="12" height="12" rx="2.5" fill="${palette.squares[lvl]}" style="animation-delay:${delay}s"/>`;
    })
    .join('');

  const baseDelay = (index * 0.14).toFixed(2);
  const descSvg = lines
    .map(
      (line, i) =>
        `<text class="card-body" x="32" y="${98 + i * 24}" font-size="14" fill="${palette.secondaryText}" style="animation-delay:${(Number(baseDelay) + 0.12 + i * 0.06).toFixed(2)}s">${escXml(line)}</text>`
    )
    .join('');

  let tagCursor = 598;
  const tagsSvg = [...tags]
    .reverse()
    .map((tag, i) => {
      const tw = Math.max(48, tag.length * 7.8 + 20);
      tagCursor -= tw;
      const x = tagCursor;
      tagCursor -= 8;
      const delay = (Number(baseDelay) + 0.25 + i * 0.06).toFixed(2);
      return `
        <g class="card-body" style="animation-delay:${delay}s">
          <rect x="${x}" y="196" width="${tw}" height="24" rx="5" fill="${palette.badgeBg}" stroke="${palette.border}" stroke-width="1"/>
          <text x="${x + tw / 2}" y="212" text-anchor="middle" font-size="11.5" fill="${palette.text}">${escXml(tag)}</text>
        </g>
      `;
    })
    .join('');

  const body = `
    <g class="card-body" style="animation-delay:${baseDelay}s">
      <rect x="32" y="26" width="18" height="18" rx="4" fill="${palette.squares[3]}"/>
      <rect x="37" y="31" width="8" height="8" rx="2" fill="${palette.card}"/>
      <text x="60" y="41" font-size="18" font-weight="700" fill="${palette.text}">${escXml(project.name)}</text>
      <line x1="32" y1="62" x2="598" y2="62" stroke="${palette.border}" stroke-width="1"/>
    </g>
    ${cornerSquares}
    ${descSvg}
    <g class="card-body" style="animation-delay:${(Number(baseDelay) + 0.22).toFixed(2)}s">
      <rect x="32" y="202" width="12" height="12" rx="3" fill="${palette.squares[4]}"/>
      <text x="52" y="212.5" font-size="13" font-weight="700" fill="${palette.text}">${escXml(project.language)}</text>
    </g>
    ${tagsSvg}
  `;

  const css = `
    ${BASE_POP_KEYFRAMES}
    .pop {
      transform-box: fill-box;
      transform-origin: center;
      animation: popIn ${CYCLE} cubic-bezier(0.2, 0.8, 0.2, 1) infinite both;
    }
    .card-body {
      animation: fadeSlide ${CYCLE} ease-out infinite both;
    }
  `;

  return buildSvg({
    width,
    height,
    palette,
    css,
    body,
    textSamples,
    title: `${project.name} — ${project.description}`,
  });
}

export async function renderLinkCard(link, index, palette) {
  const width = 300;
  const height = 96;
  const textSamples = [link.label, link.handle || ''];
  const delay = (index * 0.14).toFixed(2);
  const iconHtml = renderIcon(link.icon || link.label, 31, 31, 34, palette.text);

  const cornerDots = [2, 3, 4]
    .map(
      (lvl, i) =>
        `<rect class="pop" x="${width - 26}" y="${20 + i * 11}" width="8" height="8" rx="2" fill="${palette.squares[lvl]}" style="animation-delay:${(Number(delay) + i * 0.08).toFixed(2)}s"/>`
    )
    .join('');

  const body = `
    <g class="link-tile" style="animation-delay:${delay}s">
      <rect x="20" y="20" width="56" height="56" rx="10" fill="${palette.tileBg}" stroke="${palette.border}" stroke-width="1"/>
      ${iconHtml}
      <text x="90" y="44" font-size="16" font-weight="700" fill="${palette.text}">${escXml(link.label)}</text>
      <text x="90" y="65" font-size="11.5" fill="${palette.secondaryText}">${escXml(link.handle || '')}</text>
    </g>
    ${cornerDots}
  `;

  const css = `
    ${BASE_POP_KEYFRAMES}
    .pop {
      transform-box: fill-box;
      transform-origin: center;
      animation: popIn ${CYCLE} cubic-bezier(0.2, 0.8, 0.2, 1) infinite both;
    }
    .link-tile {
      animation: fadeSlide ${CYCLE} ease-out infinite both;
    }
  `;

  return buildSvg({
    width,
    height,
    palette,
    css,
    body,
    textSamples,
    title: `${link.label}: ${link.handle || link.url}`,
  });
}

export async function renderFooterCard(config, palette) {
  const width = 1280;
  const height = 108;
  const cmdText = '$ git push origin main';
  const doneText = 'Everything up-to-date';
  const textSamples = [cmdText, doneText];

  const barCount = 31;
  const barX = 332;
  const barY = 47;
  const sqSize = 14;
  const pitch = 19;

  const barSquares = Array.from({ length: barCount }, (_, i) => {
    const x = barX + i * pitch;
    const lvl = 1 + Math.min(3, Math.floor((i / barCount) * 4));
    const delay = (0.35 + i * 0.045).toFixed(3);
    return `
      <rect x="${x}" y="${barY}" width="${sqSize}" height="${sqSize}" rx="3" fill="${palette.squares[0]}"/>
      <rect class="bar-px" x="${x}" y="${barY}" width="${sqSize}" height="${sqSize}" rx="3" fill="${palette.squares[lvl]}" style="animation-delay:${delay}s"/>
    `;
  }).join('');

  const body = `
    <g class="cmd-in">
      <rect x="18" y="47" width="12" height="12" rx="2.5" fill="${palette.squares[3]}"/>
      <text x="40" y="59" font-size="15.5" font-weight="700" fill="${palette.text}">${escXml(cmdText)}</text>
    </g>
    ${barSquares}
    <g class="done-in">
      <rect x="974" y="40" width="288" height="28" rx="6" fill="${palette.badgeBg}" stroke="${palette.squares[3]}" stroke-width="1"/>
      <rect x="986" y="49" width="10" height="10" rx="2" fill="${palette.squares[4]}"/>
      <text x="1004" y="59" font-size="14" font-weight="700" fill="${palette.highlight}">${escXml(doneText)}</text>
    </g>
  `;

  const css = `
    .cmd-in {
      animation: fadeSlide ${CYCLE} ease-out infinite both;
    }
    .bar-px {
      transform-box: fill-box;
      transform-origin: center;
      animation: barFill ${CYCLE} ease-out infinite both;
    }
    .done-in {
      animation: doneReveal ${CYCLE} ease-out infinite both;
    }
    @keyframes fadeSlide {
      0% { opacity: 0; transform: translateX(-8px); }
      5% { opacity: 1; transform: translateX(0); }
      80% { opacity: 1; transform: translateX(0); }
      86% { opacity: 0; transform: translateX(-8px); }
      100% { opacity: 0; transform: translateX(-8px); }
    }
    @keyframes barFill {
      0% { opacity: 0; transform: scale(0.4); }
      4% { opacity: 1; transform: scale(1); }
      80% { opacity: 1; transform: scale(1); }
      86% { opacity: 0; transform: scale(0.4); }
      100% { opacity: 0; transform: scale(0.4); }
    }
    @keyframes doneReveal {
      0%, 14% { opacity: 0; transform: translateX(8px); }
      19% { opacity: 1; transform: translateX(0); }
      80% { opacity: 1; transform: translateX(0); }
      86% { opacity: 0; transform: translateX(8px); }
      100% { opacity: 0; transform: translateX(8px); }
    }
  `;

  return buildSvg({
    width,
    height,
    palette,
    css,
    body,
    textSamples,
    title: 'git push origin main — Everything up-to-date',
  });
}

export async function loadPortrait(avatarPath) {
  return extractPortraitGrid(avatarPath, 40);
}
