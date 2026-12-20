import { careerOrigin, careerText } from './core.mjs';
export const permission = { origins: [careerOrigin + '/*'] };
export async function readProfile() {
  if (location.origin !== 'https://career.lknzmzd.com') return null;
  const list = await indexedDB.databases();
  if (!list.some((info) => info.name === 'career-manager' && info.version === 1)) return null;
  return new Promise((resolve) => {
    const req = indexedDB.open('career-manager', 1);
    req.onupgradeneeded = () => req.transaction.abort();
    req.onerror = req.onblocked = () => resolve(null);
    req.onsuccess = () => {
      const db = req.result;
      try {
        const read = db.transaction('workspaces', 'readonly').objectStore('workspaces').get('personal');
        read.onerror = () => resolve(null);
        read.onsuccess = () => {
          const d = read.result?.document;
          if (d?.schemaVersion !== 1 || !Array.isArray(d.records)) return resolve(null);
          resolve({
            schemaVersion: 1,
            profile: { headline: d.profile?.headline, summary: d.profile?.summary },
            records: d.records
              .filter((r) => r.kind !== 'goal')
              .map(({ kind, title, level, details }) => ({ kind, title, level, details })),
          });
        };
      } finally {
        db.close();
      }
    };
  });
}
// Fill a fresh, unsaved goal in Career Manager. The user must press Save there.
export async function fillGoal(data) {
  if (location.origin !== 'https://career.lknzmzd.com' || location.hash !== '#goal') return false;
  async function until(fn) {
    for (let i = 0; i < 60; i++) {
      const v = fn();
      if (v) return v;
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  const add = await until(() =>
    [...document.querySelectorAll('main button')].find((el) => el.textContent.trim() === 'Add goal'),
  );
  if (!add || document.querySelector('dialog[open]')) return false;
  add.click();
  const form = await until(() => document.querySelector('dialog[open] form'));
  if (!form || !form.elements.status || form.elements.title?.value || form.elements.details?.value)
    return false;
  for (const key of ['title', 'details', 'evidenceUrl']) {
    const el = form.elements.namedItem(key);
    if (!el) return false;
    el.value = data[key];
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  return true;
}
export async function connect(data) {
  if (!(await chrome.permissions.request(permission)))
    throw Error('Access declined. Use a JSON export or copy the goal details instead.');
  const url = careerOrigin + (data ? '/#goal' : '/#overview');
  const tab = await chrome.tabs.create({ url, active: !!data });
  try {
    for (let i = 0; i < 90; i++) {
      await new Promise((r) => setTimeout(r, 120));
      const info = await chrome.tabs.get(tab.id);
      if (info.status !== 'complete' || !info.url?.startsWith(careerOrigin + '/')) continue;
      const [injection] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: data ? fillGoal : readProfile,
        args: data ? [data] : [],
      });
      if (!injection?.result) throw Error('No matching workspace');
      return data ? true : careerText(injection.result);
    }
    throw Error('Timed out');
  } catch {
    throw Error(
      data
        ? 'Could not fill the form. Copy your draft and use Add goal in Career Manager.'
        : 'No readable profile at career.lknzmzd.com. Check this browser’s profile or import a Career Manager JSON export.',
    );
  } finally {
    if (!data) {
      try {
        const open = await chrome.tabs.get(tab.id);
        if (!open.active && open.url === url) await chrome.tabs.remove(tab.id);
      } catch {}
    }
  }
}
