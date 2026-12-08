/**
 * Renders the social preview card (public/og.jpg, 1200 × 630) with Playwright.
 * Run it again after you change the name or role: `npm run og`.
 * Set CHROMIUM_PATH to use a Chromium binary that is already installed.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = new URL('..', import.meta.url);
const out = fileURLToPath(new URL('public/og.jpg', root));

// The same self-hosted fonts as the site, inlined so the script needs no network.
const font = async (family, file, weight) => {
  const data = await readFile(new URL(`node_modules/@fontsource/${file}`, root));
  return `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${data.toString('base64')})}`;
};
const faces = await Promise.all([
  font('Bebas Neue', 'bebas-neue/files/bebas-neue-latin-400-normal.woff2', 400),
  font('Geist Mono', 'geist-mono/files/geist-mono-latin-400-normal.woff2', 400),
]);

const html = `<!doctype html>
<html>
<head>
<style>
  ${faces.join('\n')}
  *{margin:0;padding:0;box-sizing:border-box}
  body{width:1200px;height:630px;background:#ECEAE2;color:#121413;position:relative;overflow:hidden}
  h1{position:absolute;left:0;right:0;top:172px;text-align:center;font:400 250px/.86 'Bebas Neue';text-transform:uppercase}
  svg{position:absolute;inset:0}
  p{position:absolute;bottom:56px;font:400 20px/1 'Geist Mono';letter-spacing:.14em;text-transform:uppercase;color:#5E6360}
</style>
</head>
<body>
  <h1>Pratik Pawar</h1>
  <svg viewBox="0 0 1200 630" fill="none" stroke="#2234E0" stroke-linecap="round">
    <path d="M1140 322C940 328 400 456 170 478" stroke-width="3.4"/>
    <path d="M170 478C70 486 76 462 130 434" stroke-width="2" opacity=".7"/>
    <path d="M130 434C168 416 212 402 262 386" stroke-width="1.1" opacity=".35"/>
    <circle cx="262" cy="386" r="10" fill="#2234E0" fill-opacity=".22" stroke="none"/>
    <circle cx="262" cy="386" r="4" fill="#2234E0" stroke="none"/>
  </svg>
  <p style="left:64px">Senior Flutter developer</p>
  <p style="right:64px">pratikpwr.me</p>
</body>
</html>`;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out, type: 'jpeg', quality: 88 });
await browser.close();
console.log(`Wrote ${out}`);
