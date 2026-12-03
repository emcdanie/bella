#!/usr/bin/env node
// Brand favicons: the stacked BELLA mark (approved 24 Nov 2026), used as drawn.
// favicon.svg is a copy of src/assets/brand/marks/bella-stacked.svg, so the
// tab, the Favicon page and the mark never drift apart.
//
//   node scripts/build-favicons.mjs --svg-only   SVGs only (part of npm run build;
//                                                deterministic, diffed by the gate)
//   node scripts/build-favicons.mjs              SVGs + 16/32 PNG, favicon.ico,
//                                                apple-touch-icon 180, icon-512
//                                                (npm run build:favicons; raster output
//                                                varies by platform, so not in the gate)

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const MARK = readFileSync('src/assets/brand/marks/bella-stacked.svg', 'utf8');

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const OUT = 'src/assets/brand/favicon';
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/favicon.svg`, MARK);
  writeFileSync('.storybook/public/favicon.svg', MARK);

  if (process.argv.includes('--svg-only')) {
    console.log(`favicons: svg written `);
    process.exit(0);
  }

  /* Rasterise each size from an SVG whose edge is exactly 1 device pixel at
   * that size, then pack favicon.ico from the 16 and 32 PNGs. */
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const png = {};
  for (const [name, size] of [
    ['favicon-16.png', 16],
    ['favicon-32.png', 32],
    ['apple-touch-icon.png', 180],
    ['icon-512.png', 512],
  ]) {
    const svg = MARK;
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<html><body style="margin:0;background:transparent"><img width="${size}" height="${size}" src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}"></body></html>`
    );
    await page.waitForFunction(() => document.images[0]?.complete);
    const buf = await page.locator('img').screenshot({ omitBackground: true });
    writeFileSync(`${OUT}/${name}`, buf);
    png[size] = buf;
  }
  await browser.close();

  const entries = [16, 32].map((s) => ({ s, data: png[s] }));
  const header = Buffer.alloc(6 + 16 * entries.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  let offset = header.length;
  entries.forEach(({ s, data }, i) => {
    const o = 6 + i * 16;
    header.writeUInt8(s, o);
    header.writeUInt8(s, o + 1);
    header.writeUInt8(0, o + 2);
    header.writeUInt8(0, o + 3);
    header.writeUInt16LE(1, o + 4);
    header.writeUInt16LE(32, o + 6);
    header.writeUInt32LE(data.length, o + 8);
    header.writeUInt32LE(offset, o + 12);
    offset += data.length;
  });
  writeFileSync(`${OUT}/favicon.ico`, Buffer.concat([header, ...entries.map((e) => e.data)]));
  console.log(`favicons: svg + 16/32 png, favicon.ico, apple-touch-icon 180, icon-512 in ${OUT} `);
}
