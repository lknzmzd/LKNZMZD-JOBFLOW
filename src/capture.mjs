// Runs in Chrome's isolated world, only after the toolbar action.
export function capturePage() {
  const trim = (v) =>
    typeof v === 'string'
      ? v
          .replace(/[\t \u00a0]+/g, ' ')
          .replace(/\n\s*\n+/g, '\n')
          .trim()
      : '';
  const read = (...selectors) => {
    for (const s of selectors) {
      const el = document.querySelector(s);
      const t = trim(el?.innerText || el?.textContent);
      if (t) return t;
    }
    return '';
  };
  const host = location.hostname.toLowerCase(),
    li = /(^|\.)linkedin\.com$/.test(host),
    indeed = /(^|\.)indeed\./.test(host);
  const jobs = [];
  function walk(x, depth = 0) {
    if (depth > 8 || !x || typeof x !== 'object') return;
    if (Array.isArray(x)) return x.slice(0, 200).forEach((y) => walk(y, depth + 1));
    if ([x['@type']].flat().includes('JobPosting')) jobs.push(x);
    for (const key of ['@graph', 'mainEntity', 'itemListElement', 'item']) walk(x[key], depth + 1);
  }
  for (const s of [...document.querySelectorAll('script[type="application/ld+json"]')].slice(0, 30)) {
    try {
      if (s.textContent.length < 1500000) walk(JSON.parse(s.textContent));
    } catch {}
  }
  const ad = jobs.find((j) => j.url === location.href) || (jobs.length === 1 ? jobs[0] : {});
  function plain(html) {
    if (typeof html !== 'string') return '';
    // A detached template keeps the supplied markup inert.
    const node = document.createElement('template');
    const t = html.slice(0, 160000).replace(/<(?:br\b[^>]*|\/(?:p|li|div|h[1-6]))>/gi, '\n');
    try {
      node.innerHTML = t;
      return trim(node.content.textContent);
    } catch {
      return trim(t.replace(/<[^>]*>/g, ' '));
    }
  }
  const address = [ad.jobLocation].flat()[0]?.address;
  const place = [
    address?.addressLocality,
    address?.addressRegion,
    address?.addressCountry?.name || address?.addressCountry,
  ]
    .filter((x) => typeof x === 'string')
    .join(', ');
  const pay = ad.baseSalary?.value;
  const salary = pay
    ? [
        ad.baseSalary?.currency,
        pay.value || [pay.minValue, pay.maxValue].filter(Boolean).join(' – '),
        pay.unitText,
      ]
        .filter((v) => v && typeof v !== 'object')
        .join(' ')
    : '';
  const selection = trim(window.getSelection()?.toString());
  let title = '',
    company = '',
    loc = '',
    body = '';
  if (li) {
    title = read(
      '.job-details-jobs-unified-top-card__job-title',
      '.jobs-unified-top-card__job-title',
      '.top-card-layout__title',
      '.jobs-details h1',
    );
    company = read(
      '.job-details-jobs-unified-top-card__company-name',
      '.jobs-unified-top-card__company-name',
      '.topcard__org-name-link',
      '.top-card-layout__card .topcard__flavor a',
    );
    loc = read(
      '.job-details-jobs-unified-top-card__primary-description-container',
      '.jobs-unified-top-card__bullet',
      '.topcard__flavor--bullet',
    ).split('·')[0];
    body = read('#job-details', '.jobs-description__content', '.show-more-less-html__markup');
  } else if (indeed) {
    title = read(
      '[data-testid="jobsearch-JobInfoHeader-title"]',
      '.jobsearch-JobInfoHeader-title',
    ).replace(/\s*-\s*job post$/i, '');
    company = read(
      '[data-testid="inlineHeader-companyName"]',
      '[data-company-name="true"]',
      '.jobsearch-InlineCompanyRating-companyHeader',
    );
    loc = read(
      '[data-testid="job-location"]',
      '[data-testid="inlineHeader-companyLocation"]',
      '#jobLocationText',
    );
    body = read('#jobDescriptionText', '[data-testid="jobsearch-JobComponent-description"]');
  }
  const standardBody = read(
    '[itemprop="description"]',
    '.job-description',
    '#job-description',
    '[data-automation-id="jobPostingDescription"]',
    '.posting-page .section-wrapper',
    '[data-qa="job-description"]',
    '.job__description',
  );
  const main = read('main article', 'main', 'article');
  const generic =
    main.length <= 60000 &&
    /\b(requirements|qualifications|responsibilities|what you.ll do|about the role|anforderungen|dein profil)\b/i.test(
      main,
    )
      ? main
      : '';
  const description = selection || body || plain(ad.description) || standardBody || generic || '';
  const isJob = !!(ad.title || description || title);
  const mode = /TELECOMMUTE/i.test(ad.jobLocationType)
    ? 'Remote'
    : /hybrid/i.test(loc + ' ' + description.slice(0, 500))
      ? 'Hybrid'
      : /\bremote\b/i.test(loc + ' ' + description.slice(0, 500))
        ? 'Remote'
        : /\bon[ -]?site\b/i.test(loc + ' ' + description.slice(0, 500))
          ? 'On-site'
          : '';
  return {
    title: trim(
      title ||
        ad.title ||
        read('[itemprop="title"]', '[data-automation-id="jobPostingHeader"]', 'main h1', 'h1') ||
        (isJob ? document.title.split(/[|–]/)[0] : ''),
    ).slice(0, 180),
    company: trim(
      company ||
        ad.hiringOrganization?.name ||
        read(
          '[itemprop="hiringOrganization"] [itemprop="name"]',
          '[itemprop="hiringOrganization"]',
          '.company-name',
          '[data-qa="company-name"]',
        ),
    ).slice(0, 160),
    location: trim(
      loc || place || read('[itemprop="jobLocation"]', '.job-location', '[data-qa="job-location"]'),
    ).slice(0, 180),
    description: trim(description).slice(0, 60000),
    url: location.href.slice(0, 4096),
    salary: trim(salary).slice(0, 140),
    mode,
    origin: selection ? 'Selected text' : isJob ? 'Page details' : 'Manual entry',
    truncated: description.length > 60000,
  };
}
export async function activePosting() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !/^https?:/.test(tab.url || ''))
    throw Error('Open a job posting in a normal web tab, or enter the details here.');
  const [injection] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: capturePage,
  });
  if (!injection?.result) throw Error('Could not read the page. Paste the posting below.');
  return injection.result;
}
