import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolvePalette } from './lib/theme.mjs';
import { buildSampleGithubData } from './lib/sampleData.mjs';
import {
  loadPortrait,
  renderHeaderCard,
  renderPortfolioHeadingCard,
  renderPortfolioLinkCard,
  renderAboutCard,
  renderStackCard,
  renderStatsCard,
  renderLanguagesCard,
  renderStreakCard,
  renderProjectsHeadingCard,
  renderProjectCard,
  renderLiveDemoCard,
  renderLinkCard,
  renderFooterCard,
} from './lib/cards.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const configPath = path.join(__dirname, 'config.json');
const dataPath = path.join(__dirname, 'data', 'github.json');
const cardsDir = path.join(__dirname, 'cards');
const readmePath = path.join(rootDir, 'README.md');

function escAttr(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function pictureBlock(name, alt, width) {
  return `<picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg">
    <img alt="${escAttr(alt)}" src="profile/cards/${name}-light.svg" width="${width}">
  </picture>`;
}

function buildReadme(config) {
  const portfolioLinks = config.portfolioLinks || [];
  const projects = config.projects || [];
  const liveProjects = projects.filter((p) => p.liveUrl);
  const links = config.links || [];
  const website = config.website || 'https://darkrazz1521.vercel.app';

  const portfolioWidth = portfolioLinks.length === 5 ? '19%' : '23%';
  const portfolioItems = portfolioLinks.map((item, idx) => {
    const alt = `${item.label} — ${item.url}`;
    return `<a href="${item.url}">${pictureBlock(`portfolio-${idx + 1}`, alt, portfolioWidth)}</a>`;
  });

  const projectPairs = [];
  for (let i = 0; i < projects.length; i += 2) {
    const pair = projects.slice(i, i + 2).map((proj, j) => {
      const idx = i + j + 1;
      const alt = `${proj.name} — ${proj.description}`;
      return `<a href="${proj.url}">${pictureBlock(`project-${idx}`, alt, '49%')}</a>`;
    });
    projectPairs.push(`<p align="center">\n  ${pair.join('\n  ')}\n</p>`);
  }

  const liveWidth = liveProjects.length === 4 ? '24%' : '32%';
  const liveItems = liveProjects.map((proj, idx) => {
    const shortName = proj.name.split(' (')[0];
    const alt = `${shortName} Live Demo — ${proj.liveUrl}`;
    return `<a href="${proj.liveUrl}">${pictureBlock(`live-${idx + 1}`, alt, liveWidth)}</a>`;
  });

  const linkWidth = links.length >= 5 ? '19%' : '23%';
  const linkItems = links.map((link) => {
    const slug = link.label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const alt = `${link.label} (${link.handle || link.url})`;
    return `<a href="${link.url}">${pictureBlock(`link-${slug}`, alt, linkWidth)}</a>`;
  });

  const portfolioSection = portfolioLinks.length
    ? `\n<a href="${website}">${pictureBlock('portfolio-heading', `Interactive 3D + Kali Linux OS Portfolio — ${website}`, '100%')}</a>\n\n<p align="center">\n  ${portfolioItems.join('\n  ')}\n</p>\n`
    : '';

  const liveSection = liveProjects.length
    ? `\n<p align="center">\n  ${liveItems.join('\n  ')}\n</p>\n`
    : '';

  return `<div align="center">

${pictureBlock('header', `${config.name} — ${config.role}`, '100%')}
${portfolioSection}
${pictureBlock('about', `About ${config.name} git log graph`, '100%')}

${pictureBlock('stack', `${config.name} tech stack`, '100%')}

<p align="center">
  ${pictureBlock('stats', `${config.username} GitHub statistics`, '49%')}
  ${pictureBlock('languages', `${config.username} top programming languages`, '49%')}
</p>

${pictureBlock('streak', `${config.username} contribution streak`, '100%')}

${pictureBlock('projects-heading', 'Projects', '100%')}

${projectPairs.join('\n\n')}
${liveSection}
<p align="center">
  ${linkItems.join('\n  ')}
</p>

${pictureBlock('footer', 'git push origin main — Everything up-to-date', '100%')}

</div>
`;
}

async function main() {
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const avatarAbs = path.resolve(rootDir, config.avatar || 'profile/avatar.png');

  let ghData;
  if (fs.existsSync(dataPath)) {
    ghData = { ...JSON.parse(fs.readFileSync(dataPath, 'utf8')), isSample: false };
    console.log('Loaded live GitHub data from profile/data/github.json');
  } else {
    ghData = buildSampleGithubData(config.username);
    console.log('No profile/data/github.json found; rendering with Sample data.');
  }

  const avatarGrid = await loadPortrait(avatarAbs);
  fs.mkdirSync(cardsDir, { recursive: true });
  for (const oldFile of fs.readdirSync(cardsDir)) {
    if (oldFile.endsWith('.svg')) {
      fs.unlinkSync(path.join(cardsDir, oldFile));
    }
  }

  const liveProjects = (config.projects || []).filter((p) => p.liveUrl);

  for (const mode of ['light', 'dark']) {
    const palette = resolvePalette(config.theme, mode);
    const jobs = [
      ['header', renderHeaderCard(config, palette, mode, avatarGrid)],
      ['portfolio-heading', renderPortfolioHeadingCard(config, palette)],
      ['about', renderAboutCard(config, palette)],
      ['stack', renderStackCard(config, palette)],
      ['stats', renderStatsCard(ghData, palette)],
      ['languages', renderLanguagesCard(ghData, palette)],
      ['streak', renderStreakCard(ghData, palette)],
      ['projects-heading', renderProjectsHeadingCard(config, palette)],
      ['footer', renderFooterCard(config, palette)],
    ];

    (config.portfolioLinks || []).forEach((item, idx) => {
      jobs.push([`portfolio-${idx + 1}`, renderPortfolioLinkCard(item, idx, palette)]);
    });

    (config.projects || []).forEach((proj, idx) => {
      jobs.push([`project-${idx + 1}`, renderProjectCard(proj, idx, palette)]);
    });

    liveProjects.forEach((proj, idx) => {
      jobs.push([`live-${idx + 1}`, renderLiveDemoCard(proj, idx, palette)]);
    });

    (config.links || []).forEach((link, idx) => {
      const slug = link.label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      jobs.push([`link-${slug}`, renderLinkCard(link, idx, palette)]);
    });

    const resolved = await Promise.all(jobs.map(async ([name, promise]) => [name, await promise]));
    for (const [name, svg] of resolved) {
      const outFile = path.join(cardsDir, `${name}-${mode}.svg`);
      fs.writeFileSync(outFile, svg, 'utf8');
    }
  }

  const readme = buildReadme(config);
  fs.writeFileSync(readmePath, readme, 'utf8');

  const files = fs.readdirSync(cardsDir).filter((f) => f.endsWith('.svg'));
  console.log(`Rendered ${files.length} SVG cards into profile/cards/ and updated README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
