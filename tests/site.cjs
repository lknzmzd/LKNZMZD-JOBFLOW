// Exercise production assets under the Pages CSP with local fixtures only.
// The browser fixture supplies Chrome's transport. The content script,
// route handler, dashboard bundles and website buttons are the built code.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const origin = 'https://jobflow.lknzmzd.com';
const extension = 'https://extension.invalid';
const load = (name) => fs.readFileSync('dist/chrome/' + name, 'utf8');
const policy = fs.readFileSync('dist/site/_headers', 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const errors = [];
const requests = [];
let listener;
const runtime = {
  onMessage: {
    addListener: (fn) => {
      listener = fn;
    },
  },
  id: 'fixture',
  getURL: (name) => extension + '/' + name,
};
vm.runInNewContext(load('routes.js'), {
  chrome: { runtime, tabs: { create: async ({ url }) => requests.push(url) } },
  URL,
});
const handle = (message) =>
  new Promise((resolve) => {
    const valid = listener(
      message,
      { url: origin + '/', origin, id: runtime.id, tab: { id: 5 }, frameId: 0 },
      resolve,
    );
    if (!valid) resolve(false);
  });

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--disable-gpu'],
  });
  try {
    const c = await browser.newContext();
    c.setDefaultTimeout(9500);
    c.on('page', (page) => {
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
    });
    await c.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin && url.origin !== extension) {
        errors.push('unexpected request: ' + url.origin);
        return route.abort();
      }
      const folder = url.origin === origin ? 'site' : 'chrome';
      const headers = folder === 'site' ? { 'content-security-policy': policy } : {};
      const file = path.resolve(
        'dist/' + folder,
        '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''),
      );
      if (!file.startsWith(path.resolve('dist/' + folder) + '/') || !fs.existsSync(file))
        return route.fulfill({ status: 404 });
      if (file.endsWith('.mjs')) headers['content-type'] = 'text/javascript';
      return route.fulfill({ path: file, headers });
    });
    const page = await c.newPage();
    await page.goto(origin + '/');
    await page.evaluate(() => document.fonts.ready);
    for (const width of [1440, 1024, 812, 768, 390, 320]) {
      await page.setViewportSize({ width, height: width > 1100 ? 960 : 850 });
      await page.evaluate(() => document.fonts.ready);
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'site overflow at ' + width,
      );
      if (process.env.SHOTS)
        await page.screenshot({
          path: path.join(process.env.SHOTS, 'site-' + width + '.png'),
          fullPage: width === 1440,
        });
    }
    await page.locator('.connect').click();
    assert.match(await page.locator('#reason').textContent(), /No extension responded/);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#download').click(),
    ]);
    assert.equal(
      download.suggestedFilename(),
      'JobFlow-' + require('../package.json').version + '-Chrome.zip',
    );
    await page.keyboard.press('Escape');
    await page.locator('.actions .primary').click();
    assert.equal(await page.locator('#reason').textContent(), '');
    await page.locator('.close').click();
    await page.locator('#privacy-link').click();
    assert(await page.locator('details[open] p').first().isVisible());
    console.log('PASS landing page, six breakpoints, privacy, install and download fallback');
    await page.setViewportSize({ width: 1320, height: 840 });
    await page.locator('.actions a').click();
    await page.locator('article.card').first().waitFor();
    assert.equal(await page.locator('article.card').count(), 9);
    const pdf = await page.pdf();
    await page.getByRole('button', { name: 'My CV' }).click();
    await page
      .locator('input[type=file]')
      .setInputFiles({ name: 'sample.pdf', buffer: pdf, mimeType: 'application/pdf' });
    await page.waitForFunction(
      () =>
        document.querySelector('textarea').value.includes('Job tracker') ||
        document.querySelector('.error'),
    );
    assert.match(await page.locator('textarea').inputValue(), /Job tracker/);
    await page.keyboard.press('Escape');
    await page.locator('a.websiteLink').click();
    await page.locator('h1').waitFor();
    console.log('PASS hosted demo and PDF import under the deployed header policy');

    await page.exposeFunction('sendToWorker', handle);
    await page.addInitScript(() => {
      Object.assign((window.chrome ||= {}), {
        runtime: { id: 'fixture', sendMessage: window.sendToWorker },
      });
    });
    await page.addInitScript({ path: path.resolve('dist/chrome/connect.js') });
    await page.goto(origin + '/');
    const tile = (action) => page.locator('.tiles [data-launch="' + action + '"]');
    await tile('cv').click();
    assert(await page.locator('#pairing').isVisible());
    await page.locator('#pairing button').click();
    assert.equal(await page.locator('.status').textContent(), 'Extension connected');
    await page.evaluate(() => document.querySelector('.tiles button').click());
    assert.equal(requests.length, 0);
    assert.equal(await page.locator('dialog').isVisible(), false);
    await page.keyboard.press('Escape');
    await page.reload();
    await page.locator('header .connect').click();
    const app = await c.newPage();
    await app.addInitScript(() => {
      Object.assign((window.chrome ||= {}), { permissions: { contains: async () => false } });
    });
    const expected = {
      tracker: 'h1',
      new: 'dialog input[name=title]',
      cv: 'dialog textarea',
      archive: '.empty',
      settings: 'dialog .pad',
    };
    for (const [action, selector] of Object.entries(expected)) {
      await tile(action).click();
      const url = extension + '/index.html#' + action;
      await page.waitForFunction(() => new Promise((r) => requestAnimationFrame(() => r(true))));
      assert.equal(requests.shift(), url);
      await app.goto('about:blank');
      await app.goto(url);
      await app.locator(selector).first().waitFor();
      assert.equal(await app.locator('article.card').count(), 0);
      if (action === 'archive') assert.equal(await app.locator('h1').textContent(), 'Archive');
    }
    await page.locator('.connect').click();
    assert.equal(await page.locator('.status').textContent(), 'Extension disconnected');
    await tile('cv').click();
    assert.equal(requests.length, 0);
    await page.reload();
    assert.equal(await page.locator('.status').textContent(), 'Extension disconnected');
    console.log(
      'PASS consent, click validation, disconnect, reload and all five extension routes with simulated Chrome messaging',
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
