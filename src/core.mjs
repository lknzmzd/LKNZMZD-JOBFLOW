export const stages = ['Saved', 'Applied', 'Interview', 'Offer', 'Archived'];
export const workModes = ['', 'Remote', 'Hybrid', 'On-site'];
export const careerOrigin = 'https://career.lknzmzd.com';
export const blank = () => ({
  title: '',
  company: '',
  location: '',
  salary: '',
  mode: '',
  description: '',
  url: '',
  notes: '',
  extra: '',
  stage: 'Saved',
  next: '',
  event: '',
  history: [],
});
export function safeUrl(input) {
  if (!input || input.length > 4096) return '';
  try {
    const u = new URL(input);
    if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) return '';
    if (/(^|\.)linkedin\.com$/i.test(u.hostname)) {
      const id =
        u.searchParams.get('currentJobId') || u.pathname.match(/\/jobs\/view\/(?:.*-)?(\d+)\/?$/)?.[1];
      if (id && /^\d+$/.test(id)) return 'https://www.linkedin.com/jobs/view/' + id + '/';
    }
    if (/(^|\.)indeed\.(com(\.[a-z]{2})?|[a-z]{2}|co\.[a-z]{2})$/i.test(u.hostname)) {
      const id = u.searchParams.get('vjk') || u.searchParams.get('jk');
      if (id && /^[a-z0-9_-]+$/i.test(id)) return u.origin + '/viewjob?jk=' + id;
    }
    for (const key of [...u.searchParams.keys()])
      if (
        /^(utm_|trk$|trkInfo$|refId$|trackingId$|fbclid$|gclid$|session(id)?$|auth$|token$|access_token$|signature$|password$|key$|api_key$|x-amz-)/i.test(
          key,
        )
      )
        u.searchParams.delete(key);
    return u.href;
  } catch {
    return '';
  }
}
export function duplicate(jobs, j) {
  const key = safeUrl(j.url).replace(/\/$/, '');
  const sameTitle = (x) =>
    x.title.trim().toLowerCase() === j.title.trim().toLowerCase() &&
    x.company.trim().toLowerCase() === j.company.trim().toLowerCase();
  return jobs.find(
    (x) =>
      x.id !== j.id &&
      ((key && safeUrl(x.url).replace(/\/$/, '') === key) ||
        (!key && !x.url && sameTitle(x) && x.location.trim() === j.location.trim())),
  );
}
export function prepare(input, previous, now = new Date().toISOString()) {
  const j = { ...blank(), ...input };
  for (const key of Object.keys(blank())) if (typeof j[key] === 'string') j[key] = j[key].trim();
  if (!j.title || !j.company) throw Error('Add the job title and company.');
  if (j.url && !safeUrl(j.url)) throw Error('Use an HTTP or HTTPS job link without sign-in details.');
  if (!stages.includes(j.stage) || !workModes.includes(j.mode))
    throw Error('Choose a valid stage and work mode.');
  if (j.description.length > 60000 || j.notes.length > 12000 || j.extra.length > 1200)
    throw Error('Shorten the description, notes or extra requirements.');
  j.url = safeUrl(j.url);
  j.id = previous?.id || crypto.randomUUID();
  j.created = previous?.created || now;
  j.updated = now;
  j.history = previous?.history?.slice() || [];
  if (previous?.stage !== j.stage) j.history.push({ stage: j.stage, at: now });
  return j;
}
export function csv(jobs, cv) {
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  return (
    '\uFEFF' +
    [
      [
        'Job title',
        'Company',
        'Location',
        'Mode',
        'Salary',
        'Stage',
        'Added',
        'First applied',
        'Next date',
        'Next step',
        'CV coverage',
        'Not found in CV',
        'Job URL',
        'Notes',
        'Description',
      ],
      ...jobs.map((j) => {
        const a = compare(j, cv);
        return [
          j.title,
          j.company,
          j.location,
          j.mode,
          j.salary,
          j.stage,
          j.created,
          j.history.find((h) => h.stage === 'Applied')?.at,
          j.next,
          j.event,
          a.score == null ? '' : a.score + '%',
          a.missing.map((t) => t.label).join(', '),
          safeUrl(j.url),
          j.notes,
          j.description,
        ];
      }),
    ]
      .map((row) => row.map(cell).join(','))
      .join('\r\n')
  );
}
// Each line groups literal aliases for one requirement. Keep short terms token bounded.
const dictionary = [
  'Figma',
  'FigJam',
  'Sketch',
  'Adobe XD',
  'Adobe Illustrator|Illustrator',
  'Photoshop|Adobe Photoshop',
  'InDesign',
  'Adobe Creative Suite|Adobe Creative Cloud',
  'After Effects',
  'Framer',
  'Webflow',
  'Design systems|design system',
  'Prototyping|prototypes|prototype|prototypen',
  'Wireframing|wireframes|wireframe',
  'User research|UX research|Nutzerforschung',
  'Usability testing|usability tests',
  'Interaction design',
  'Visual design',
  'Product design',
  'Motion design',
  'Accessibility|WCAG|a11y|Barrierefreiheit',
  'UX|user experience',
  'UI|user interface',
  'Responsive design',
  'User flows',
  'Information architecture',
  'A/B testing|A/B tests|split testing',
  'Typography',
  'HTML|HTML5',
  'CSS|CSS3',
  'JavaScript|JS|ECMAScript',
  'TypeScript',
  'React|React.js|ReactJS',
  'Next.js|NextJS',
  'Node.js|NodeJS',
  'Vue|Vue.js',
  'Angular',
  'Tailwind CSS|Tailwind',
  'REST|RESTful|REST APIs',
  'GraphQL',
  'Python',
  'Java',
  'C++',
  'C#',
  '.NET|dotnet',
  'Go|Golang',
  'Rust',
  'PHP',
  'Swift',
  'Kotlin',
  'Django',
  'Flask',
  'Spring Boot',
  'Git',
  'GitHub',
  'CI/CD|continuous integration',
  'Docker',
  'Kubernetes|K8s',
  'Terraform',
  'AWS|Amazon Web Services',
  'Azure|Microsoft Azure',
  'Google Cloud|GCP',
  'Linux',
  'SQL',
  'PostgreSQL|Postgres',
  'MySQL',
  'MongoDB',
  'Redis',
  'Data analysis|data analytics|Datenanalyse',
  'Data visualization|data visualisation',
  'Tableau',
  'Power BI|PowerBI',
  'Excel|Microsoft Excel',
  'PowerPoint',
  'Microsoft Office|MS Office',
  'Google Sheets',
  'Pandas',
  'NumPy',
  'Machine learning|ML',
  'TensorFlow',
  'PyTorch',
  'ETL',
  'Statistics|Statistik',
  'Agile',
  'Scrum',
  'Kanban',
  'Jira',
  'Confluence',
  'Notion',
  'Miro',
  'Asana',
  'Roadmapping|product roadmaps|roadmaps',
  'Product management|product manager',
  'Project management|project manager|Projektmanagement',
  'Stakeholder management',
  'Leadership|team leadership|Führungserfahrung',
  'Mentoring',
  'Communication|communication skills|Kommunikationsfähigkeit',
  'Collaboration|cross-functional collaboration',
  'Teamwork|Teamfähigkeit',
  'Problem solving|problem-solving',
  'Negotiation',
  'Customer support|customer service|Kundenservice',
  'Salesforce',
  'CRM',
  'HubSpot',
  'SEO',
  'Google Analytics|GA4',
  'Google Ads',
  'Copywriting',
  'Marketing',
  'Social media',
  'Content strategy',
  'Brand strategy',
  'SAP',
  'SAP EWM',
  'SAP S/4HANA',
  'ERP',
  'WMS|warehouse management system',
  'Logistics|Logistik',
  'Supply chain',
  'Inventory management|Bestandsmanagement',
  'Forklift license|forklift licence|Staplerschein',
  'AutoCAD',
  'CAD',
  'SolidWorks',
  'PLC|SPS|programmable logic controller',
  'Siemens',
  'TIA Portal',
  'SCADA',
  'Robotics|Robotik',
  'Mechatronics|Mechatronik',
  'Electrical engineering|Elektrotechnik',
  'Mechanical engineering|Maschinenbau',
  'CNC',
  'Quality management|Qualitätsmanagement',
  'Lean manufacturing|Lean production',
  'Six Sigma',
  'ISO 9001',
  'GMP',
  'HACCP',
  'PMP',
  'ITIL',
  'CISSP',
  'CPA',
  "Bachelor’s degree|bachelor|bachelor's|BSc|B.Sc|BEng|BA degree",
  "Master’s degree|master|master's|MSc|M.Sc|MEng|MA degree",
  'PhD|Ph.D|doctorate|Promotion zum Doktor',
  'English|Englisch',
  'German|Deutsch|Deutschkenntnisse',
  'French|Französisch',
  'Spanish|Spanisch',
  'Russian|Russisch',
  'Turkish|Türkisch',
  'Azerbaijani|Azeri',
  "Driving licence|driving license|driver's license|Führerschein",
];
const normalize = (s) => s.normalize('NFKC').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').toLowerCase();
function expression(items) {
  const source = items
    .map((x) => (x === 'JS' ? '(?<![.])' : '') + normalize(x).replace(/[.*+?^$()|[\]\\]/g, '\\$&'))
    .join('|');
  return new RegExp('(?<![\\p{L}\\p{N}_])(?:' + source + ')(?![\\p{L}\\p{N}_])', 'u');
}
const vocab = dictionary.map((line) => {
  const names = line.split('|');
  return { label: names[0], rx: expression(names) };
});
const excerpt = (s, index) =>
  (index > 55 ? '…' : '') +
  s.slice(Math.max(index - 55, 0), index + 95).trim() +
  (index + 95 < s.length ? '…' : '');
