import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolvePalette } from './lib/theme.mjs';
import { buildSampleGithubData } from './lib/sampleData.mjs';
import {
  loadPortrait,
  renderHeaderCard,
  renderAboutCard,
  renderStackCard,
  renderStatsCard,
  renderLanguagesCard,
  renderStreakCard,
  renderProjectsHeadingCard,
  renderProjectCard,
  renderLinkCard,
  renderFooterCard,
} from './lib/cards.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const configPath = path.join(__dirname, 'config.json');
const dataPath = path.join(__dirname, 'data', 'github.json');
const cardsDir = path.join(__dirname, 'cards');
const readmePath = path.join(rootDir, 'README.md');

function pictureBlock(name, alt, width) {
  return `<picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg">
    <img alt="${alt}" src="profile/cards/${name}-light.svg" width="${width}">
  </picture>`;
}

function buildReadme(config) {
  const projects = config.projects || [];
  const links = config.links || [];

  const projectPairs = [];
  for (let i = 0; i < projects.length; i += 2) {
    const pair = projects.slice(i, i + 2).map((proj, j) => {
      const idx = i + j + 1;
      const alt = `${proj.name} — ${proj.description}`;
      return `<a href="${proj.url}">${pictureBlock(`project-${idx}`, alt, '49%')}</a>`;
    });
    projectPairs.push(`<p align="center">\n  ${pair.join('\n  ')}\n</p>`);
  }

  const linkItems = links.map((link) => {
    const slug = link.label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const alt = `${link.label} (${link.handle || link.url})`;
    return `<a href="${link.url}">${pictureBlock(`link-${slug}`, alt, '23%')}</a>`;
  });

  return `<div align="center">

${pictureBlock('header', `${config.name} — ${config.role}`, '100%')}

${pictureBlock('about', `About ${config.name} git log graph`, '100%')}

${pictureBlock('stack', `${config.name} tech stack`, '100%')}

<p align="center">
  ${pictureBlock('stats', `${config.username} GitHub statistics`, '49%')}
  ${pictureBlock('languages', `${config.username} top programming languages`, '49%')}
</p>

${pictureBlock('streak', `${config.username} contribution streak`, '100%')}

${pictureBlock('projects-heading', 'Projects', '100%')}

${projectPairs.join('\n\n')}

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

  const jobs = [];

  for (const mode of ['light', 'dark']) {
    const palette = resolvePalette(config.theme, mode);
    jobs.push(
      ['header', renderHeaderCard(config, palette, mode, avatarGrid)],
      ['about', renderAboutCard(config, palette)],
      ['stack', renderStackCard(config, palette)],
      ['stats', renderStatsCard(ghData, palette)],
      ['languages', renderLanguagesCard(ghData, palette)],
      ['streak', renderStreakCard(ghData, palette)],
      ['projects-heading', renderProjectsHeadingCard(config, palette)],
      ['footer', renderFooterCard(config, palette)]
    );

    (config.projects || []).forEach((proj, idx) => {
      jobs.push([`project-${idx + 1}`, renderProjectCard(proj, idx, palette)]);
    });

    (config.links || []).forEach((link, idx) => {
      const slug = link.label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      jobs.push([`link-${slug}`, renderLinkCard(link, idx, palette)]);
    });

    // Write each mode's cards sequentially/concurrently
    const resolved = await Promise.all(jobs.splice(0).map(async ([name, promise]) => [name, await promise]));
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
