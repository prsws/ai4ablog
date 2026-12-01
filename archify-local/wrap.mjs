// Local Archify renderer wrapper — astro-archify's `rendererRoot` points here
// (see astro.config.mjs).
//
// Why: Archify's diagram template loads JetBrains Mono from Google Fonts.
// This site self-hosts its fonts on purpose (see src/styles/global.css), so
// this wrapper runs the Archify renderer bundled in node_modules/astro-archify
// unchanged, then edits the finished diagram file:
//   1. removes the Google Fonts <link> tags,
//   2. swaps JetBrains Mono for the site's own IBM Plex Mono,
//   3. embeds IBM Plex Mono (latin, 400–700) from @fontsource/ibm-plex-mono.
// It also switches on Archify's embed mode when the diagram is shown inside
// a page, so the frame fits the diagram instead of growing to 4000 px.
// The diagram then contacts no one but this site. Works in `astro dev` and
// `astro build`, because both go through the renderer.
//
// If an astro-archify upgrade changes the template so a step no longer
// applies, the render fails loudly instead of quietly calling Google again.

import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)); // repo root
const VENDOR = join(ROOT, 'node_modules/astro-archify/vendor/archify/renderers');
const FONTS = join(ROOT, 'node_modules/@fontsource/ibm-plex-mono/files');
const WEIGHTS = [400, 500, 600, 700];

function fail(message) {
  console.error(`[archify-local] ${message}`);
  process.exit(1);
}

function localizeFonts(html) {
  let out = html
    .replace(/<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com"[^>]*>\s*/g, '')
    .replace(/<noscript>\s*<link href="https:\/\/fonts\.googleapis\.com[^>]*>\s*<\/noscript>\s*/g, '')
    .replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>\s*/g, '')
    .replaceAll("'JetBrains Mono'", "'IBM Plex Mono'")
    .replaceAll('JetBrainsMono-Regular', 'IBMPlexMono');

  if (/fonts\.(googleapis|gstatic)\.com/.test(out)) fail('a Google Fonts reference is still in the diagram; the Archify template changed — update archify-local/wrap.mjs');
  if (out.includes("'JetBrains Mono'")) fail('JetBrains Mono is still referenced; the Archify template changed — update archify-local/wrap.mjs');
  if (out.split('</head>').length !== 2) fail('expected exactly one </head> in the diagram file');

  const faces = WEIGHTS.map((w) => {
    const b64 = readFileSync(join(FONTS, `ibm-plex-mono-latin-${w}-normal.woff2`)).toString('base64');
    return `@font-face{font-family:'IBM Plex Mono';font-style:normal;font-weight:${w};font-display:swap;` +
      `src:url(data:font/woff2;base64,${b64}) format('woff2');}`;
  }).join('\n');

  if (out.split('<head>').length !== 2) fail('expected exactly one <head> in the diagram file');

  return out
    .replace('</head>', `<style id="pepa-local-fonts">\n${faces}\n</style>\n</head>`)
    // Inside a page (an iframe), switch on Archify's embed mode: it fits the
    // diagram to the frame and hides the viewer's buttons. Without it the
    // frame keeps growing to astro-archify's 4000 px cap. "Open full view"
    // isn't framed, so it keeps the full viewer.
    .replace('<head>', "<head>\n<script>if (window.self !== window.top) document.documentElement.setAttribute('data-embed', 'true');</script>");
}

export function run(type) {
  const args = process.argv.slice(2); // <input.json> <output.html>
  const script = join(VENDOR, type, `render-${type}.mjs`);
  const result = spawnSync(process.execPath, [script, ...args], { stdio: 'inherit' });
  if (result.error) fail(`could not start Archify's ${type} renderer: ${result.error.message}`);
  if (result.status !== 0) process.exit(result.status ?? 1);

  const output = args[1];
  if (!output) fail('no output path given');
  writeFileSync(output, localizeFonts(readFileSync(output, 'utf8')), 'utf8');
  process.exit(0);
}
