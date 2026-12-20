import { openWebsite } from './website.mjs';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Columns3,
  Globe,
  List,
  LayoutDashboard,
  FileUser,
  Archive,
  Settings as Gear,
  Search,
  SlidersHorizontal,
  ChevronDown,
  ArrowDownWideNarrow,
  Plus,
  Download,
  Ellipsis,
  Clock3,
  MapPin,
  BriefcaseBusiness,
  ArrowRight,
  Pencil,
  Check,
  Inbox,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Brand, Logo, Flight } from './brand.jsx';
import { Match, Next, External, relative, stageIcons } from './components.jsx';
import { JobPanel, CVPanel, Settings, download } from './panels.jsx';
import { stages, workModes, careerOrigin, compare, blank, csv } from './core.mjs';
import { workspace, saveJob } from './storage.mjs';
import { example, dateKey } from './demo.mjs';

function Menu({ trigger, label, children, className = '', side = 'right', active = false }) {
  const [open, toggle] = useState(false),
    [above, flip] = useState(false);
  const el = useRef();
  useEffect(() => {
    if (!open) return;
    const out = (e) => {
      if (!el.current?.contains(e.target) || e.key === 'Escape') toggle(false);
    };
    document.addEventListener('pointerdown', out);
    document.addEventListener('keydown', out);
    return () => {
      document.removeEventListener('pointerdown', out);
      document.removeEventListener('keydown', out);
    };
  }, [open]);
  function click() {
    const rect = el.current.getBoundingClientRect();
    flip(rect.top > 315 && innerHeight - rect.bottom < 300);
    toggle(!open);
  }
  return (
    <div ref={el} className="menuWrap">
      <button
        aria-label={label}
        aria-expanded={open}
        className={className + (active ? ' selected' : '')}
        onClick={click}
      >
        {trigger}
      </button>
      {open && (
        <div
          className={'menu ' + side + (above ? ' above' : '')}
          onClick={(e) => {
            if (e.target.closest('button:not(.stay)')) toggle(false);
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
function Card({ job: j, a, compact, show, move, drag, dragging }) {
  const index = stages.indexOf(j.stage),
    Icon = stageIcons[index];
  return (
    <article
      className={'card st' + index + (compact ? ' listitem' : '') + (dragging ? ' dragging' : '')}
      draggable={!compact}
      onDragStart={(e) => {
        if (e.target.closest?.('.menuWrap')) {
          e.preventDefault();
          return;
        }
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', j.id);
        drag(j);
      }}
      onDragEnd={() => drag(null)}
      onClick={(e) => {
        if (!e.target.closest('.menuWrap,button')) show(j);
      }}
    >
      <div className="company">
        <Logo name={j.company} />
        <span>{j.company}</span>
      </div>
      <div className="jobInfo">
        <button className="cardTitle" onClick={() => show(j)}>
          {j.title}
        </button>
        <div className="meta">
          <MapPin size={14} />
          <span>{j.location || 'Location open'}</span>
          {j.mode && (
            <>
              <i />
              {j.mode}
            </>
          )}
        </div>
      </div>
      {compact && (
        <span className="stageLabel">
          <Icon size={15} />
          {j.stage}
        </span>
      )}
      {compact ? (
        <div className="nextSlot">
          <Next job={j} />
        </div>
      ) : (
        <Next job={j} />
      )}
      <div className="cardFoot">
        <Match analysis={a} />
        <span className="age" title={'Last updated ' + new Date(j.updated).toLocaleString()}>
          <Clock3 size={13} />
          {relative(j.updated)}
        </span>
      </div>
      <div className="options">
        <Menu
          trigger={<Ellipsis size={19} />}
          label={'Options for ' + j.company + ' ' + j.title}
          className="icon"
        >
          <button onClick={() => show(j, true)}>
            <Pencil size={15} />
            Edit job
          </button>
          <small>Move to</small>
          {stages.map((s, i) => {
            const I = stageIcons[i];
            return (
              s !== j.stage && (
                <button key={s} onClick={() => move(j, s)}>
                  <I size={15} />
                  {s}
                </button>
              )
            );
          })}
        </Menu>
      </div>
    </article>
  );
}
const defaults = { mode: '', score: '', date: '' };
function App() {
  const [state, load] = useState(null),
    [panel, set] = useState(null),
    [archived, archive] = useState(false),
    [search, query] = useState(''),
    [sort, order] = useState('Recently updated'),
    [filters, filter] = useState(defaults),
    [list, view] = useState(false),
    [notice, say] = useState(''),
    [loadingError, fail] = useState(''),
    [moving, drag] = useState(null),
    [over, target] = useState('');
  const input = useRef();
  const close = () => set(null),
    show = (j, edit = false) => set({ kind: 'job', job: j, edit }),
    add = (stage = 'Saved') => show({ ...blank(), stage }, true),
    cv = () => set({ kind: 'cv' });
  function finish(data, message) {
    load(data);
    close();
    say(message);
  }
  function reset() {
    filter(defaults);
    query('');
  }
  useEffect(() => {
    const refresh = async () => {
      try {
        const data = await workspace(undefined, DEMO ? example : null);
        load((prev) => (prev?.rev === data.rev ? prev : data));
      } catch {
        fail('JobFlow could not open browser storage. Allow local storage, then reload.');
      }
    };
    refresh();
    const jump = (e) => {
      if (
        e.key === '/' &&
        !document.querySelector('dialog[open]') &&
        !['INPUT', 'TEXTAREA'].includes(e.target.tagName)
      ) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('focus', refresh);
    window.addEventListener('keydown', jump);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('keydown', jump);
    };
  }, []);
  const initial = useRef(false);
  useEffect(() => {
    if (!state || initial.current) return;
    initial.current = true;
    const hash = location.hash.slice(1);
    if (hash === 'cv') cv();
    if (hash === 'archive') archive(true);
    if (hash === 'new') add();
    if (hash === 'settings') set({ kind: 'settings' });
    const selected = state.jobs.find((j) => j.id === hash);
    if (selected) {
      archive(selected.stage === 'Archived');
      show(selected);
    }
    if (hash) history.replaceState(null, '', location.pathname);
  }, [state]);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => say(''), 3400);
    return () => clearTimeout(id);
  }, [notice]);
  const analyses = useMemo(() => new Map(state?.jobs.map((j) => [j.id, compare(j, state.cv)])), [state]);
  if (!state) return <div className="loading">{loadingError || 'Opening JobFlow…'}</div>;
  const all = state.jobs.filter((j) => archived === (j.stage === 'Archived'));
  const today = dateKey(new Date());
  const due = all.filter((j) => j.stage === 'Interview' && j.next >= today).length;
  const results = all
    .filter(
      (j) =>
        [j.title, j.company, j.location, j.notes, j.description, j.stage, j.mode, j.event]
          .join(' ')
          .toLowerCase()
          .includes(search.toLowerCase().trim()) &&
        (!filters.mode || j.mode === filters.mode) &&
        (!filters.score || (analyses.get(j.id).score ?? -1) >= Number(filters.score)) &&
        (!filters.date ||
          (j.next &&
            (filters.date === 'Any date' ||
              (filters.date === 'Upcoming' ? j.next >= today : j.next < today)))),
    )
    .sort((a, b) =>
      sort === 'Best CV match'
        ? (analyses.get(b.id).score ?? -1) - (analyses.get(a.id).score ?? -1)
        : sort === 'Company A–Z'
          ? a.company.localeCompare(b.company)
          : sort === 'Next date'
            ? (a.next || 'z').localeCompare(b.next || 'z')
            : sort === 'Date added'
              ? b.created.localeCompare(a.created)
              : b.updated.localeCompare(a.updated),
    );
  const n = Object.values(filters).filter(Boolean).length;
  const empty = !results.length;
  async function move(j, stage) {
    drag(null);
    target('');
    if (!j || j.stage === stage) return;
    try {
      finish(await saveJob({ ...j, stage }), 'Moved to ' + stage + '.');
    } catch (e) {
      say(e.message);
    }
  }
  const card = (j, compact = false) => (
    <Card
      key={j.id}
      job={j}
      compact={compact}
      a={analyses.get(j.id)}
      show={show}
      move={move}
      drag={(v) => {
        drag(v);
        if (!v) target('');
      }}
      dragging={moving?.id === j.id}
    />
  );
  return (
    <>
      <header className="sitebar">
        <div className="shell barinner">
          <div className="wordmark">
            <Brand />
            <span>LKNZMZD</span>
          </div>
          <nav>
            <button
              className={!archived ? 'current' : ''}
              onClick={() => {
                archive(false);
                reset();
              }}
            >
              <LayoutDashboard />
              Tracker
            </button>
            <button onClick={cv}>
              <FileUser />
              My CV
            </button>
            <button
              className={archived ? 'current' : ''}
              onClick={() => {
                archive(true);
                reset();
              }}
            >
              <Archive />
              Archive
            </button>
          </nav>
          <div className="tools">
            {!DEMO && (
              <button className="websiteLink" aria-label="Website" title="Website" onClick={openWebsite}>
                <Globe size={17} /> <span>Website</span>
              </button>
            )}
            {DEMO && WEB_DEMO && (
              <a className="websiteLink" aria-label="Website" title="Website" href="../index.html">
                <Globe size={17} /> <span>Website</span>
              </a>
            )}
            <External url={careerOrigin + '/#overview'} className="career">
              <BriefcaseBusiness size={17} />
              Career Manager
            </External>
            <button
              className="icon"
              aria-label="Settings and data"
              title="Settings and data"
              onClick={() => set({ kind: 'settings' })}
            >
              <Gear size={20} />
            </button>
          </div>
        </div>
      </header>
      <main className="shell main">
        <div className="heading">
          <div>
            <div className="row">
              <h1>{archived ? 'Archive' : 'Job tracker'}</h1>
              {DEMO && <span className="demo">Demo</span>}
            </div>
            <div className="summary">
              {archived ? (
                all.length + ' archived jobs'
              ) : all.length ? (
                <>
                  {all.length} active {all.length === 1 ? 'job' : 'jobs'}
                  <i />
                  {due} upcoming {due === 1 ? 'interview' : 'interviews'}
                </>
              ) : (
                'Save your first job or add your CV to get started.'
              )}
            </div>
          </div>
          {!archived && <Flight />}
          <div className="row mainActions">
            <button
              className="secondary"
              disabled={empty}
              title="Export visible jobs to CSV"
              onClick={() =>
                download('JobFlow-' + today + '.csv', csv(results, state.cv), 'text/csv;charset=utf-8')
              }
            >
              <Download size={17} />
              Export
            </button>
            {!archived && (
              <button className="primary" onClick={() => add()}>
                <Plus size={19} />
                Add job
              </button>
            )}
          </div>
        </div>
        {!DEMO && !state.cv && !archived && (
          <div className="cvHint">
            <FileUser />
            <span>Add your CV or import your Career Manager profile to see matches.</span>
            <button className="link" onClick={cv}>
              Set up CV
              <ArrowRight size={16} />
            </button>
          </div>
        )}
        <div className="toolbar">
          <div className="search">
            <Search size={18} />
            <input
              ref={input}
              placeholder="Search jobs or companies…"
              aria-label="Search jobs or companies"
              value={search}
              onChange={(e) => query(e.target.value)}
            />
            {search ? (
              <button aria-label="Clear search" className="icon" onClick={() => query('')}>
                <X size={15} />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </div>
          <Menu
            label="Filters"
            side="left"
            className="secondary"
            active={n > 0}
            trigger={
              <>
                <SlidersHorizontal size={16} />
                Filters{n ? ' · ' + n : ''}
              </>
            }
          >
            <div className="filterBox">
              {[
                ['mode', 'Work mode', workModes.slice(1)],
                ['score', 'Minimum CV match', ['50', '70', '80', '90']],
                ['date', 'Next step', ['Any date', 'Upcoming', 'Overdue']],
              ].map(([key, title, values]) => (
                <label key={key}>
                  {title}
                  <select
                    value={filters[key]}
                    onChange={(e) => filter({ ...filters, [key]: e.target.value })}
                  >
                    <option value="">All</option>
                    {values.map((v) => (
                      <option key={v} value={v}>
                        {v + (key === 'score' ? '%' : '')}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <div className="row spread">
                <button className="link" onClick={() => filter(defaults)}>
                  Reset
                </button>
                <button className="primary">Done</button>
              </div>
            </div>
          </Menu>
          <div className="spacer" />
          <Menu
            label="Sort jobs"
            className="sort"
            trigger={
              <>
                <ArrowDownWideNarrow size={17} />
                {sort}
                <ChevronDown size={15} />
              </>
            }
          >
            {['Recently updated', 'Date added', 'Best CV match', 'Company A–Z', 'Next date'].map((s) => (
              <button key={s} onClick={() => order(s)}>
                {s}
                {s === sort && <Check size={15} />}
              </button>
            ))}
          </Menu>
          <div className="switch">
            <button
              aria-label="Board view"
              aria-pressed={!list}
              title="Board view"
              onClick={() => view(false)}
            >
              <Columns3 size={17} />
            </button>
            <button
              aria-label="List view"
              aria-pressed={list}
              title="List view"
              onClick={() => view(true)}
            >
              <List size={18} />
            </button>
          </div>
        </div>
        {empty && (search || n || archived || list) ? (
          <div className="empty">
            <Inbox size={29} />
            <h3>
              {search || n ? 'No matching jobs' : archived ? 'Your archive is empty' : 'No saved jobs'}
            </h3>
            {search || n ? (
              <button className="link" onClick={reset}>
                Clear search and filters
              </button>
            ) : archived ? (
              <p>Move closed applications here from the tracker.</p>
            ) : (
              <button className="link" onClick={() => add()}>
                Add your first job
              </button>
            )}
          </div>
        ) : list ? (
          <div className="listview">{results.map((j) => card(j, true))}</div>
        ) : (
          <div className={'board ' + (archived ? 'archive' : '')}>
            {(archived ? ['Archived'] : stages.slice(0, 4)).map((s) => {
              const i = stages.indexOf(s),
                Icon = stageIcons[i],
                items = results.filter((j) => j.stage === s);
              return (
                <section
                  key={s}
                  className={'lane st' + i + (over === s ? ' over' : '')}
                  aria-label={s}
                  onDragOver={(e) => {
                    if (moving) {
                      e.preventDefault();
                      target(s);
                    }
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget)) target('');
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    move(moving, s);
                  }}
                >
                  <div className="lanehead">
                    <span className="stageicon">
                      <Icon size={17} strokeWidth={2.2} />
                    </span>
                    <h2>{s}</h2>
                    <span className="count">{items.length}</span>
                    {!archived && (
                      <button className="icon" onClick={() => add(s)} aria-label={'Add job to ' + s}>
                        <Plus size={18} />
                      </button>
                    )}
                  </div>
                  <div className="stack">
                    {items.map((j) => card(j))}
                    {!items.length && (
                      <button className="dashed" onClick={() => add(s)}>
                        <Plus size={16} />
                        Add job
                      </button>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
        <footer className="bottom">
          <span>
            <ShieldCheck size={15} />
            {DEMO ? 'Fictional jobs and sample CV' : 'Saved in this browser'}
          </span>
          <span>LKNZMZD JobFlow · v{JOBFLOW_VERSION}</span>
        </footer>
      </main>
      {panel?.kind === 'job' && (
        <JobPanel {...panel} state={state} finish={finish} close={close} openCV={cv} />
      )}
      {panel?.kind === 'cv' && <CVPanel state={state} finish={finish} close={close} />}
      {panel?.kind === 'settings' && <Settings state={state} finish={finish} close={close} />}
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById('root')).render(<App />);
