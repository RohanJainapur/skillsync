import { useEffect, useRef, useState } from 'react';
import { categories, editSkill, filterSkills, normalizeSkills } from './skills.js';
import { Sidebar, Overview } from './Overview.jsx';
import { Goals, Awards } from './Goals.jsx';
import { Profile, Streak, Activity } from './Profile.jsx';
import { emptyJournal, validJournal, record } from './journal.js';
import { Calendar, Reminders, DownloadReport } from './Planner.jsx';
import { Insights, Portfolio } from './Insights.jsx';
import { Career } from './Career.jsx';
import './App.css';

function loadJournal(user) {
  try {
    const saved = user ? user.journal : JSON.parse(localStorage.getItem('skillsync.journal'));
    if (validJournal(saved)) return saved;
  } catch { /* Browser storage may be disabled. */ }
  return emptyJournal();
};

const storageKey = 'skillsync.skills';

function loadSkills() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return normalizeSkills(saved);
  } catch {
    // The tracker can still run when browser storage is disabled.
  }
  return [];
}

function CategorySelect({ value, onChange, filter = false }) {
  return (
    <select aria-label={filter ? 'Filter by category' : 'Skill category'}
      value={value} onChange={event => onChange(event.target.value)}>
      {filter && <option value="">All categories</option>}
      {categories.map(category => <option key={category}>{category}</option>)}
    </select>
  );
}

