import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  ArrowUpRight,
  CalendarDays,
  Check,
  Minus,
  FileUser,
  Info,
  Bookmark,
  Send,
  MessagesSquare,
  Trophy,
  Archive,
} from 'lucide-react';
import { stages, workModes, compare } from './core.mjs';
import { dateKey } from './demo.mjs';
export const stageIcons = [Bookmark, Send, MessagesSquare, Trophy, Archive];
export const when = (d) =>
  new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
export function relative(d) {
  const n = Math.round((Date.parse(dateKey(new Date())) - Date.parse(dateKey(new Date(d)))) / 86400000);
  return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : n < 30 ? n + 'd ago' : when(d);
}
export function Next({ job }) {
  if (!job.next) return null;
  const today = dateKey(new Date()),
    d = new Date();
  d.setDate(d.getDate() + 1);
  const day = job.next === today ? 'Today' : job.next === dateKey(d) ? 'Tomorrow' : when(job.next);
  return (
    <div className={'next ' + (job.next < today ? 'late' : '')}>
      <CalendarDays size={15} />
      <span>{job.event || 'Follow up'}</span>
      <b>{day}</b>
    </div>
  );
}
export function Match({ analysis }) {
  const { score } = analysis;
  if (score == null)
    return (
      <span className="match na">
        <Minus size={13} /> No match data
      </span>
    );
  return (
    <span
      className={'match ' + (score >= 80 ? 'strong' : score >= 60 ? 'middle' : 'light')}
      title={analysis.hits.length + ' of ' + analysis.criteria.length + ' terms found in the CV'}
    >
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
        <circle cx="10" cy="10" r="8" opacity=".18" />
        <circle
          cx="10"
          cy="10"
          r="8"
          strokeLinecap="round"
          transform="rotate(-90 10 10)"
          pathLength="100"
          strokeDasharray={score + ' 100'}
        />
      </svg>
      {score}% match
    </span>
  );
}
export function External({ url, children, className = 'btn secondary' }) {
  return (
    <a className={className} href={url} target="_blank" rel="noopener noreferrer">
      {children}
      <ArrowUpRight size={16} />
    </a>
  );
}
export function Modal({ title, children, close, wide = false }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      aria-label={title}
    >
      <header className="modalhead">
        <h2>{title}</h2>
        <button className="icon" aria-label="Close" onClick={close}>
          <X size={20} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
export function Fields({ job, set, popup = false }) {
  const bind = (name) => ({
    name,
    value: job[name],
    onChange: (e) => set({ ...job, [name]: e.target.value }),
  });
  return (
    <div className="fields">
      <div className={popup ? '' : 'two'}>
        <label>
          Job title
          <input {...bind('title')} required maxLength={180} placeholder="e.g. Product Designer" />
        </label>
        <label>
          Company
          <input {...bind('company')} required maxLength={160} placeholder="Company name" />
        </label>
      </div>
      <div className="two">
        <label>
          Location
          <input {...bind('location')} maxLength={180} placeholder="City or region" />
        </label>
        <label>
          Work mode
          <select {...bind('mode')}>
            {workModes.map((m) => (
              <option key={m} value={m}>
                {m || 'Unspecified'}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Job description
        <textarea
          {...bind('description')}
          maxLength={60000}
          rows={popup ? 4 : 6}
          placeholder="Paste the posting, including skills and qualifications…"
        />
      </label>
      <details open={!popup}>
        <summary>{popup ? 'Link, pay & extra requirements' : 'Additional details'}</summary>
        <label>
          Job link
          <input {...bind('url')} type="url" maxLength={4096} placeholder="https://…" />
        </label>
        <label>
          Salary
          <input {...bind('salary')} maxLength={140} placeholder="Salary range, currency and period" />
        </label>
        <label>
          Extra requirements
          <input
            {...bind('extra')}
            maxLength={1200}
            placeholder="Comma-separated, e.g. AutoStore, OSHA 30"
          />
        </label>
        <small>Include up to 40 exact terms the automatic scan missed.</small>
      </details>
      {!popup && (
        <>
          <div className="two">
            <label>
              Stage
              <select {...bind('stage')}>
                {stages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Next date
              <input type="date" {...bind('next')} />
            </label>
          </div>
          <label>
            Next step
            <input
              {...bind('event')}
              maxLength={100}
              placeholder="Portfolio review, follow-up, or deadline"
            />
          </label>
          <label>
            Private notes
            <textarea
              {...bind('notes')}
              maxLength={12000}
              rows="3"
              placeholder="Contacts, meeting times and questions to ask…"
            />
          </label>
        </>
      )}
    </div>
  );
}
export function Analysis({ job, cv, openCV, compact = false }) {
  const a = compare(job, cv);
  const [detail, choose] = useState('');
  const focus = a.criteria.find((q) => q.label === detail);
  function group(title, data, kind) {
    if (!data.length) return null;
    return (
      <div className={'terms ' + kind}>
        <h4>
          {title} · {data.length}
        </h4>
        <div>
          {data.map((q) => (
            <button
              type="button"
              className={'tag ' + (q === focus ? 'chosen' : '')}
              key={q.label}
              onClick={() => choose(q === focus ? '' : q.label)}
            >
              {q.found && <Check size={13} />}
              {q.label}
              {q.nice ? ' · preferred' : ''}
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <section className={'analysis ' + (compact ? 'compact' : '')}>
      <div className="row spread">
        <h3>
          <FileUser size={17} /> CV comparison
        </h3>
        {a.score != null && <Match analysis={a} />}
      </div>
      {!cv ? (
        <p>
          Add your CV to check this role.{' '}
          {openCV && (
            <button type="button" className="link" onClick={openCV}>
              Open My CV
            </button>
          )}
        </p>
      ) : !a.criteria.length ? (
        <p>Add a job description or extra requirements to compare terms.</p>
      ) : (
        <p>
          {a.hits.length} of {a.criteria.length} terms found. Select a term to review the wording.
        </p>
      )}
      {cv ? group('Not found in CV', a.missing, 'gap') : group('Detected terms', a.criteria, 'neutral')}
      {cv && group('Found in CV', a.hits, 'hit')}
      {focus && (
        <div className="evidence">
          <b>Job · {focus.label}</b>
          <p>{focus.source}</p>
          {focus.evidence && (
            <>
              <b>CV excerpt</b>
              <p>{focus.evidence}</p>
            </>
          )}
        </div>
      )}
      {!compact && (
        <small>
          <Info size={14} /> Term coverage only. Review context, experience, proficiency and optional
          skills yourself. A missing term may reflect different wording.
        </small>
      )}
    </section>
  );
}
