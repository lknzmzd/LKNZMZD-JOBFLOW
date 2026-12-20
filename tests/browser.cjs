// Playwright exercises the packaged UI. Browser extension APIs are simulated.
// For the real companion UI set CAREER_BUNDLE to an offline, bundled build of
// Career Manager's Pages frontend with an entry point mounted in #root.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { zipSync, strToU8 } = require('fflate');
const { capturePage } = require('../src/capture.mjs');
const demo = pathToFileURL(
  path.resolve(`dist/LKNZMZD-JobFlow-${require('../package.json').version}-Demo.html`),
).href;
const btn = (p, name) => p.getByRole('button', { name, exact: true });
const field = (p, name) => p.locator('[name="' + name + '"]');
const log = console.log;
const errors = [];
const shot = async (p, name) => {
  if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, name + '.png') });
};
const manager = 'https://career.lknzmzd.com';
const origin = 'https://jobflow.test';
const files = {
  'https://www.linkedin.com/jobs/view/1255/?trk=feed':
    '<h1 class="job-details-jobs-unified-top-card__job-title">Maintenance Engineer</h1><div class="job-details-jobs-unified-top-card__company-name">Example Engines</div><div class="job-details-jobs-unified-top-card__primary-description-container">Munich · 12 applicants</div><section id="job-details">PLC, Python and Excel required. German preferred.</section>',
  'https://de.indeed.com/viewjob?jk=ab42':
    '<div class="jobsearch-JobInfoHeader-title">QA Engineer - job post</div><div data-testid="inlineHeader-companyName">QA Ltd</div><p data-testid="job-location">Berlin</p><article id="jobDescriptionText">Hybrid job, Java and Selenium</article>',
  'https://careers.example.org/jobs/1':
    '<script type="application/ld+json">{bad}</script><script type="application/ld+json">' +
    JSON.stringify({
      '@graph': [
        {
          '@type': 'JobPosting',
          title: 'Designer',
          hiringOrganization: { name: 'Acme' },
          description: '<p>Figma &amp; UX</p><p>HTML</p>',
          jobLocationType: 'TELECOMMUTE',
          baseSalary: { currency: 'USD', value: { minValue: 90000, maxValue: 120000 } },
        },
      ],
    }) +
    '</script><div id="select">Only selected text</div>',
  'https://careers.example.org/jobs/2': '<main><h1>Welder</h1><p>Requirements: TIG welding</p></main>',
};
const addresses = Object.keys(files);
const cmFixture =
  '<main><button type="button" onclick="document.querySelector(\'dialog\').showModal()">Add goal</button><dialog><form><input name="title"><select name="status"><option>Planned</option></select><textarea name="details"></textarea><input name="evidenceUrl"><button>Save goal</button></form></dialog></main>';
