import { unzipSync, strFromU8 } from 'fflate';
import { careerText } from './core.mjs';
async function pdfText(file) {
  let pdf;
  if (DEMO && WEB_DEMO && location.protocol === 'chrome-extension:') {
    pdf = await import(chrome.runtime.getURL('pdf/pdf.min.mjs'));
    pdf.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('pdf/pdf.worker.min.mjs');
  } else if (DEMO && WEB_DEMO) {
    pdf = await import(new URL('../pdf/pdf.min.mjs', location.href).href);
    pdf.GlobalWorkerOptions.workerSrc = new URL('../pdf/pdf.worker.min.mjs', location.href).href;
  } else if (DEMO) {
    const src = document.getElementById('pdfjs').textContent;
    const u = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    try {
      pdf = await import(u);
    } finally {
      URL.revokeObjectURL(u);
    }
    pdf.GlobalWorkerOptions.workerSrc = URL.createObjectURL(
      new Blob([document.getElementById('pdfworker').textContent], { type: 'text/javascript' }),
    );
  } else {
    pdf = await import(chrome.runtime.getURL('pdf/pdf.min.mjs'));
    pdf.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('pdf/pdf.worker.min.mjs');
  }
  const task = pdf.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    isEvalSupported: false,
    useWasm: false,
    isOffscreenCanvasSupported: false,
  });
  try {
    const doc = await task.promise;
    if (doc.numPages > 40) throw Error('Use a PDF of 40 pages or fewer.');
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      pages.push(
        (await page.getTextContent()).items
          .map((x) => x.str + (x.hasEOL ? '\n' : ' '))
          .join('')
          .trim(),
      );
    }
    return pages.join('\n');
  } finally {
    await task.destroy();
    if (DEMO && !WEB_DEMO) URL.revokeObjectURL(pdf.GlobalWorkerOptions.workerSrc);
  }
}
export async function readCV(file) {
  if (file.size > 10000000) throw Error('Choose a file up to 10 MB.');
  let text = '';
  if (/\.pdf$/i.test(file.name)) text = await pdfText(file);
  else if (/\.docx$/i.test(file.name)) {
    const doc = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: (e) => e.name === 'word/document.xml' && e.originalSize < 6000000,
    })['word/document.xml'];
    if (!doc) throw Error('Cannot read that document. Paste its text instead.');
    const xml = new DOMParser().parseFromString(strFromU8(doc), 'application/xml');
    text = Array.from(xml.getElementsByTagNameNS('*', 'p'), (p) => p.textContent).join('\n');
  } else if (/\.json$/i.test(file.name)) text = careerText(JSON.parse(await file.text()));
  else if (/\.(txt|md)$/i.test(file.name)) text = await file.text();
  else throw Error('Use PDF, DOCX, TXT, Markdown or a Career Manager JSON export.');
  if (!text.trim()) throw Error('No readable text. For a scan, paste the CV text instead.');
  if (text.length > 100000) throw Error('Use a shorter CV (100,000 characters maximum).');
  return text.trim();
}
