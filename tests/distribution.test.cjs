const fs = require('node:fs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { unzipSync, strFromU8 } = require('fflate');
const { version } = require('../package.json');
const { origins } = require('../web/origins.cjs')(process.env);
const web = unzipSync(fs.readFileSync('dist/JobFlow-' + version + '-Cloudflare.zip'));
const chrome = unzipSync(web['downloads/JobFlow-' + version + '-Chrome.zip']);
test('site ZIP contains a complete, self-hosted site and private-data-free Chrome distribution', () => {
  for (const f of [
    'index.html',
    '404.html',
    'demo/index.html',
    'demo/dashboard.js',
    '_headers',
    'pdf/pdf.worker.min.mjs',
    'NOTICES.txt',
  ])
    assert(web[f], f);
  for (const f of ['index.html', 'demo/index.html']) {
    const html = strFromU8(web[f]);
    assert.doesNotMatch(html, /__VERSION__|\{\{\w+\}\}|<script>/);
    for (const [, link] of html.matchAll(/(?:href|src)="(?!#|https:)([^"]+)"/g)) {
      const file = new URL(link, 'https://jobflow.invalid/' + f).pathname.slice(1);
      assert(web[file], file);
    }
  }
  for (const name of [...Object.keys(web), ...Object.keys(chrome)])
    assert.doesNotMatch(name, /(backup|\.env|\.git|tests\/|node_modules|\.csv|\.map$)/i);
  assert(!web['manifest.json'] && !chrome['site/downloads/JobFlow-' + version + '-Chrome.zip']);
  assert.match(strFromU8(web['_headers']), /frame-ancestors 'none'/);
});
test('manifest loads exact production origins and resolves every entry point', () => {
  const m = JSON.parse(strFromU8(chrome['manifest.json']));
  assert.equal(m.version, version);
  assert.deepEqual(
    m.content_scripts[0].matches,
    origins.map((o) => o + '/*'),
  );
  for (const f of [
    m.background.service_worker,
    ...m.content_scripts[0].js,
    m.action.default_popup,
    m.options_ui.page,
    ...Object.values(m.icons),
    'site/index.html',
    'site/site.js',
    'site/demo/dashboard.js',
    'pdf/pdf.min.mjs',
  ])
    assert(chrome[f], f);
});