async function cmSeed() {
  const time = new Date().toISOString();
  const doc = {
    schemaVersion: 1,
    profile: {
      name: 'NOT IMPORTED',
      summary: 'Automation and Python',
      headline: 'Developer',
      location: 'Berlin',
      updatedAt: time,
    },
    records: [
      {
        id: crypto.randomUUID(),
        kind: 'skill',
        title: 'PLC',
        organization: '',
        start: '',
        end: '',
        level: 'Working',
        status: '',
        details: 'Control panels',
        evidenceUrl: '',
        evidenceNote: 'NOT IMPORTED',
        projectId: '',
        createdAt: time,
        updatedAt: time,
      },
    ],
  };
  await new Promise((ok, no) => {
    const req = indexedDB.open('career-manager', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('workspaces');
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction('workspaces', 'readwrite');
      tx.objectStore('workspaces').put({ document: doc, revision: 1 }, 'personal');
      tx.oncomplete = () => {
        db.close();
        ok();
      };
      tx.onabort = no;
    };
    req.onerror = no;
  });
}
async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--disable-gpu'],
  });
  try {
    const c = await browser.newContext({ viewport: { width: 1380, height: 940 } });
    c.setDefaultTimeout(4500);
    c.on('page', (p) =>
      p.on('pageerror', (e) => {
        errors.push(e.message);
        console.error(e.message);
      }),
    );
    await c.route(/^https?:/, (route) => {
      const url = route.request().url();
      const html = (body) => route.fulfill({ contentType: 'text/html; charset=utf-8', body });
      if (files[url]) return html(files[url]);
      if (url.startsWith(origin + '/')) {
        const f = path.basename(new URL(url).pathname);
        if (f === 'favicon.ico') return route.fulfill({ status: 204 });
        return route.fulfill({
          path: path.resolve('dist/chrome', url.includes('/pdf/') ? 'pdf' : '', f),
        });
      }
      if (url === manager + '/cm.js' && process.env.CAREER_BUNDLE)
        return route.fulfill({ path: path.resolve(process.env.CAREER_BUNDLE) });
      if (url === manager + '/')
        return html(
          process.env.CAREER_BUNDLE ? '<div id="root"></div><script src="/cm.js"></script>' : cmFixture,
        );
      return route.abort();
    });
    const p = await c.newPage();
    await p.goto(demo);
    await p.locator('.card').first().waitFor();
    assert.equal(await p.locator('.card').count(), 9);
    await btn(p, 'Senior Product Designer').click();
    await p.locator('.gap .tag').first().click();
    assert.match(await p.locator('.evidence').innerText(), /Motion design preferred/);
    await btn(p, 'Done').click();
    await p.locator('.search input').fill('Linear');
    assert.equal(await p.locator('.card').count(), 1);
    await btn(p, 'Clear search').click();
    await btn(p, 'Filters').click();
    await p.locator('.filterBox select').first().selectOption('Remote');
    await btn(p, 'Done').click();
    assert.equal(await p.locator('.card').count(), 4);
    await btn(p, 'Filters').click();
    await btn(p, 'Reset').click();
    await btn(p, 'List view').click();
    assert.equal(await p.locator('.listitem').count(), 9);
    await btn(p, 'Board view').click();
    await p.locator('.card').first().dragTo(p.locator('.lane.st1 .lanehead'));
    await p.waitForFunction(() => document.querySelectorAll('.lane.st1 article').length === 4);
    await p.reload();
    await p.locator('.lane.st1 .card').first().waitFor();
    assert.equal(await p.locator('.lane.st1 .card').count(), 4);
    await btn(p, 'Options for Linear Senior Product Designer').click();
    await btn(p.locator('.menu'), 'Archived').click();
    await p.waitForFunction(() => document.querySelectorAll('article').length === 8);
    await btn(p, 'Archive').click();
    assert.equal(await p.locator('article').count(), 1);
    await btn(p, 'Tracker').click();
    await btn(p, 'Add job').first().click();
    await field(p, 'title').fill('Test role');
    await field(p, 'company').fill('<company>');
    await field(p, 'description').fill('Figma, Docker, Python');
    await field(p, 'extra').fill('SolidWorks');
    await field(p, 'notes').fill('Test note');
    await field(p, 'next').fill('2031-02-01');
    await btn(p, 'Save job').click();
    await btn(p, 'Test role').click();
    assert.equal(await p.locator('.gap .tag').count(), 3);
    await btn(p, 'Edit job').click();
    await field(p, 'stage').selectOption('Interview');
    await btn(p, 'Save changes').click();
    await p.locator('.lane.st2').getByText('Test role').waitFor();
    const [csv] = await Promise.all([p.waitForEvent('download'), btn(p, 'Export').click()]);
    assert.match(fs.readFileSync(await csv.path(), 'utf8'), /Test role/);
    await btn(p, 'Test role').click();
    await btn(p, 'Delete job').click();
    await p.locator('.destructive').click();
    await p.waitForFunction(() => document.querySelectorAll('article').length === 8);
    log('PASS demo • search, filter, list, drag, archive, persistence, CRUD, evidence and CSV');
    for (const width of [320, 390, 651, 769, 1024, 1440]) {
      await p.setViewportSize({ width, height: 840 });
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'overflow ' + width,
      );
    }
    log('PASS responsive tracker at six sizes');
    const ad = await c.newPage();
    await ad.goto(addresses[1]);
    const indeed = await ad.evaluate(capturePage);
    assert.deepEqual(
      [indeed.company, indeed.title, indeed.location, indeed.mode],
      ['QA Ltd', 'QA Engineer', 'Berlin', 'Hybrid'],
    );
    await ad.goto(addresses[2]);
    const ld = await ad.evaluate(capturePage);
    assert.equal(ld.description, 'Figma & UX\nHTML');
    assert.equal(ld.mode, 'Remote');
    assert.equal(ld.salary, 'USD 90000 – 120000');
    await ad.evaluate(() => getSelection().selectAllChildren(document.getElementById('select')));
    assert.equal((await ad.evaluate(capturePage)).description, 'Only selected text');
    await ad.goto(addresses[3]);
    assert.match((await ad.evaluate(capturePage)).description, /welding/);
    log('PASS Indeed, JSON-LD, plain page and selection fixtures');
    const pdf = await ad.pdf();
    const docx = Buffer.from(
      zipSync({
        'word/document.xml': strToU8(
          '<w:document xmlns:w="urn:test"><w:p><w:r><w:t>Figma and Jira</w:t></w:r></w:p></w:document>',
        ),
      }),
    );
    await btn(p, 'My CV').click();
    const upload = async (page, name, buffer) =>
      page
        .locator('input[type=file]')
        .setInputFiles({ name, buffer, mimeType: 'application/octet-stream' });
    await upload(p, 'cv.docx', docx);
    await p.waitForFunction(() => document.querySelector('textarea').value === 'Figma and Jira');
    await upload(p, 'cv.pdf', pdf);
    await p.waitForFunction(
      () =>
        document.querySelector('textarea').value.includes('welding') || document.querySelector('.error'),
    );
    assert.match(
      await p.locator('textarea').inputValue(),
      /welding/,
      await p
        .locator('.error')
        .allTextContents()
        .then((x) => x[0]),
    );
    await upload(
      p,
      'career.json',
      Buffer.from(
        JSON.stringify({ schemaVersion: 1, profile: null, records: [{ kind: 'skill', title: 'SQL' }] }),
      ),
    );
    await p.waitForFunction(() => document.querySelector('textarea').value === 'SQL');
    await btn(p, 'Save CV').click();
    await p.locator('dialog').waitFor({ state: 'hidden' });
    await p.reload();
    await btn(p, 'My CV').click();
    assert.equal(await p.locator('textarea').inputValue(), 'SQL');
    log('PASS DOCX, PDF and Career Manager JSON imports and persisted CV');
    await ad.goto(addresses[0]);
    const tabs = new Map([[1, ad]]);
    let tabNo = 2;
    const seed = await c.newPage();
    await seed.goto(manager + '/');
    await seed.evaluate(cmSeed);
    await seed.close();
    async function mock(page) {
      await page.exposeFunction('jobflowExecute', async (id, fn, args) => [
        { result: await tabs.get(id).evaluate('(' + fn + ')(...' + JSON.stringify(args) + ')') },
      ]);
      await page.exposeFunction('jobflowCreate', async (url) => {
        const id = tabNo++,
          tab = await c.newPage();
        tabs.set(id, tab);
        await tab.goto(url);
        return { id };
      });
      await page.exposeFunction('jobflowGet', async (id) => ({
        id,
        status: 'complete',
        url: tabs.get(id).url(),
        active: false,
      }));
      await page.exposeFunction('jobflowClose', (id) => tabs.get(id).close());
      await page.addInitScript((active) => {
        Object.assign((window.chrome ||= {}), {
          runtime: { getURL: (file) => location.origin + '/' + file },
          tabs: {
            query: async () => [{ id: 1, url: active }],
            create: ({ url }) => window.jobflowCreate(url),
            get: window.jobflowGet,
            remove: window.jobflowClose,
          },
          permissions: { request: async () => true, contains: async () => true },
          scripting: {
            executeScript: ({ target, func, args = [] }) =>
              window.jobflowExecute(target.tabId, func.toString(), args),
          },
        });
      }, addresses[0]);
    }
    const popup = await c.newPage();
    await mock(popup);
    await popup.setViewportSize({ width: 408, height: 600 });
    await popup.goto(origin + '/popup.html');
    await field(popup, 'title').waitFor();
    assert.equal(await field(popup, 'company').inputValue(), 'Example Engines');
    assert.equal(await field(popup, 'location').inputValue(), 'Munich');
    assert.equal(await field(popup, 'url').inputValue(), 'https://www.linkedin.com/jobs/view/1255/');
    await shot(popup, 'popup');
    await btn(popup, 'Save job').click();
    await popup.getByText('Job saved').waitFor();
    await popup.reload();
    await popup.getByText(/Already in Saved/).waitFor();
    assert(await btn(popup, 'Save job').isDisabled());
    log('PASS packaged popup • simulated activeTab, LinkedIn fixture, duplicate prevention');
    const app = await c.newPage();
    await mock(app);
    await app.goto(origin + '/index.html#cv');
    await app.locator('textarea').waitFor();
    assert.equal(await app.locator('textarea').inputValue(), '');
    await upload(app, 'CV.pdf', pdf);
    await app.waitForFunction(
      () =>
        document.querySelector('textarea').value.includes('welding') || document.querySelector('.error'),
    );
    assert.match(
      await app.locator('textarea').inputValue(),
      /welding/,
      await app
        .locator('.error')
        .allTextContents()
        .then((x) => x[0]),
    );
    await btn(app, 'Import from Career Manager').click();
    await app.waitForFunction(
      () =>
        document.querySelector('textarea').value.includes('Control panels') ||
        document.querySelector('.error'),
    );
    const text = await app.locator('textarea').inputValue();
    assert.match(text, /Control panels/);
    assert(!text.includes('NOT IMPORTED'));
    await btn(app, 'Save CV').click();
    await btn(app, 'Maintenance Engineer').click();
    await btn(app, 'Career Manager goal').click();
    await btn(app, 'Open draft in Career Manager').click();
    await app.getByText(/Draft opened in Career Manager/).waitFor();
    const goal = tabs.get(tabNo - 1);
    assert.equal(await field(goal, 'title').inputValue(), 'Maintenance Engineer · Example Engines');
    assert.match(await field(goal, 'details').inputValue(), /Excel/);
    assert.equal(
      await field(goal, 'evidenceUrl').inputValue(),
      'https://www.linkedin.com/jobs/view/1255/',
    );
    const revision = () =>
      goal.evaluate(
        () =>
          new Promise((resolve) => {
            const req = indexedDB.open('career-manager');
            req.onsuccess = () => {
              const db = req.result,
                read = db.transaction('workspaces').objectStore('workspaces').get('personal');
              read.onsuccess = () => {
                resolve(read.result.revision);
                db.close();
              };
            };
          }),
      );
    assert.equal(await revision(), 1);
    if (process.env.CAREER_BUNDLE) {
      await btn(goal, 'Save goal').click();
      await goal.getByText('Record saved').waitFor();
      assert.equal(await revision(), 2);
    }
    log(
      'PASS packaged dashboard • PDF and Career Manager import, reviewed goal with ' +
        (process.env.CAREER_BUNDLE ? 'local companion frontend' : 'form fixture'),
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
