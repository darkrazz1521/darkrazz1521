import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const configPath = path.join(__dirname, 'config.json');
const PORT = Number(process.env.PORT || 4173);

function renderPreviewHtml(config) {
  const portfolioLinks = config.portfolioLinks || [];
  const projects = config.projects || [];
  const liveProjects = projects.filter((p) => p.liveUrl);
  const links = config.links || [];
  const website = config.website || 'https://darkrazz1521.vercel.app';

  const renderStackForMode = (mode) => {
    const portfolioButtons = portfolioLinks
      .map(
        (item, idx) =>
          `<a href="${item.url}" target="_blank" rel="noreferrer"><img src="/profile/cards/portfolio-${idx + 1}-${mode}.svg" alt="${item.label}" width="19%"></a>`
      )
      .join('\n');

    const projectRows = [];
    for (let i = 0; i < projects.length; i += 2) {
      const pair = projects.slice(i, i + 2).map((p, j) => {
        const idx = i + j + 1;
        return `<a href="${p.url}" target="_blank" rel="noreferrer"><img src="/profile/cards/project-${idx}-${mode}.svg" alt="${p.name}" width="49%"></a>`;
      });
      const rowClass = pair.length === 1 ? 'pair single' : 'pair';
      projectRows.push(`<p class="${rowClass}">${pair.join('\n')}</p>`);
    }

    const liveButtons = liveProjects
      .map(
        (p, idx) =>
          `<a href="${p.liveUrl}" target="_blank" rel="noreferrer"><img src="/profile/cards/live-${idx + 1}-${mode}.svg" alt="${p.name} Live" width="24%"></a>`
      )
      .join('\n');

    const linkButtons = links
      .map((l) => {
        const slug = l.label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        return `<a href="${l.url}" target="_blank" rel="noreferrer"><img src="/profile/cards/link-${slug}-${mode}.svg" alt="${l.label}" width="19%"></a>`;
      })
      .join('\n');

    return `
      <div class="readme-box ${mode}">
        <div class="mode-badge">${mode.toUpperCase()} MODE — GitHub README width (896px)</div>
        <div class="stack">
          <img src="/profile/cards/header-${mode}.svg" alt="${config.name}" width="100%">
          <a class="full-link" href="${website}" target="_blank" rel="noreferrer"><img src="/profile/cards/portfolio-heading-${mode}.svg" alt="Portfolio" width="100%"></a>
          <p class="row-5">${portfolioButtons}</p>
          <img src="/profile/cards/about-${mode}.svg" alt="About" width="100%">
          <img src="/profile/cards/stack-${mode}.svg" alt="Stack" width="100%">
          <p class="pair">
            <img src="/profile/cards/stats-${mode}.svg" alt="Stats" width="49%">
            <img src="/profile/cards/languages-${mode}.svg" alt="Languages" width="49%">
          </p>
          <img src="/profile/cards/streak-${mode}.svg" alt="Streak" width="100%">
          <img src="/profile/cards/projects-heading-${mode}.svg" alt="Projects" width="100%">
          ${projectRows.join('\n')}
          <p class="row-4">${liveButtons}</p>
          <p class="row-5">${linkButtons}</p>
          <img src="/profile/cards/footer-${mode}.svg" alt="Footer" width="100%">
        </div>
      </div>
    `;
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${config.name} (@${config.username}) — Profile README Preview</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px 20px 60px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
      background: #1c1b22;
      color: #e6edf3;
    }
    .toolbar {
      max-width: 1840px;
      margin: 0 auto 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      padding: 12px 16px;
      background: #161b22;
      border: 1px solid #30363d;
      border-radius: 10px;
    }
    .toolbar h1 { margin: 0; font-size: 16px; font-weight: 600; }
    .toolbar button {
      background: #21262d;
      color: #e6edf3;
      border: 1px solid #30363d;
      padding: 6px 12px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
    }
    .toolbar button.active {
      background: #e1141a;
      border-color: #e1141a;
      color: #fff;
    }
    .grid {
      max-width: 1840px;
      margin: 0 auto;
      display: flex;
      justify-content: center;
      gap: 28px;
      flex-wrap: wrap;
    }
    .readme-box {
      width: 896px;
      max-width: 100%;
      padding: 24px;
      border-radius: 12px;
    }
    .readme-box.light {
      background: #ffffff;
      color: #1f2328;
      border: 1px solid #d0d7de;
    }
    .readme-box.dark {
      background: #0d1117;
      color: #e6edf3;
      border: 1px solid #30363d;
    }
    .mode-badge {
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.04em;
      margin-bottom: 14px;
      opacity: 0.72;
    }
    .stack {
      display: flex;
      flex-direction: column;
      gap: 10px;
      align-items: center;
    }
    .stack > img, .full-link { display: block; width: 100%; height: auto; }
    .pair, .row-4, .row-5 {
      margin: 0;
      width: 100%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1.2%;
    }
    .pair.single { justify-content: center; }
    .pair img { width: 49%; height: auto; display: block; }
    .pair a { width: 49%; display: block; }
    .pair a img { width: 100%; }
    .row-4 a { width: 24%; display: block; }
    .row-4 a img { width: 100%; height: auto; display: block; }
    .row-5 a { width: 19.2%; display: block; }
    .row-5 a img { width: 100%; height: auto; display: block; }
    .hidden { display: none !important; }
  </style>
</head>
<body>
  <div class="toolbar">
    <h1>GitHub Profile README Preview — ${config.name} (@${config.username})</h1>
    <div>
      <button id="btn-both" class="active" onclick="setView('both')">Side by Side</button>
      <button id="btn-light" onclick="setView('light')">Light Only</button>
      <button id="btn-dark" onclick="setView('dark')">Dark Only</button>
    </div>
  </div>
  <div class="grid">
    ${renderStackForMode('light')}
    ${renderStackForMode('dark')}
  </div>
  <script>
    function setView(mode) {
      document.querySelectorAll('.toolbar button').forEach(b => b.classList.remove('active'));
      document.getElementById('btn-' + mode).classList.add('active');
      document.querySelector('.readme-box.light').classList.toggle('hidden', mode === 'dark');
      document.querySelector('.readme-box.dark').classList.toggle('hidden', mode === 'light');
    }
  </script>
</body>
</html>`;
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/' || urlPath === '/index.html') {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(renderPreviewHtml(config));
    return;
  }

  if (urlPath.startsWith('/profile/cards/') && urlPath.endsWith('.svg')) {
    const safePath = path.normalize(path.join(rootDir, urlPath));
    if (safePath.startsWith(path.join(__dirname, 'cards')) && fs.existsSync(safePath)) {
      res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8' });
      fs.createReadStream(safePath).pipe(res);
      return;
    }
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview server running at http://127.0.0.1:${PORT}/`);
});
