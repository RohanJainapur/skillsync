import { useState } from 'react';
import './Landing.css';

const examples = [
  { name: 'Web development', title: 'Build a portfolio site', tasks: ['Sketch the layout', 'Build the project gallery', 'Check the mobile layout'] },
  { name: 'Data analysis', title: 'Visualize a dataset', tasks: ['Choose a dataset', 'Clean the records', 'Plot the results'] },
];

export default function Landing({ open, guest, error, dark, toggle }) {
  const [index, setIndex] = useState(0);
  const [checks, setChecks] = useState([[true, true, false], [true, false, false]]);
  const example = examples[index];
  const done = checks[index].filter(Boolean).length;
  const percent = Math.round(done / example.tasks.length * 100);
  return <main className="landing">
    <header>
      <div className="wordmark"><img width="38" height="38" src={import.meta.env.BASE_URL + 'mark.svg'} alt="" />SkillSync</div>
      <div>
        <button className="edit" onClick={toggle}>{dark ? 'Light' : 'Dark'} mode</button>
        <button onClick={() => open('login')}>Sign in</button>
      </div>
    </header>
    {error && <p role="alert">{error}</p>}
    <div className="intro">
      <div>
        <small>YOUR LEARNING WORKSPACE</small>
        <h1>From first lesson<br />to <em>portfolio.</em></h1>
        <p>Break a skill into weekly goals, track what you finish, and turn your projects into a résumé you can share.</p>
        <div className="actions">
          <button onClick={() => open('register')}>Create account &rarr;</button>
          <button className="edit" onClick={guest}>Continue as guest</button>
        </div>
        <small>Guest progress stays in this browser.</small>
      </div>
      <div className="sample">
        <section>
          <div className="sample-top">
            <small>Interactive example</small>
            <button className="edit" onClick={() => setIndex(1 - index)}>Switch skill &harr;</button>
          </div>
          <p>{example.name}</p>
          <h2>{example.title}</h2>
          <div className="sample-top" aria-live="polite">
            <span>{done} of 3 tasks complete</span><strong>{percent}%</strong>
          </div>
          <progress value={done} max="3" aria-label="Example task completion" />
          {example.tasks.map((task, i) => <label key={task}>
            <input type="checkbox" checked={checks[index][i]} onChange={() =>
              setChecks(checks.map((list, n) => n === index ? list.map((v, j) => j === i ? !v : v) : list))} />
            {checks[index][i] ? <s>{task}</s> : task}
          </label>)}
        </section>
      </div>
    </div>
    <div className="features">
      <div><h2>01 &nbsp; Plan your week</h2><p>Pick a deadline and see upcoming tasks on your goals page.</p></div>
      <div><h2>02 &nbsp; See your progress</h2><p>Compare learning days across six or twelve weeks.</p></div>
      <div><h2>03 &nbsp; Show your work</h2><p>Choose which projects and certificates to include in your résumé.</p></div>
    </div>
  </main>;
}
