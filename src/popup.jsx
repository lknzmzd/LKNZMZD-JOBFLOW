import { openWebsite } from './website.mjs';
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowUpRight, Bookmark, CheckCircle2, Globe, ShieldCheck } from 'lucide-react';
import { Brand } from './brand.jsx';
import { Analysis, Fields, Match } from './components.jsx';
import { activePosting } from './capture.mjs';
import { workspace, saveJob } from './storage.mjs';
import { blank, safeUrl, duplicate, compare } from './core.mjs';
function Popup() {
  const [state, load] = useState(),
    [job, set] = useState(blank()),
    [status, say] = useState(''),
    [error, fail] = useState(''),
    [busy, wait] = useState(false),
    [saved, done] = useState(false);
  useEffect(() => {
    (async () => {
      let ad = {};
      try {
        ad = await activePosting();
        say(
          (ad.origin || 'Page') +
            ' · ' +
            new URL(ad.url).hostname.replace(/^www\./, '') +
            (ad.truncated ? ' · First 60,000 characters' : ''),
        );
      } catch {
        say('Page unavailable · Enter the job manually');
      }
      const { origin, truncated, ...input } = ad;
      set({ ...blank(), ...input, url: safeUrl(ad.url) });
      load(await workspace());
    })().catch((e) => fail(e.message));
  }, []);
  const open = (dest = '') => {
    chrome.tabs.create({ url: chrome.runtime.getURL('index.html') + '#' + dest });
    window.close();
  };
  const existing = state && duplicate(state.jobs, job);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    try {
      wait(true);
      fail('');
      load(await saveJob(job));
      done(true);
      window.scrollTo(0, 0);
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="popup">
      <header className="row spread">
        <Brand />
        <div className="row">
          <button className="link" onClick={() => openWebsite()}>
            <Globe size={15} /> Website
          </button>
          <button className="link" onClick={() => open()}>
            Job tracker <ArrowUpRight size={15} />
          </button>
        </div>
      </header>
      {!state ? (
        <p className="pad">{error || 'Reading this tab…'}</p>
      ) : saved ? (
        <div className="success">
          <CheckCircle2 size={40} />
          <h2>Job saved</h2>
          <p>
            {job.title} · {job.company}
          </p>
          <button className="primary" onClick={() => open(existing.id)}>
            View job <ArrowUpRight size={16} />
          </button>
        </div>
      ) : (
        <form onSubmit={submit}>
          <div className="pad">
            <div className="intro">
              <div className="row spread">
                <h2>Save a job</h2>
                <button
                  className="link"
                  type="button"
                  onClick={() => document.querySelector('.analysis').scrollIntoView({ block: 'center' })}
                >
                  {state.cv && compare(job, state.cv).score != null ? (
                    <Match analysis={compare(job, state.cv)} />
                  ) : (
                    'CV comparison ↓'
                  )}
                </button>
              </div>
              <small>
                <Globe size={14} />
                {status}
              </small>
            </div>
            {existing && (
              <div className="alert">
                Already in {existing.stage}.{' '}
                <button type="button" className="link" onClick={() => open(existing.id)}>
                  View job
                </button>
              </div>
            )}
            <Fields job={job} set={set} popup />
            <Analysis compact job={job} cv={state.cv} openCV={() => open('cv')} />
          </div>
          <footer>
            {error && <div className="error">{error}</div>}
            <button disabled={busy || !!existing} className="primary">
              <Bookmark size={16} />
              {busy ? 'Saving…' : 'Save job'}
            </button>
            <small>
              <ShieldCheck size={14} /> Saved in this browser
            </small>
          </footer>
        </form>
      )}
    </div>
  );
}
createRoot(document.getElementById('root')).render(<Popup />);
