import { useEffect, useState } from 'react';
import { dayKey } from './journal.js';
import { goalStatus } from './skills.js';
import { monthDays, reminders, report } from './planner.js';

function useToday() {
  const [today, setToday] = useState(dayKey);
  useEffect(() => {
    const timer = setInterval(() => setToday(dayKey()), 30000);
    return () => clearInterval(timer);
  }, []);
  return today;
}

function format(day, options = { dateStyle: 'medium' }) {
  return new Date(day).toLocaleDateString(undefined, { ...options, timeZone: 'UTC' });
}

export function Reminders({ skills, navigate }) {
  const today = useToday();
  const [lead, setLead] = useState(() => {
    try {
      const saved = localStorage.getItem('skillsync.reminderDays');
      if (['0', '1', '3', '7'].includes(saved)) return Number(saved);
    } catch { /* Use the default. */ }
    return 3;
  });
  const due = reminders(skills, today, lead);
  return <section className="reminders">
    <div className="planner-top">
      <h2>Goal reminders</h2>
      <select aria-label="Show overdue goals and deadlines through" value={lead}
        onChange={event => {
          setLead(Number(event.target.value));
          try { localStorage.setItem('skillsync.reminderDays', event.target.value); }
          catch { /* Keep this setting for the current visit. */ }
        }}>
        <option value="0">Through today</option>
        <option value="1">Through tomorrow</option>
        <option value="3">Next 3 days</option>
        <option value="7">Next 7 days</option>
      </select>
    </div>
    {!due.length && <p>No overdue goals or deadlines in this window.</p>}
    {due.map(({ name, plan }) => <div className="agenda" key={name}>
      <span><strong>{name}</strong> &middot; {plan.title}</span>
      <span className="deadline" data-status={goalStatus(plan, today)}>
        {goalStatus(plan, today)} &middot; {format(plan.due)}
      </span>
    </div>)}
    <button className="edit" onClick={() => navigate('Goals')}>Manage goals</button>
  </section>;
}

export function Calendar({ skills, journal }) {
  const today = useToday();
  const [selected, select] = useState(today);
  const dates = monthDays(selected);
  const deadlines = skills.filter(skill => skill.plan?.due);
  const onDay = day => deadlines.filter(skill => skill.plan.due === day);
  const events = journal.events.filter(event => event.day === selected);
  const goals = onDay(selected);
  const active = new Set(journal.days);
  return <section className="calendar">
    <div className="planner-top">
      <h2 aria-live="polite">{format(selected, { month: 'long', year: 'numeric' })}</h2>
      <div>
        <button className="edit" aria-label="Previous month" disabled={selected.startsWith('0001-01')}
          onClick={() => select(monthDays(selected, -1).find(Boolean))}>&larr;</button>
        <button className="edit" onClick={() => select(today)}>Today</button>
        <button className="edit" aria-label="Next month" disabled={selected.startsWith('9999-12')}
          onClick={() => select(monthDays(selected, 1).find(Boolean))}>&rarr;</button>
      </div>
    </div>
    <div className="month">
      {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(label => <small key={label}>{label}</small>)}
      {dates.map((day, index) => {
        if (!day) return <span key={index} />;
        const count = onDay(day).length;
        return <button key={day} onClick={() => select(day)} aria-pressed={day === selected}
          aria-current={day === today ? 'date' : undefined}
          aria-label={format(day) + ', ' + count + ' deadlines' + (active.has(day) ? ', learning day' : '')}>
          {Number(day.slice(-2))}
          <span>{count > 0 && <i className="due-dot" />}{active.has(day) && <i className="learn-dot" />}</span>
        </button>;
      })}
    </div>
    <small><i className="due-dot" /> Goal deadline &nbsp; <i className="learn-dot" /> Learning day</small>
    <h3>{format(selected)}</h3>
    {goals.map(({ name, plan }) => <div key={name} className="agenda">
      <strong>{name} &middot; {plan.title}</strong><span>{goalStatus(plan, today)}</span>
    </div>)}
    {events.map((event, index) => <p key={index}>{event.label}</p>)}
    {!events.length && !goals.length && <p>{active.has(selected) ? 'Learning day recorded.' : 'No deadlines or recorded activity.'}</p>}
  </section>;
}

export function DownloadReport({ skills }) {
  function download() {
    const today = dayKey();
    const file = new Blob(['\uFEFF', report(skills, today)], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'SkillSync-' + today + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  return <button disabled={!skills.length} onClick={download}>Download progress CSV</button>;
}
