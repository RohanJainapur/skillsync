import { useEffect, useState } from 'react';
import { dayKey, streak } from './journal.js';

export function Streak({ journal }) {
  const [today, setToday] = useState(dayKey);
  useEffect(() => {
    const timer = setInterval(() => setToday(dayKey()), 30000);
    return () => clearInterval(timer);
  }, []);
  const count = streak(journal.days, today);
  return <section className="streak">
    <div><strong>{count} day{count === 1 ? '' : 's'}</strong> current streak</div>
    <small>{journal.days.includes(today) ? 'Today counts toward your streak.' :
      'Increase skill progress or finish a task or goal to count today.'}</small>
  </section>;
}

export function Profile({ journal, save, email }) {
  const [updated, setUpdated] = useState(false);
  return <section className="profile">
    <h2>Personal details</h2>
    <small>{email || 'Guest profile on this browser'}</small>
    <form onChange={() => setUpdated(false)} onSubmit={event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      save({ ...journal, name: fields.get('name').trim(), bio: fields.get('bio').trim() });
      setUpdated(true);
    }}>
      <label>Display name<input name="name" maxLength={60} defaultValue={journal.name} /></label>
      <label>About me<textarea name="bio" rows={4} maxLength={240} defaultValue={journal.bio} /></label>
      <button>Save profile</button>
      {updated && <small role="status">Profile updated</small>}
    </form>
  </section>;
}

export function Activity({ journal, compact }) {
  return <section className="history">
    <h2>{compact ? 'Recent activity' : 'Activity history'}</h2>
    {!journal.events.length && <p>Your next skill or goal update will appear here.</p>}
    {journal.events.slice(0, compact ? 3 : 100).map((event, index) =>
      <div key={index}>
        <span>{event.label}</span>
        <small>{new Date(event.time).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</small>
      </div>)}
  </section>;
}
