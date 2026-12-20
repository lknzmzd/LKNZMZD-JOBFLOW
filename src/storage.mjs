import { prepare, duplicate, blank } from './core.mjs';
let opened;
function open() {
  if (!opened)
    opened = new Promise((resolve, reject) => {
      const req = indexedDB.open(
        typeof DEMO !== 'undefined' && DEMO ? 'lknzmzd-jobflow-demo-v1' : 'lknzmzd-jobflow-v1',
        1,
      );
      req.onupgradeneeded = () => req.result.createObjectStore('local');
      req.onerror = () => reject(Error('Allow browser storage and reload JobFlow.'));
      req.onsuccess = () => resolve(req.result);
    });
  return opened;
}
export async function workspace(edit, seed) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('local', edit || seed ? 'readwrite' : 'readonly');
    const store = tx.objectStore('local'),
      req = store.get('workspace');
    let value, error;
    req.onsuccess = () => {
      try {
        value = req.result || seed?.() || { jobs: [], cv: '', rev: 0 };
        if (edit) edit(value);
        if (edit || (!req.result && seed)) {
          value.rev++;
          store.put(value, 'workspace');
        }
      } catch (e) {
        error = e;
        tx.abort();
      }
    };
    tx.oncomplete = () => resolve(value);
    tx.onabort = () =>
      reject(error || Error('Unable to save. Check free space and site storage settings.'));
  });
}
export function saveJob(draft, remove = false) {
  return workspace((state) => {
    const old = state.jobs.find((j) => j.id === draft.id);
    if (draft.id && (!old || old.updated !== draft.updated))
      throw Error('This job changed in another window. Close the editor and reopen it.');
    if (remove) {
      state.jobs = state.jobs.filter((j) => j.id !== old.id);
      return;
    }
    const job = prepare(draft, old);
    const copy = duplicate(state.jobs, job);
    if (copy) throw Error('Already saved in ' + copy.stage + ' as ' + copy.title + '.');
    state.jobs = [job, ...state.jobs.filter((j) => j.id !== job.id)];
  });
}
export function saveCV(text, old) {
  return workspace((s) => {
    if (s.cv !== old) throw Error('The saved CV changed. Close this panel and reopen it.');
    s.cv = text.trim();
  });
}
export function parseBackup(data) {
  if (
    data?.format !== 'jobflow-1' ||
    typeof data.cv !== 'string' ||
    data.cv.length > 100000 ||
    !Array.isArray(data.jobs) ||
    data.jobs.length > 2000
  )
    throw Error('Choose a JobFlow v1 backup with up to 2,000 jobs.');
  const jobs = data.jobs.map((x) => {
    const clean = blank();
    for (const k of Object.keys(clean))
      if (k !== 'history') {
        if (typeof x[k] !== 'string') throw Error('Invalid job field in backup.');
        clean[k] = x[k];
      }
    const job = prepare(clean);
    const date = (d) => new Date(d).toISOString();
    if (clean.next && !/^\d{4}-\d\d-\d\d$/.test(clean.next)) throw Error('Invalid next date.');
    job.created = date(x.created);
    job.updated = date(x.updated);
    job.history = x.history.map((h) => {
      if (!['Saved', 'Applied', 'Interview', 'Offer', 'Archived'].includes(h.stage))
        throw Error('Invalid stage history.');
      return { at: date(h.at), stage: h.stage };
    });
    return job;
  });
  return { jobs, cv: data.cv };
}
