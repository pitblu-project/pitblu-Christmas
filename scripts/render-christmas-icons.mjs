import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const assets = new URL('../public/assets/', import.meta.url);
const svg = await readFile(new URL('christmas-icon.svg', assets), 'utf8');
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });

try {
  const page = await browser.newPage();
  await page.setContent(`<style>html,body { margin: 0; } svg { display: block; width: 100vw; height: 100vh; }</style>${svg}`);
  for (const size of [192, 512]) {
    await page.setViewportSize({ width: size, height: size });
    await page.screenshot({ path: fileURLToPath(new URL(`christmas-${size}.png`, assets)) });
  }
} finally {
  await browser.close();
}
