import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const siteDir = fileURLToPath(new URL('../', import.meta.url));
const outputDir = resolve(siteDir, 'dist');
const previewPath = 'assets/about-page-social-preview.png';
const publicPreviewUrl = `https://www.saksorn.com/${previewPath}`;
const renderOrigin = 'http://homepage-preview.test';
const viewport = { width: 1536, height: 765 };
const deviceScaleFactor = 4 / 3; // 2048 x 1020

async function copySite() {
  await rm(outputDir, { recursive: true, force: true });
  await mkdir(outputDir);

  const entries = await readdir(siteDir, { withFileTypes: true });
  const pageFiles = entries.filter(entry => entry.isFile() && /\.(html|css|js|ico|txt|xml|webmanifest)$/.test(entry.name));
  const publicEntries = ['assets', 'skills', ...pageFiles.map(entry => entry.name)];
  await Promise.all(publicEntries.map(name => cp(join(siteDir, name), join(outputDir, name), {
    recursive: true,
    filter: path => basename(path) !== '.DS_Store',
  })));
}

async function launchBrowser() {
  if (process.platform !== 'linux') {
    return chromium.launch({ channel: 'chrome' });
  }

  const { default: linuxChromium } = await import('@sparticuz/chromium');
  return chromium.launch({
    args: [...linuxChromium.args, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    executablePath: await linuxChromium.executablePath(),
  });
}

async function renderPreview() {
  const browser = await launchBrowser();
  try {
    // Reduced motion draws the hero's finished frame at once, so previews are repeatable.
    const page = await browser.newPage({ viewport, deviceScaleFactor, colorScheme: 'light', reducedMotion: 'reduce' });
    await page.route(`${renderOrigin}/**`, async route => {
      const { pathname } = new URL(route.request().url());
      const path = resolve(outputDir, `.${decodeURIComponent(pathname)}`, ...(pathname.endsWith('/') ? ['index.html'] : []));
      if (!path.startsWith(outputDir + sep)) return route.fulfill({ status: 404 });
      try {
        await route.fulfill({ path });
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        await route.fulfill({ status: 404 });
      }
    });
    await page.goto(renderOrigin, { waitUntil: 'load' });

    // The dot portrait needs WebGL. Without it the hero shows the photo, which is a fine preview too.
    await page.waitForFunction(() => document.documentElement.dataset.field === 'ready', null, { timeout: 20000 });
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: '.reveal, .view { display: none !important; }' });
    await page.waitForTimeout(800);

    return await page.screenshot({ animations: 'disabled', type: 'png' });
  } finally {
    await browser.close();
  }
}

async function publishPreview(image) {
  const version = createHash('sha256').update(image).digest('hex').slice(0, 12);
  const imageUrl = `${publicPreviewUrl}?v=${version}`;
  const previousUrl = /"https:\/\/www\.saksorn\.com\/assets\/about-page-social-preview\.png(?:\?[^"]*)?"/g;
  await writeFile(join(outputDir, previewPath), image);

  const entries = await readdir(outputDir, { recursive: true, withFileTypes: true });
  const pages = entries.filter(entry => entry.isFile() && entry.name.endsWith('.html'));
  await Promise.all(pages.map(async entry => {
    const path = join(entry.parentPath, entry.name);
    const source = await readFile(path, 'utf8');
    const updated = source.replace(previousUrl, `"${imageUrl}"`);
    if (updated !== source) await writeFile(path, updated);
  }));
  console.log(`Generated About link preview ${version}`);
}

await copySite();
await publishPreview(await renderPreview());
