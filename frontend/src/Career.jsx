import { useState } from 'react';
import { blankCareer, statuses, validCareer } from './career.js';
import { dayKey } from './journal.js';
import './Career.css';

function Link({ url }) {
  return url && <a href={url} target="_blank" rel="noreferrer">{url}</a>;
}

function Records({ career, save, group }) {
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const projects = group === 'projects';
  const label = projects ? 'project' : 'certificate';
  const rows = career[group];
  const current = rows[editing];
  const today = dayKey();

  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const row = Object.fromEntries([...data].map(([key, value]) => [key, value.trim()]));
    row.include = current?.include ?? false;
    const next = { ...career, [group]: current ? rows.map(item => item === current ? row : item) : [...rows, row] };
    if (!validCareer(next)) {
      setError('Check the required fields, dates and link. Use an HTTP or HTTPS link without login details.');
      return;
    }
    save(next);
    setEditing(null);
    setError('');
    event.currentTarget.reset();
  }

  return <>
    <section>
      <h2>{current ? 'Edit' : 'Add'} {label}</h2>
      <form className="career-form" key={editing ?? 'new'} onSubmit={submit}>
        <label>Title<input name="title" required maxLength={120} defaultValue={current?.title} /></label>
        {projects ? <>
          <label>Status<select name="status" defaultValue={current?.status}>
            {statuses.map(status => <option key={status}>{status}</option>)}
          </select></label>
          <label>Deadline<input name="due" type="date" defaultValue={current?.due} /></label>
          <label className="wide">Description and results<textarea name="description" maxLength={1000} defaultValue={current?.description} /></label>
        </> : <>
          <label>Issuer<input name="issuer" required maxLength={120} defaultValue={current?.issuer} /></label>
          <label>Issued<input name="issued" type="date" required defaultValue={current?.issued} /></label>
          <label>Expires (optional)<input name="expires" type="date" defaultValue={current?.expires} /></label>
        </>}
        <label className="wide">{projects ? 'Project' : 'Credential'} link (optional)
          <input name="link" type="url" maxLength={500} placeholder="https://" defaultValue={current?.link} />
        </label>
        {error && <p className="wide" role="alert">{error}</p>}
        <button>Save {label}</button>
        {current && <button type="button" className="edit" onClick={() => { setEditing(null); setError(''); }}>Cancel</button>}
      </form>
    </section>
    <section>
      <h2>{projects ? 'Projects' : 'Certificates'} ({rows.length})</h2>
      {!rows.length && <p>Your saved {group} will appear here.</p>}
      {rows.map((row, i) => <article key={i}>
        <strong>{row.title}</strong>
        {projects ? <>
          <p>{row.status} {row.due && ' / Due ' + row.due}
            {row.due && row.due < today && row.status !== 'Completed' && ' (overdue)'}</p>
          <p>{row.description}</p>
        </> : <p>{row.issuer} / Issued {row.issued}
          {row.expires && (row.expires < today ? ' / Expired ' : ' / Expires ') + row.expires}</p>}
        <Link url={row.link} />
        <div>
          <button className="edit" onClick={() => { setError(''); setEditing(i); window.scrollTo(0, 0); }}>Edit</button>
          <button className="remove" disabled={editing !== null} onClick={() => {
            if (window.confirm('Delete ' + row.title + '?')) save({ ...career, [group]: rows.filter(item => item !== row) });
          }}>Delete</button>
        </div>
      </article>)}
    </section>
  </>;
}

export function ResumePreview({ career, skills }) {
  const details = career.resume;
  const selected = skills.filter(skill => details.skills.includes(skill.name));
  return <section className="resume-sheet">
    <h2>{details.name}</h2>
    <strong>{details.role}</strong>
    <p>{details.contact}</p>
    {details.summary && <p>{details.summary}</p>}
    {!!selected.length && <><h3>Skills</h3><p>{selected.map(skill => skill.name).join(', ')}</p></>}
    {details.experience && <><h3>Experience</h3><p>{details.experience}</p></>}
    {details.education && <><h3>Education</h3><p>{details.education}</p></>}
    {['projects', 'certificates'].map(group => {
      const rows = career[group].filter(row => row.include);
      return rows.length > 0 && <div key={group}>
        <h3>{group === 'projects' ? 'Projects' : 'Certificates'}</h3>
        {rows.map((row, i) => <article key={i}>
          <strong>{row.title}</strong>
          {group === 'projects' ? <p>{row.description}</p> :
            <p>{row.issuer} / Issued {row.issued}{row.expires && ' / Expires ' + row.expires}</p>}
          <Link url={row.link} />
        </article>)}
      </div>;
    })}
  </section>;
}

function Builder({ career, save, skills, journal }) {
  const [draft, setDraft] = useState(career);
  const [saved, setSaved] = useState(false);
  const details = draft.resume;
  function update(fields) {
    setDraft({ ...draft, resume: { ...details, ...fields } });
    setSaved(false);
  }
  return <>
    <section>
      <h2>Resume builder</h2>
      <p>Choose what to include, then save before leaving this tab.</p>
      <button className="edit" onClick={() => update({ name: journal.name, summary: journal.bio })}>
        Use profile name and bio
      </button>
      <form className="career-form" onSubmit={event => {
        event.preventDefault();
        save(draft);
        setSaved(true);
      }}>
        {[['name','Full name',120], ['role','Target role',120], ['contact','Contact details',250],
          ['summary','Summary',800], ['experience','Experience',2500], ['education','Education',1200]]
          .map(([key, label, max]) => {
            const Field = max > 250 ? 'textarea' : 'input';
            return <label key={key} className={max > 120 ? 'wide' : ''}>{label}
              <Field maxLength={max} value={details[key]} onChange={e => update({ [key]: e.target.value })} />
            </label>;
          })}
        <fieldset className="wide"><legend>Skills</legend>
          {!skills.length && <small>Add skills in My skills.</small>}
          {skills.map(({ name }) => <label key={name}>
            <input type="checkbox" checked={details.skills.includes(name)} onChange={e =>
              update({ skills: e.target.checked ? [...details.skills, name] : details.skills.filter(item => item !== name) })} />
            {name}
          </label>)}
        </fieldset>
        {['projects', 'certificates'].map(group => <fieldset key={group} className="wide">
          <legend>{group === 'projects' ? 'Projects' : 'Certificates'}</legend>
          {!draft[group].length && <small>No {group} saved yet.</small>}
          {draft[group].map((row, index) => <label key={index}>
            <input type="checkbox" checked={row.include} onChange={() => {
              setDraft({ ...draft, [group]: draft[group].map(item =>
                item === row ? { ...item, include: !item.include } : item) });
              setSaved(false);
            }} />{row.title}
          </label>)}
        </fieldset>)}
        <button>Save resume</button>
        <button type="button" className="edit" onClick={() => window.print()}>Print or save PDF</button>
        {saved && <small role="status">Resume updated</small>}
      </form>
    </section>
    <ResumePreview career={draft} skills={skills} />
  </>;
}

export function Career({ journal, skills, save }) {
  const [tab, setTab] = useState('Projects');
  const career = journal.career ?? blankCareer;
  return <div className="career">
    <div className="career-tabs">
      {['Projects', 'Certificates', 'Resume'].map(label =>
        <button key={label} aria-pressed={tab === label} onClick={() => setTab(label)}>{label}</button>)}
    </div>
    {tab === 'Resume' ? <Builder {...{ career, skills, save, journal }} /> :
      <Records key={tab} group={tab.toLowerCase()} career={career} save={save} />}
  </div>;
}
