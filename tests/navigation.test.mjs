import test from 'node:test';
import assert from 'node:assert/strict';
import { allowedRequest, destinations } from '../src/navigation.mjs';
import settings from '../web/origins.cjs';

const origin = 'https://jobflow.lknzmzd.com';
const sender = { id: 'self', url: origin + '/index.html#workspace', origin, frameId: 0, tab: { id: 5 } };
const message = { type: 'jobflow.open', action: 'tracker' };
const allow = (request = {}, from = {}) =>
  allowedRequest({ ...message, ...request }, { ...sender, ...from }, 'self', [origin]);

test('website opens only the five extension views, with no supplied parameters', () => {
  for (const action of destinations) assert.equal(allow({ action }), 'index.html#' + action);
  for (const action of [
    'delete',
    'capture',
    'https://other.invalid/',
    'cv?text=abc',
    '__proto__',
    ['cv'],
    null,
  ])
    assert.equal(allow({ action }), null);
  assert.equal(allow({ payload: 'data' }), null);
  assert.equal(allow({ type: 'read' }), null);
});
test('reject off-site pages, frames, unrelated extension ids and malformed sources', () => {
  for (const from of [
    { frameId: 2 },
    { id: 'other' },
    { tab: null },
    { url: 'not a URL' },
    { origin: 'null' },
    { url: origin + '/demo/' },
    { url: origin + '.invalid/' },
    { url: origin + ':8080/' },
    { url: 'http://jobflow.lknzmzd.com/' },
  ])
    assert.equal(allow({}, from), null);
});
test('only a production Pages build enables the stable Pages URL', () => {
  const deploy = { CF_PAGES_BRANCH: 'main', CF_PAGES_URL: 'https://abc1234.lknzmzd-jobflow.pages.dev' };
  assert.deepEqual(settings({}), { origins: [origin], site: '' });
  assert.equal(settings({ ...deploy, CF_PAGES_BRANCH: 'preview' }).site, '');
  assert.equal(settings({ ...deploy, CF_PAGES_URL: 'https://jobflow.pages.dev.invalid' }).site, '');
  assert.deepEqual(settings(deploy), {
    origins: [origin, 'https://lknzmzd-jobflow.pages.dev'],
    site: 'https://lknzmzd-jobflow.pages.dev',
  });
  assert.equal(settings({ ...deploy, JOBFLOW_SITE: origin + '/' }).site, origin);
  for (const value of [
    '*',
    'http://jobflow.lknzmzd.com',
    'https://x.pages.dev/path',
    'https://x.pages.dev.evil.org',
  ])
    assert.throws(() => settings({ JOBFLOW_SITE: value }));
});
