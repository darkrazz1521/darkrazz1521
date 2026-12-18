import * as simpleIcons from 'simple-icons';

const SIMPLE_ICON_MAP = {
  python: 'siPython',
  pytorch: 'siPytorch',
  'scikit-learn': 'siScikitlearn',
  scikitlearn: 'siScikitlearn',
  fastapi: 'siFastapi',
  react: 'siReact',
  typescript: 'siTypescript',
  'tailwind css': 'siTailwindcss',
  tailwindcss: 'siTailwindcss',
  'c++': 'siCplusplus',
  cplusplus: 'siCplusplus',
  pandas: 'siPandas',
  opencv: 'siOpencv',
  streamlit: 'siStreamlit',
  'hugging face': 'siHuggingface',
  huggingface: 'siHuggingface',
  git: 'siGit',
  mysql: 'siMysql',
  github: 'siGithub',
  kaggle: 'siKaggle',
  javascript: 'siJavascript',
  nodejs: 'siNodedotjs',
  'node.js': 'siNodedotjs',
  docker: 'siDocker',
  postgresql: 'siPostgresql',
  linux: 'siLinux',
  rust: 'siRust',
  go: 'siGo',
};

const LINE_ICONS = {
  java: `
    <path d="M7 10h9v5a4.5 4.5 0 0 1-9 0v-5z" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M16 11h1.8a2.2 2.2 0 0 1 0 4.4H16" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M5.5 20.5h12" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M9.5 6.8c0-1.1 1-1.6 1-2.8M13.5 6.8c0-1.1 1-1.6 1-2.8" fill="none" stroke="COLOR" stroke-width="1.6" stroke-linecap="round"/>
  `,
  sql: `
    <ellipse cx="12" cy="6.5" rx="6.5" ry="2.6" fill="none" stroke="COLOR" stroke-width="1.8"/>
    <path d="M5.5 6.5v5c0 1.44 2.91 2.6 6.5 2.6s6.5-1.16 6.5-2.6v-5" fill="none" stroke="COLOR" stroke-width="1.8"/>
    <path d="M5.5 11.5v5.2c0 1.44 2.91 2.6 6.5 2.6s6.5-1.16 6.5-2.6v-5.2" fill="none" stroke="COLOR" stroke-width="1.8"/>
  `,
  linkedin: `
    <rect x="3.5" y="3.5" width="17" height="17" rx="3.2" fill="none" stroke="COLOR" stroke-width="1.8"/>
    <line x1="8" y1="10.5" x2="8" y2="16.2" stroke="COLOR" stroke-width="2" stroke-linecap="round"/>
    <circle cx="8" cy="7.6" r="1.1" fill="COLOR"/>
    <path d="M11.6 16.2v-5.7m0 2c0-1.4 1.1-2.2 2.4-2.2 1.3 0 2.2.8 2.2 2.3v3.6" fill="none" stroke="COLOR" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  email: `
    <rect x="3.2" y="5.2" width="17.6" height="13.6" rx="2.4" fill="none" stroke="COLOR" stroke-width="1.8"/>
    <path d="M4.2 6.5l7.8 6.1 7.8-6.1" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  globe: `
    <circle cx="12" cy="12" r="8.5" fill="none" stroke="COLOR" stroke-width="1.8"/>
    <ellipse cx="12" cy="12" rx="3.8" ry="8.5" fill="none" stroke="COLOR" stroke-width="1.6"/>
    <line x1="3.8" y1="9.2" x2="20.2" y2="9.2" stroke="COLOR" stroke-width="1.5"/>
    <line x1="3.8" y1="14.8" x2="20.2" y2="14.8" stroke="COLOR" stroke-width="1.5"/>
  `,
  terminal: `
    <rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="COLOR" stroke-width="1.8"/>
    <path d="M7.5 9.5l3 2.5-3 2.5" fill="none" stroke="COLOR" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="12.5" y1="14.5" x2="16.5" y2="14.5" stroke="COLOR" stroke-width="1.9" stroke-linecap="round"/>
  `,
  resume: `
    <path d="M7 3.5h7l4 4v13a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5.5 20.5v-15.5A1.5 1.5 0 0 1 7 3.5z" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M14 3.5v4h4" fill="none" stroke="COLOR" stroke-width="1.6" stroke-linejoin="round"/>
    <line x1="8.5" y1="11.5" x2="15.5" y2="11.5" stroke="COLOR" stroke-width="1.7" stroke-linecap="round"/>
    <line x1="8.5" y1="15" x2="15.5" y2="15" stroke="COLOR" stroke-width="1.7" stroke-linecap="round"/>
    <line x1="8.5" y1="18.2" x2="12.5" y2="18.2" stroke="COLOR" stroke-width="1.7" stroke-linecap="round"/>
  `,
  layers: `
    <path d="M12 3.5l8.5 4.5-8.5 4.5-8.5-4.5z" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M3.5 12l8.5 4.5 8.5-4.5" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M3.5 16l8.5 4.5 8.5-4.5" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  graph: `
    <circle cx="6" cy="12" r="2.2" fill="none" stroke="COLOR" stroke-width="1.8"/>
    <circle cx="17.5" cy="6.5" r="2.2" fill="none" stroke="COLOR" stroke-width="1.8"/>
    <circle cx="17.5" cy="17.5" r="2.2" fill="none" stroke="COLOR" stroke-width="1.8"/>
    <line x1="8" y1="11" x2="15.5" y2="7.5" stroke="COLOR" stroke-width="1.7"/>
    <line x1="8" y1="13" x2="15.5" y2="16.5" stroke="COLOR" stroke-width="1.7"/>
    <line x1="17.5" y1="8.7" x2="17.5" y2="15.3" stroke="COLOR" stroke-width="1.5"/>
  `,
  shield: `
    <path d="M12 3.2l7.5 3v5.4c0 4.6-3.2 8.2-7.5 9.4-4.3-1.2-7.5-4.8-7.5-9.4V6.2z" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M9.2 12.2l2 2 3.8-4" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  default: `
    <rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="COLOR" stroke-width="1.8"/>
    <path d="M10 9.5L7.5 12 10 14.5M14 9.5l2.5 2.5-2.5 2.5" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  `,
};

/**
 * Render an icon scaled into a square bounding box (x, y, size) with fill/stroke `color`.
 */
export function renderIcon(name, x, y, size, color) {
  const key = name.trim().toLowerCase();
  const siSlug = SIMPLE_ICON_MAP[key];
  const scale = size / 24;

  if (siSlug && simpleIcons[siSlug]) {
    const icon = simpleIcons[siSlug];
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})"><path d="${icon.path}" fill="${color}"/></g>`;
  }

  const lineTemplate = LINE_ICONS[key] || LINE_ICONS.default;
  const inner = lineTemplate.replaceAll('COLOR', color);
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})">${inner}</g>`;
}
