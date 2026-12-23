import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const baseUrl = process.env.BASE_URL ?? 'http://127.0.0.1:4200';
const outputDir = path.resolve(process.env.SCREENSHOT_DIR ?? '../.visual-screenshots');
const viewports = [
  { name: 'desktop-1366x768', width: 1366, height: 768 },
  { name: 'desktop-1440x900', width: 1440, height: 900 },
  { name: 'desktop-1920x1080', width: 1920, height: 1080 },
  { name: 'tablet-1024x768', width: 1024, height: 768 },
  { name: 'tablet-768x1024', width: 768, height: 1024 },
  { name: 'mobile-390x844', width: 390, height: 844 },
];
const routes = [
  { name: 'home', path: '/home' },
  { name: 'listings-sale', path: '/listings?purpose=For%20Sale&page=1' },
  { name: 'agents', path: '/agents' },
  { name: 'guides', path: '/guides' },
  { name: 'contact', path: '/contact' },
  { name: 'report-issue', path: '/report-issue' },
];

await fs.mkdir(outputDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const measurements = [];
const discoveredRoutes = [...routes];

for (const discovery of [
  { name: 'listing-detail', path: '/listings?purpose=For%20Sale&page=1', selector: 'a[href^="/listings/"]' },
  { name: 'agent-profile', path: '/agents', selector: 'a[href^="/agents/"]' },
]) {
  try {
    await page.goto(`${baseUrl}${discovery.path}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(1800);
    let href = await page.locator(discovery.selector).first().getAttribute('href');
    if (!href && discovery.name === 'listing-detail') {
      const card = page.locator('.listing-card').first();
      if (await card.count()) {
        await card.click({ timeout: 3000 });
        await page.waitForTimeout(700);
        const discoveredUrl = new URL(page.url());
        href = `${discoveredUrl.pathname}${discoveredUrl.search}`;
      }
    }
    if (href) discoveredRoutes.push({ name: discovery.name, path: href });
  } catch {
    // Discovery is best effort; the base route remains part of the validation set.
  }
}

for (const viewport of viewports) {
  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  for (const route of discoveredRoutes) {
    const url = `${baseUrl}${route.path}`;
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(1800);
      const safeName = `${route.name}-${viewport.name}`;
      await page.screenshot({ path: path.join(outputDir, `${safeName}.png`), fullPage: true });
      if (route.name === 'listings-sale') {
        try {
          await page.getByRole('button', { name: /more filters/i }).first().click({ timeout: 2000 });
          await page.waitForTimeout(250);
          await page.screenshot({ path: path.join(outputDir, `listings-more-filters-${viewport.name}.png`), fullPage: true });
          await page.keyboard.press('Escape');
        } catch {
          // The overlay is optional for a given route state.
        }
      }
      if (route.name === 'listing-detail') {
        for (const [suffix, selector] of [
          ['appointment', 'button'],
          ['media-gallery', '.media-gallery__tile--action'],
          ['video-gallery', '.video-card'],
        ]) {
          try {
            const target = selector === 'button'
              ? page.getByRole('button', { name: /schedule|appointment|book/i }).first()
              : page.locator(selector).first();
            if (await target.count()) {
              await target.click({ timeout: 2000 });
              await page.waitForTimeout(250);
              await page.screenshot({ path: path.join(outputDir, `listing-${suffix}-${viewport.name}.png`), fullPage: true });
              await page.keyboard.press('Escape');
            }
          } catch {
            // Overlay controls vary with API content; base detail capture remains valid.
          }
        }
      }
      measurements.push({
        route: route.name,
        viewport: viewport.name,
        url,
        title: await page.title(),
        pageHeight: await page.evaluate(() => document.documentElement.scrollHeight),
        styles: await page.evaluate(() => {
          const selectors = ['body', '.container', 'h1', 'button', '.listing-card', '.mat-mdc-form-field', 'header', 'footer'];
          return Object.fromEntries(selectors.map((selector) => {
            const element = document.querySelector(selector);
            if (!element) return [selector, null];
            const style = getComputedStyle(element);
            const rect = element.getBoundingClientRect();
            return [selector, {
              width: Math.round(rect.width),
              height: Math.round(rect.height),
              fontSize: style.fontSize,
              lineHeight: style.lineHeight,
              padding: style.padding,
              margin: style.margin,
              borderRadius: style.borderRadius,
              boxShadow: style.boxShadow,
            }];
          }));
        }),
      });
    } catch (error) {
      measurements.push({ route: route.name, viewport: viewport.name, url, error: String(error) });
    }
  }
}

await fs.writeFile(path.join(outputDir, 'computed-styles.json'), JSON.stringify(measurements, null, 2));
await browser.close();
console.log(`Captured ${measurements.length} route/viewport checks in ${outputDir}`);
