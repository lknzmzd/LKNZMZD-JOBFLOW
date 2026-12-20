// Requires the full Chromium build. This test has no Chrome API mocks.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

async function run() {
  const dir = path.resolve('dist/chrome');
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--disable-extensions-except=' + dir, '--load-extension=' + dir],
  });
  try {
    context.setDefaultTimeout(10000);
    const worker = context.serviceWorkers()[0] || (await context.waitForEvent('serviceworker'));
    const base = worker.url().split('/routes.js')[0];
    assert.match(base, /^chrome-extension:\/\/[a-p]{32}$/);
    const site = 'https://jobflow.lknzmzd.com';
    await context.route(/^https?:/, (route) => {
      const { origin, pathname } = new URL(route.request().url());
      if (origin !== site) return route.abort();
      const file = path.resolve('dist/site', '.' + (pathname === '/' ? '/index.html' : pathname));
      if (!file.startsWith(path.resolve('dist/site') + '/') || !fs.existsSync(file))
        return route.abort();
      return route.fulfill({ path: file });
    });
    const page = await context.newPage();
    await page.goto(site + '/');
    await page.locator('.connect').click();
    await page.getByText('Extension connected', { exact: true }).waitFor();
    for (const [key, selector] of Object.entries({
      tracker: 'h1',
      new: 'dialog input[name=title]',
      cv: 'dialog textarea',
      archive: '.empty',
      settings: 'dialog .pad',
    })) {
      const [tab] = await Promise.all([
        context.waitForEvent('page'),
        page.locator('.tiles [data-launch="' + key + '"]').click(),
      ]);
      await tab.locator(selector).first().waitFor();
      await tab.waitForURL(base + '/index.html');
      await tab.close();
    }
    await page.locator('.connect').click();
    await page.getByText('Extension disconnected', { exact: true }).waitFor();
    await page.goto(base + '/site/index.html');
    await page.locator('.actions a').click();
    await page.locator('.card').first().waitFor();
    assert.equal(await page.locator('.card').count(), 9);
    await page.locator('.websiteLink').click();
    const [opened] = await Promise.all([
      context.waitForEvent('page'),
      page.locator('.actions .primary').click(),
    ]);
    await opened.locator('h1').waitFor();
    assert.equal(await opened.locator('.card').count(), 0);
    console.log('PASS unpacked MV3 extension, five website shortcuts and isolated demo storage');
  } finally {
    await context.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
