import { useState, useEffect } from 'react';
import { achievements, goalStatus, validPlan } from './skills.js';

function todayLocal() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function Awards({ skills }) {
  return <section className="awards">
    <h2>Achievements</h2>
    <div>{achievements(skills).map(([title, earned]) =>
      <span key={title} className={earned ? 'earned' : ''}>
        {title} <strong>{earned ? 'Earned' : 'Locked'}</strong>
      </span>)}</div>
  </section>;
}

function GoalCard({ skill, update, today }) {
  const { name, plan } = skill;
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const tasks = plan?.tasks ?? [];
  const count = tasks.filter(task => task.done).length;

  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next = { title: data.get('title').trim(), due: data.get('due'), tasks, done: plan?.done ?? false };
    if (!validPlan(next)) {
      setError('Enter a goal and check the deadline.');
      return;
    }
    update(next);
    setEditing(false);
    setError('');
  }

  function addTask(event) {
    event.preventDefault();
    const field = event.currentTarget.elements.task;
    if (!field.value.trim()) return;
    update({ ...plan, tasks: [...tasks, { text: field.value.trim(), done: false }] });
    field.value = '';
  }

  return <section className="goal">
    <div className="goal-heading">
      <h2>{name}</h2>
      {plan && <span className="deadline" data-status={goalStatus(plan, today)}>
        {goalStatus(plan, today)} {plan.due && <time dateTime={plan.due}>{plan.due}</time>}
      </span>}
    </div>
    {editing ? (
      <form onSubmit={submit}>
        <label>Learning goal<input name="title" defaultValue={plan?.title} maxLength={150} required /></label>
        <label>Deadline (optional)<input name="due" type="date" max="9999-12-31" defaultValue={plan?.due} /></label>
        <button>Save goal</button>
        <button type="button" className="remove" onClick={() => { setEditing(false); setError(''); }}>Cancel</button>
        {error && <p role="alert">{error}</p>}
      </form>
    ) : !plan ? (
      <button onClick={() => setEditing(true)}>Set goal</button>
    ) : (
      <>
        <h3>{plan.title}</h3>
        {tasks.length > 0 && <>
          <small>{count} of {tasks.length} tasks complete</small>
          <progress aria-label={name + ' tasks'} value={count} max={tasks.length} />
        </>}
        {tasks.map((task, i) => (
          <div className="task" key={i}>
            <label>
              <input type="checkbox" checked={task.done} disabled={plan.done}
                onChange={() => update({ ...plan, tasks: tasks.map((item, index) =>
                  index === i ? { ...item, done: !item.done } : item) })} />
              {task.done ? <s>{task.text}</s> : task.text}
            </label>
            {!plan.done && <button className="remove" aria-label={'Remove ' + task.text}
              onClick={() => update({ ...plan, tasks: tasks.filter((_, index) => index !== i) })}>Remove</button>}
          </div>
        ))}
        {!plan.done && <form onSubmit={addTask}>
          <input name="task" required maxLength={150} pattern=".*\S.*" aria-label={'New task for ' + name} placeholder="Add a task" />
          <button>Add task</button>
        </form>}
        <div className="actions">
          {count === tasks.length ?
            <button onClick={() => update({ ...plan, done: !plan.done })}>
              {plan.done ? 'Reopen goal' : 'Complete goal'}
            </button> : <small>Finish all tasks to complete this goal.</small>}
          <button className="edit" onClick={() => setEditing(true)}>Edit goal</button>
          <button className="remove" onClick={() => {
            if (window.confirm('Delete this goal and its tasks?')) update(undefined);
          }}>Delete goal</button>
        </div>
      </>
    )}
  </section>;
}

export function Goals({ skills, save, navigate }) {
  const [today, setToday] = useState(todayLocal);
  useEffect(() => {
    const timer = setInterval(() => setToday(todayLocal()), 30000);
    return () => clearInterval(timer);
  }, []);
  return <>
    <Awards skills={skills} />
    {!skills.length && <section>
      <h2>Add a skill to set your first goal</h2>
      <button onClick={() => navigate('My skills')}>Go to my skills</button>
    </section>}
    {skills.map(skill => <GoalCard key={skill.name} skill={skill} today={today}
      update={plan => save(skills.map(item => item === skill ? { ...item, plan } : item))} />)}
  </>;
}