function App({ user, controls, setSaving, request }) {
  const [skills, setSkills] = useState(() => user ? user.skills : loadSkills());
  const [journal, setJournal] = useState(() => loadJournal(user));
  const [guestSkills] = useState(loadSkills);
  const revision = useRef(user?.revision);
  const queue = useRef(Promise.resolve());
  const latest = useRef(null);
  const [sync, setSync] = useState('');

  useEffect(() => {
    if (!sync) return;
    function warn(event) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [sync]);
  const [page, setPage] = useState('Dashboard');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [storageWarning, setStorageWarning] = useState(false);

  const [editing, setEditing] = useState(null);
  const [category, setCategory] = useState('General');
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('');
  const [status, setStatus] = useState('');
  const visible = filterSkills(skills, query, group, status);

  function resetFilters() {
    setQuery('');
    setGroup('');
    setStatus('');
  }

  function resetForm() {
    setEditing(null);
    setName('');
    setCategory('General');
    setError('');
  }

  function saveSkills(next) {
    persist(next, record(journal, skills, next));
  }

  function persist(next, nextJournal) {
    setJournal(nextJournal);
    setSkills(next);
    if (user) {
      const token = {};
      latest.current = token;
      setSaving(true);
      setSync('Saving...');
      queue.current = queue.current.then(async () => {
        if (latest.current !== token) return;
        try {
          const result = await request('skills', 'PUT', {
            email: user.email, skills: next, journal: nextJournal, revision: revision.current,
          });
          revision.current = result.revision;
          if (latest.current === token) setSync('');
        } catch (err) {
          if (latest.current === token) setSync('Not saved. ' + err.message);
        } finally {
          if (latest.current === token) setSaving(false);
        }
      });
      return;
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      localStorage.setItem('skillsync.journal', JSON.stringify(nextJournal));
      setStorageWarning(false);
    } catch {
      setStorageWarning(true);
    }
  }

  function submitSkill(event) {
    event.preventDefault();
    const skill = name.trim();
    if (!skill) {
      setError('Enter a skill name first.');
      return;
    }
    if (skills.some(item => item.name !== editing && item.name.toLowerCase() === skill.toLowerCase())) {
      setError('That skill is already on your list.');
      return;
    }
    const next = editing
      ? editSkill(skills, editing, skill, category)
      : [...skills, { name: skill, category, progress: 0 }];
    saveSkills(next);
    if (!filterSkills(next, query, group, status).some(item => item.name === skill)) {
      resetFilters();
    }
    resetForm();
  }

  return (
    <div className="workspace">
      <Sidebar page={page} navigate={setPage} controls={controls} />
      <main>
        <header>
          <h1>{page}</h1>
          {page === 'Progress' ? (
            <div className="actions">
              <button className="edit" onClick={() => setPage('My skills')}>Update skills</button>
              <DownloadReport skills={skills} />
            </div>
          ) : (
            <p>{journal.name ? 'Welcome, ' + journal.name : 'Track your skills and achieve your goals.'}</p>
          )}
        </header>
        {(page === 'Dashboard' || page === 'Activity') && <Streak journal={journal} />}
        {page === 'Profile' && <Profile journal={journal} email={user?.email} save={data => persist(skills, data)} />}
        {page === 'Activity' && <Activity journal={journal} />}
        {(page === 'Dashboard' || page === 'Progress') && <Overview skills={skills} />}
        {page === 'Calendar' && <Calendar skills={skills} journal={journal} />}
        {(page === 'Calendar' || page === 'Dashboard') && <Reminders skills={skills} navigate={setPage} />}
        {page === 'Career' && <Career skills={skills} journal={journal}
          save={career => persist(skills, { ...journal, career })} />}
        {page === 'Portfolio' && <Portfolio journal={journal} skills={skills} navigate={setPage} />}
        {page === 'Progress' && <Insights journal={journal} skills={skills}
          add={({ name, category }) => {
            saveSkills([...skills, { name, category, progress: 0 }]);
            resetFilters();
          }} />}
        {page === 'Progress' && <Awards skills={skills} />}
        {sync && <p role="status">{sync} {sync !== 'Saving...' &&
          <button className="edit" onClick={() => saveSkills(skills)}>Retry</button>}</p>}
        {user && !skills.length && guestSkills.length > 0 &&
          <button className="edit" onClick={() => persist(guestSkills, journal)}>
            Copy {guestSkills.length} guest skills into this account
          </button>}
        {storageWarning && <p role="alert">Changes could not be saved in this browser.</p>}
        {page === 'Goals' && <Goals skills={skills} save={saveSkills} navigate={setPage} />}
        {(page === 'My skills' || page === 'Dashboard') && (
          <section aria-label="Skill tracker">
            <h2>{editing ? 'Editing ' + editing : 'Skill tracker'}</h2>
            <form onSubmit={submitSkill}>
              <input
                id="skill-name" type="text"
                aria-label="Skill name"
                placeholder="Enter a skill"
                value={name}
                onChange={event => {
                  setName(event.target.value);
                  setError('');
                }}
              />
              <CategorySelect value={category} onChange={setCategory} />
              <button type="submit">{editing ? 'Save' : '+ Add Skill'}</button>
              {editing && <button type="button" className="remove" onClick={resetForm}>Cancel</button>}
            </form>
            {error && <p role="alert">{error}</p>}
            {skills.length > 0 && (
              <div className="filters">
                <input type="search" aria-label="Search skills" placeholder="Search skills"
                  value={query} onChange={event => setQuery(event.target.value)} />
                <CategorySelect filter value={group} onChange={setGroup} />
                <select aria-label="Filter by progress" value={status} onChange={event => setStatus(event.target.value)}>
                  <option value="">All progress</option>
                  <option>Not started</option>
                  <option>In progress</option>
                  <option>Completed</option>
                </select>
              </div>
            )}
            {(query || group || status) && (
              <div className="results">
                <span role="status">{visible.length} of {skills.length} skills</span>
                <button className="remove" onClick={resetFilters}>Clear filters</button>
              </div>
            )}
            {skills.length === 0 ? (
              <p className="hint">Start with a skill like Java, Python, or React.</p>
            ) : visible.length === 0 ? (
              <p className="hint">No matching skills. Try another search or clear the filters.</p>
            ) : (
              <ul>
                {visible.map(skill => (
                  <li key={skill.name}>
                    <div><strong>{skill.name}</strong><small>{skill.category}</small></div>
                    <div>
                      <button className="edit" aria-label={'Edit ' + skill.name}
                        disabled={editing !== null}
                        onClick={() => {
                          setEditing(skill.name);
                          setName(skill.name);
                          setCategory(skill.category);
                          setError('');
                          document.getElementById('skill-name').focus();
                        }}>Edit</button>
                      <button className="remove" aria-label={'Remove ' + skill.name}
                        onClick={() => {
                          if (editing === skill.name) resetForm();
                          if (skills.length === 1) resetFilters();
                          setError('');
                          if (!skill.plan || window.confirm('Remove this skill, its goal and all its tasks?')) {
                        saveSkills(skills.filter(item => item !== skill));
                      }
                        }}>
                        Remove
                      </button>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={skill.progress}
                      aria-label={skill.name + ' progress'}
                      aria-valuetext={skill.progress + '%'}
                      onChange={event => {
                        const progress = event.target.valueAsNumber;
                        saveSkills(skills.map(item => item === skill ? { ...item, progress } : item));
                      }}
                    />
                    <span className={skill.progress === 100 ? 'complete' : ''}>
                      {skill.progress}%
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        {page === 'Dashboard' && <Activity journal={journal} compact />}
      </main>
    </div>
  );
}

export default App;
