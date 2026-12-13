// Builds index.html from src/template.html + src/core.cjs.  Usage: node build.mjs [lite|full] [out]
import { readFileSync, writeFileSync } from 'node:fs';
const edition = process.argv[2] || 'lite';
const out = process.argv[3] || 'index.html';
const dir = new URL('.', import.meta.url);
const tpl = readFileSync(new URL('src/template.html', dir), 'utf8');
const core = readFileSync(new URL('src/core.cjs', dir), 'utf8');
const full = edition === 'full';
const banner = full ? '' :
  '<div class="banner"><b>Free version.</b> Up to 3 tenants and 25 expenses, saved on this device. The full version adds unlimited tenants and expenses, backup and restore, CSV export and a print-ready year report: <a href="https://buy.polar.sh/polar_cl_9dEaIz7aOlO4BHjdDPogE91lv14yekBpH1lIP1clH9s">get the full version</a></div>';
const html = tpl
  .replaceAll('__TITLE__', full ? '' : '(free)')
  .replace('__LITE__', full ? 'false' : 'true')
  .replace('__BANNER__', banner)
  .replace('/*__CORE__*/', () => core);
writeFileSync(out, html);
console.log(`built ${edition} -> ${out} (${html.length} bytes)`);
