import React, { useState, useRef, useEffect } from 'react';
import {
  Download,
  FileUp,
  ShieldCheck,
  ArrowUpRight,
  Copy,
  Trash2,
  Pencil,
  Link2,
  Target,
} from 'lucide-react';
import { Modal, External, Fields, Analysis, Next } from './components.jsx';
import { Logo } from './brand.jsx';
import { careerOrigin, stages, goalDraft, safeUrl } from './core.mjs';
import { connect, permission } from './career.mjs';
import { saveCV, saveJob, workspace, parseBackup } from './storage.mjs';
import { readCV } from './imports.mjs';
import { example } from './demo.mjs';

export function download(name, contents, type) {
  const u = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement('a');
  link.download = name;
  link.href = u;
  link.click();
  setTimeout(() => URL.revokeObjectURL(u), 5000);
}
function FileButton({ label, accept, read, disabled }) {
  const f = useRef();
  return (
    <>
      <input
        type="file"
        hidden
        ref={f}
        accept={accept}
        onChange={(e) => {
          const file = e.target.files[0];
          e.target.value = '';
          if (file) read(file);
        }}
      />
      <button className="secondary" disabled={disabled} onClick={() => f.current.click()}>
        <FileUp size={16} />
        {label}
      </button>
    </>
  );
}
export function CVPanel({ state, finish, close }) {
  const [original] = useState(state.cv);
  const [text, set] = useState(original),
    [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [source, label] = useState('');
  async function run(read, via) {
    if (busy) return;
    wait(true);
    fail('');
    try {
      const data = await read();
      if (via) {
        if (!data.trim() || data.length > 100000)
          throw Error('Use 1 to 100,000 characters for your CV.');
        set(data);
        label(via + ' · Review before saving');
      } else finish(data, text.trim() ? 'CV saved. Matches updated.' : 'CV removed.');
    } catch (e) {
      fail(e.message || 'Unable to read this file. Paste your CV instead.');
    } finally {
      wait(false);
    }
  }
  return (
    <Modal title="My CV" close={close}>
      <div className="pad">
        <h3>Compare your CV with each job</h3>
        <p>
          Paste your CV or choose a file. JobFlow uses the text below to calculate term matches on this
          device.
        </p>
        <div className="inset">
          <div className="row spread">
            <h3>
              <Link2 size={17} /> Career Manager
            </h3>
            <External url={careerOrigin + '/#data'} className="link">
              Open
            </External>
          </div>
          <p>
            {DEMO
              ? 'In Career Manager, choose Data & privacy → Export JSON. Import that file below. Direct import is available in the extension.'
              : 'Import your headline, summary, skills, roles, education, certifications, projects and achievements from this browser. You can also use an exported JSON file.'}
          </p>
          {!DEMO && (
            <button
              className="secondary"
              disabled={busy}
              onClick={() => run(() => connect(), 'Career Manager')}
            >
              <Download size={15} />
              Import from Career Manager
            </button>
          )}
        </div>
        <div className="row wrap">
          <FileButton
            disabled={busy}
            label="Choose file"
            accept=".pdf,.docx,.txt,.md,.json"
            read={(file) => run(() => readCV(file), file.name)}
          />
          <small>PDF, DOCX, TXT, MD or Career Manager JSON · 10 MB</small>
        </div>
        <label>
          CV text
          <textarea
            value={text}
            onChange={(e) => set(e.target.value)}
            maxLength={100000}
            rows="10"
            placeholder="Paste your experience, education, skills and qualifications…"
          />
        </label>
        {source && <small>{source}</small>}
        <small>
          <ShieldCheck size={15} /> Stored in this browser without encryption. Anyone using this profile
          can view the text.
        </small>
      </div>
      <footer>
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        <div className="row spread">
          <button
            className="link danger"
            disabled={!text || busy}
            onClick={() => {
              set('');
              label('');
            }}
          >
            Clear text
          </button>
          <button
            className="primary"
            disabled={busy || (!text.trim() && !state.cv)}
            onClick={() => run(() => saveCV(text, original))}
          >
            {busy ? 'Working…' : text.trim() || !state.cv ? 'Save CV' : 'Remove saved CV'}
          </button>
        </div>
      </footer>
    </Modal>
  );
}
function Goal({ job, cv, back }) {
  const [data, set] = useState(goalDraft(job, cv)),
    [message, say] = useState(''),
    [busy, wait] = useState(false);
  async function send() {
    wait(true);
    say('');
    try {
      await connect(data);
      say('Draft opened in Career Manager. Review and save it there.');
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(Object.values(data).filter(Boolean).join('\n'));
      say('Draft copied. Paste it into a new career goal.');
    } catch {
      say('Select the text in each field to copy it manually.');
    }
  }
  return (
    <div className="pad">
      <h3>Career Manager goal</h3>
      <p>
        Review the fields you want to share. Your CV and private notes stay in JobFlow. Save the goal in
        Career Manager after checking it.
      </p>
      <label>
        Goal title
        <input
          value={data.title}
          maxLength={150}
          onChange={(e) => set({ ...data, title: e.target.value })}
        />
      </label>
      <label>
        Next steps
        <textarea
          rows="6"
          value={data.details}
          maxLength={2400}
          onChange={(e) => set({ ...data, details: e.target.value })}
        />
      </label>
      <label>
        Evidence link
        <input
          value={data.evidenceUrl}
          maxLength={1024}
          onChange={(e) => set({ ...data, evidenceUrl: e.target.value })}
        />
      </label>
      {message && <div className="alert">{message}</div>}
      <div className="row wrap">
        <button className="secondary" onClick={copy}>
          <Copy size={15} />
          Copy draft
        </button>
        {DEMO ? (
          <External url={careerOrigin + '/#goal'}>Open Career Manager</External>
        ) : (
          <button
            className="primary"
            disabled={
              busy ||
              !data.title.trim() ||
              (!!data.evidenceUrl &&
                (!safeUrl(data.evidenceUrl) || !data.evidenceUrl.startsWith('https://')))
            }
            onClick={send}
          >
            Open draft in Career Manager
            <ArrowUpRight size={15} />
          </button>
        )}
      </div>
      <p>
        {DEMO
          ? 'For this demo, copy the draft and choose Add goal in Career Manager. The extension can fill the form directly.'
          : 'This opens career.lknzmzd.com in a new tab and fills an unsaved goal. Use an HTTPS link or leave it blank.'}
      </p>
      <button className="link" onClick={back}>
        Back to job
      </button>
    </div>
  );
}
export function JobPanel({ job: initial, edit, state, finish, close, openCV }) {
  const [mode, show] = useState(edit ? 'edit' : 'view'),
    [job, set] = useState(initial),
    [error, fail] = useState(''),
    [busy, wait] = useState(false);
  const title = {
    edit: job.id ? 'Edit job' : 'Add job',
    goal: 'Create goal',
    view: 'Job details',
    delete: 'Delete job?',
  }[mode];
  async function save(draft, remove = false) {
    if (busy) return;
    wait(true);
    fail('');
    try {
      finish(
        await saveJob(draft, remove),
        remove
          ? 'Job deleted.'
          : !job.id
            ? 'Job saved.'
            : draft.stage === initial.stage
              ? 'Changes saved.'
              : 'Moved to ' + draft.stage + '.',
      );
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  const go = (m) => {
    fail('');
    show(m);
  };
  return (
    <Modal title={title} close={close} wide={mode === 'edit'}>
      {mode === 'edit' ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(job);
          }}
        >
          <div className="pad editor">
            <Fields job={job} set={set} />
            <Analysis job={job} cv={state.cv} />
          </div>
          <footer>
            {error && (
              <div className="error" role="alert">
                {error}
              </div>
            )}
            <div className="row right">
              <button type="button" className="secondary" onClick={close}>
                Cancel
              </button>
              <button className="primary" disabled={busy}>
                {job.id ? 'Save changes' : 'Save job'}
              </button>
            </div>
          </footer>
        </form>
      ) : mode === 'goal' ? (
        <Goal job={job} cv={state.cv} back={() => go('view')} />
      ) : mode === 'delete' ? (
        <div className="pad">
          <p>
            Permanently delete {job.title} at {job.company}, including its notes and history?
          </p>
          <div className="row right">
            <button className="secondary" onClick={() => go('view')}>
              Cancel
            </button>
            <button className="destructive" onClick={() => save(job, true)}>
              Delete job
            </button>
          </div>
          {error && <div className="error">{error}</div>}
        </div>
      ) : (
        <>
          <div className="pad">
            <div className="row detailTitle">
              <Logo name={job.company} />
              <div>
                <h2>{job.title}</h2>
                <p>{[job.company, job.location, job.mode].filter(Boolean).join(' · ')}</p>
              </div>
            </div>
            {job.salary && <p>{job.salary}</p>}
            <div className="row wrap actions">
              <button className="secondary" onClick={() => go('edit')}>
                <Pencil size={15} />
                Edit job
              </button>
              {job.url && <External url={safeUrl(job.url)}>Posting</External>}
              <button className="secondary" onClick={() => go('goal')}>
                <Target size={16} />
                Career Manager goal
              </button>
            </div>
            <Next job={job} />
            {!job.next && job.event && <p>Next step · {job.event}</p>}
            {job.notes && (
              <section>
                <h3>Notes</h3>
                <p className="prose">{job.notes}</p>
              </section>
            )}
            <Analysis job={job} cv={state.cv} openCV={openCV} />
            <details open={!!job.description}>
              <summary>Job description</summary>
              <p className="prose">{job.description || 'Edit this job to add the posting.'}</p>
            </details>
            <details>
              <summary>Stage history</summary>
              {[...job.history].reverse().map((h, i) => (
                <p className="row spread" key={i}>
                  {h.stage}
                  <span>
                    {new Date(h.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                  </span>
                </p>
              ))}
            </details>
          </div>
          <footer>
            {error && <div className="error">{error}</div>}
            <div className="row spread">
              <button
                className="icon danger"
                aria-label="Delete job"
                title="Delete job"
                onClick={() => go('delete')}
              >
                <Trash2 size={17} />
              </button>
              <div className="row">
                <select
                  value={job.stage}
                  aria-label="Application stage"
                  onChange={(e) => set({ ...job, stage: e.target.value })}
                >
                  {stages.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => (initial.stage === job.stage ? close() : save(job))}
                >
                  {initial.stage === job.stage ? 'Done' : 'Save stage'}
                </button>
              </div>
            </div>
          </footer>
        </>
      )}
    </Modal>
  );
}
export function Settings({ state, close, finish }) {
  const [pending, set] = useState(null),
    [error, fail] = useState(''),
    [connected, flag] = useState(false);
  useEffect(() => {
    if (!DEMO) chrome.permissions.contains(permission).then(flag);
  }, []);
  async function read(file) {
    try {
      fail('');
      if (file.size > 50000000) throw Error('Choose a backup up to 50 MB.');
      set(parseBackup(JSON.parse(await file.text())));
    } catch (e) {
      fail(e.message);
    }
  }
  async function replace(data) {
    try {
      finish(
        await workspace((s) => {
          if (s.rev !== state.rev)
            throw Error('The workspace changed. Close this panel, then try again.');
          Object.assign(s, data);
        }),
        'Workspace updated.',
      );
    } catch (e) {
      fail(e.message);
    }
  }
  return (
    <Modal title="Settings & data" close={close}>
      <div className="pad">
        <h3>Local workspace</h3>
        <p>
          JobFlow stores saved jobs and CV text in this browser profile. Removing the extension or
          clearing demo data can erase records. Backups contain unencrypted personal information.
        </p>
        <div className="row wrap">
          <button
            className="secondary"
            onClick={() =>
              download(
                'JobFlow-backup.json',
                JSON.stringify({ format: 'jobflow-1', jobs: state.jobs, cv: state.cv }, null, 2),
                'application/json',
              )
            }
          >
            <Download size={16} />
            Save backup
          </button>
          <FileButton label="Restore backup" accept=".json" read={read} />
        </div>
        <h3>Career Manager</h3>
        <p>
          Use My CV to import career records. Open a job to prepare a goal with the stage and terms to
          check. Changes in each app are independent.
        </p>
        {connected && (
          <button
            className="secondary"
            onClick={async () => {
              if (await chrome.permissions.remove(permission)) flag(false);
            }}
          >
            Revoke site permission
          </button>
        )}
        <h3>{DEMO ? 'Interactive demo' : 'Saving from a job site'}</h3>
        <p>
          {DEMO
            ? 'The starter jobs and CV are fictional. Demo edits are separate from the Chrome extension.'
            : 'Open one job, expand the description and click the JobFlow toolbar icon. Select text first to capture only that passage. Check all fields before you save.'}
        </p>
        <div className="row wrap">
          {DEMO && (
            <button className="secondary" onClick={() => set(example())}>
              Reset examples
            </button>
          )}
          <button className="secondary danger" onClick={() => set({ jobs: [], cv: '' })}>
            Clear workspace
          </button>
        </div>
        {pending && (
          <div className="alert">
            <p>
              Replace your current workspace with {pending.jobs.length} jobs and{' '}
              {pending.cv ? 'one CV' : 'no CV'}? This cannot be undone.
            </p>
            <div className="row wrap">
              <button className="secondary" onClick={() => set(null)}>
                Cancel
              </button>
              <button className="destructive" onClick={() => replace(pending)}>
                Replace workspace
              </button>
            </div>
          </div>
        )}
        {error && <p className="error">{error}</p>}
        <small>LKNZMZD JobFlow · v{JOBFLOW_VERSION}</small>
      </div>
    </Modal>
  );
}
