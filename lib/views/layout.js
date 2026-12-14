import { IMPORT_MAP } from '../http.js';

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// Data for the page's script. Escaped so nothing in it can close the tag.
export const data = (id, value) => `<script type="application/json" id="${id}">${JSON.stringify(value).replace(/</g, '\\u003c')}</script>`;

export function page(config, { title, body, script, styles = [], cls = '', description = '', party = false }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#a00a22">
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">` : '<meta name="robots" content="noindex">'}
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
${['base', ...styles].map((s) => `<link rel="stylesheet" href="/assets/styles/${s}.css">`).join('\n')}
${party ? `<script type="importmap">${IMPORT_MAP}</script>` : ''}
</head>
<body class="${cls}">
${config.draft ? '<p class="draft">Draft site. Details are placeholders, do not send money.</p>' : ''}
${body}
${script ? `<script type="module" src="/assets/pages/${script}.js"></script>` : ''}
</body>
</html>`;
}

export const brand = (config) => `<a class="brand" href="/">${esc(config.name)} ${esc(config.edition)}</a>`;

// The red bar across the top of every page except the event page. `links` is ready-made HTML.
export const topBar = (config, links = '', label = 'Site') => `
<header class="top">${brand(config)}${links ? `<nav aria-label="${label}">${links}</nav>` : ''}</header>`;

export const messageView = (config, title, text) => page(config, {
  title, styles: ['form'],
  body: `${topBar(config)}<main class="single"><h1>${esc(title)}</h1><p class="lede">${esc(text)}</p><a class="go" href="/">Go to the event page</a></main>`,
});
