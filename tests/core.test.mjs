import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compare,
  safeUrl,
  careerText,
  goalDraft,
  prepare,
  duplicate,
  csv,
  blank,
} from '../src/core.mjs';
import { parseBackup } from '../src/storage.mjs';
import { example } from '../src/demo.mjs';
const role = {
  ...blank(),
  company: 'Acme',
  title: 'Developer',
  description: 'Requirements: React.js, Python, TypeScript, C++ and C#.\nPreferred: SQL.',
};
test('job links preserve job IDs, remove attribution', () => {
  assert.equal(
    safeUrl('https://www.linkedin.com/jobs/search/?currentJobId=12345&trk=foo'),
    'https://www.linkedin.com/jobs/view/12345/',
  );
  assert.equal(
    safeUrl('https://www.linkedin.com/jobs/view/engineering-12345/?trackingId=x'),
    'https://www.linkedin.com/jobs/view/12345/',
  );
  assert.equal(
    safeUrl('https://de.indeed.com/jobs?q=dev&vjk=ac420'),
    'https://de.indeed.com/viewjob?jk=ac420',
  );
  assert.equal(
    safeUrl('https://jobs.example/jobs?refId=x&id=23&utm_campaign=q&token=secret'),
    'https://jobs.example/jobs?id=23',
  );
});
test('refuse unsafe, invalid and credentialed links', () => {
  for (const url of [
    'javascript:alert(1)',
    'file:///tmp',
    'data:text/html,test',
    'bad',
    'https://user:pass@example.org/',
  ])
    assert.equal(safeUrl(url), '');
  assert.throws(() => prepare({ ...role, url: 'javascript:alert(1)' }));
});
test('links deduplicate even after a role is renamed', () => {
  const j = prepare({ ...role, url: 'https://uk.indeed.com/viewjob?jk=abc' });
  assert.equal(duplicate([j], { ...role, title: 'New', url: 'https://uk.indeed.com/jobs?vjk=abc' }), j);
  assert.equal(duplicate([j], j), undefined);
});
test('stage changes append one dated history entry per transition', () => {
  const first = prepare(role),
    second = prepare({ ...first, stage: 'Applied' }, first);
  assert.equal(first.history.length, 1);
  assert.deepEqual(
    prepare({ ...second, notes: 'New note' }, second).history.map((h) => h.stage),
    ['Saved', 'Applied'],
  );
  assert.throws(() => prepare({ ...role, stage: 'bogus' }));
});
test('CV matching respects punctuation, aliases and token boundaries', () => {
  const a = compare(role, 'React, C++, C#, SQLAlchemy and scripting');
  assert.equal(a.score, 50);
  assert.deepEqual(a.missing.map((t) => t.label).sort(), ['Python', 'SQL', 'TypeScript']);
  assert(a.missing.find((t) => t.label === 'SQL').nice);
  assert(!compare({ description: 'Java and SQL' }, 'JavaScript, MySQL').hits.length);
  assert.equal(
    compare({ description: 'PLC programming, Microsoft Excel, German' }, 'SPS, Excel, Deutsch').score,
    100,
  );
});
test('manual terms are literal and missing CV or requirements leave score unset', () => {
  assert.equal(compare(role, '').score, null);
  assert.equal(compare({ description: '' }, 'Python').score, null);
  const a = compare({ extra: 'AutoStore, [abc], Custom.tool' }, 'AutoStore, abc, Custom.tool');
  assert.deepEqual(
    a.missing.map((t) => t.label),
    ['[abc]'],
  );
});
test('experience comparison is numeric with evidence', () => {
  const j = { description: 'At least 5+ years of experience with Python.' };
  assert.equal(compare(j, '4 years of Python experience').score, 50);
  assert.equal(compare(j, '10 years of experience with Python.').score, 100);
});
test('Career Manager import omits names, goals and evidence', () => {
  const doc = {
    schemaVersion: 1,
    profile: { name: 'Hidden', summary: 'Automation' },
    records: [
      { kind: 'skill', title: 'PLC', level: 'Working', evidenceNote: 'secret' },
      { kind: 'goal', title: 'Python' },
    ],
  };
  assert.equal(careerText(doc), 'Automation\nPLC · Working');
  assert.throws(() => careerText({ ...doc, schemaVersion: 9 }));
  assert.throws(() => careerText({ schemaVersion: 1, records: [] }));
});
test('Career goal excludes CV contents and notes', () => {
  const d = goalDraft(
    { ...role, notes: 'PRIVATE', url: 'https://example.org/' },
    'Python. CONFIDENTIAL.',
  );
  assert(!JSON.stringify(d).match(/PRIVATE|CONFIDENTIAL|Python/));
  assert(d.details.includes('React'));
  assert.equal(d.evidenceUrl, 'https://example.org/');
});
test('CSV escapes formula prefixes, quotes and line breaks', () => {
  const j = prepare({ ...role, title: ' =2+2', notes: '"note"\nabc' });
  const data = csv([j], 'CV contents');
  assert(data.includes("'=2+2"));
  assert(data.includes('""note""\nabc'));
  assert(!data.includes('CV contents'));
});
test('backup round trip validates records', () => {
  const data = { ...example(), format: 'jobflow-1' },
    out = parseBackup(data);
  assert.equal(out.jobs.length, 9);
  assert.equal(out.cv, data.cv);
  assert.deepEqual(out.jobs[7].history, data.jobs[7].history);
  assert.throws(() => parseBackup({ ...data, jobs: [{ ...data.jobs[0], url: 'javascript:alert(1)' }] }));
});
test('manifest restricts the connection script to JobFlow and keeps Career Manager optional', async () => {
  const { default: m } = await import('../src/manifest.json', { with: { type: 'json' } });
  assert.equal(m.manifest_version, 3);
  assert.deepEqual(m.permissions, ['activeTab', 'scripting']);
  assert(!m.host_permissions && !m.externally_connectable);
  assert.deepEqual(m.content_scripts, [
    { matches: ['https://jobflow.lknzmzd.com/*'], js: ['connect.js'], run_at: 'document_start' },
  ]);
  assert.deepEqual(m.optional_host_permissions, ['https://career.lknzmzd.com/*']);
});