const years = /\b(\d{1,2})\s*\+?\s*(?:years?|yrs?|jahre?n?)\b/gi;
const optional = /nice.to.have|preferred|bonus|optional|a plus|wünschenswert|von vorteil/i;
const must = /required|requirements|qualifications|must.have|anforderungen/i;
export function compare(job, cv = '') {
  const description = job.description || '';
  const lines = description.split(/\n+|(?<=[.!?])\s+/).slice(0, 2000);
  let pref = false;
  const rows = lines
    .filter((x) => x.trim())
    .map((line) => {
      if (line.length < 65 && !/[.!?]$/.test(line) && (optional.test(line) || must.test(line)))
        pref = optional.test(line);
      return { line, n: normalize(line), nice: optional.test(line) || (!must.test(line) && pref) };
    });
  const doc = normalize(description),
    resume = normalize(cv),
    criteria = [],
    text = cv.replace(/\s+/g, ' ');
  function add(label, source, index, nice = false) {
    criteria.push({
      label,
      source: source.slice(0, 500),
      nice,
      found: index >= 0,
      evidence: index < 0 ? '' : excerpt(text, index),
    });
  }
  for (const { label, rx } of vocab) {
    if (!rx.test(doc)) continue;
    const matches = rows.filter((r) => rx.test(r.n));
    const r = matches.find((x) => !x.nice) || matches[0];
    add(label, r?.line || excerpt(description, doc.search(rx)), resume.search(rx), r?.nice);
  }
  for (const item of (job.extra || '')
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 40)) {
    if (criteria.some((q) => normalize(q.label) === normalize(item))) continue;
    add(item, 'Added manually', resume.search(expression([item])));
  }
  const yearsInCv = [...resume.matchAll(years)];
  const exp = rows.find(
    (r) => /\b(?:experience|erfahrung|berufserfahrung)\b/i.test(r.n) && r.n.match(years),
  );
  if (exp) {
    const n = Number([...exp.n.matchAll(years)][0][1]);
    if (n > 0)
      add(
        n + '+ years (check field)',
        exp.line,
        yearsInCv.find((m) => Number(m[1]) >= n)?.index ?? -1,
        exp.nice,
      );
  }
  const hits = criteria.filter((q) => q.found),
    missing = resume.trim() ? criteria.filter((q) => !q.found) : [];
  return {
    criteria,
    hits,
    missing,
    score: resume.trim() && criteria.length ? Math.round((100 * hits.length) / criteria.length) : null,
  };
}
export function careerText(doc) {
  if (
    doc?.schemaVersion !== 1 ||
    !Array.isArray(doc.records) ||
    doc.records.length > 500 ||
    !doc.records.every(
      (r) =>
        typeof r?.title === 'string' &&
        ['experience', 'education', 'skill', 'certification', 'achievement', 'project', 'goal'].includes(
          r.kind,
        ),
    )
  )
    throw Error('Choose a Career Manager v1 JSON export.');
  const fields = [doc.profile?.headline, doc.profile?.summary];
  for (const r of doc.records)
    if (r.kind !== 'goal')
      fields.push(
        [r.title, r.level, r.details].filter((s) => typeof s === 'string' && s.trim()).join(' · '),
      );
  const result = fields.filter((s) => typeof s === 'string' && s.trim()).join('\n');
  if (!result.trim())
    throw Error('This profile has no CV details yet. Add skills or experience in Career Manager.');
  return result;
}
export function goalDraft(job, cv) {
  const { missing } = compare(job, cv);
  const url = safeUrl(job.url);
  return {
    title: (job.title + ' · ' + job.company).slice(0, 150),
    details: [
      'Application stage: ' + job.stage,
      job.next && 'Next step: ' + (job.event || 'Follow up') + ' · ' + job.next,
      missing.length && 'Check CV evidence for: ' + missing.map((q) => q.label).join(', '),
    ]
      .filter(Boolean)
      .join('\n')
      .slice(0, 2400),
    evidenceUrl: url.startsWith('https:') && url.length <= 1024 ? url : '',
  };
}
