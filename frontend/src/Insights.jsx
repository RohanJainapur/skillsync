import { useEffect, useState } from 'react';
import { dayKey } from './journal.js';
import { weeklyTrend, recommendations } from './analytics.js';
import { categories } from './skills.js';
import './Insights.css';

export function Insights({ skills, journal, add }) {
  const [today, setToday] = useState(dayKey);
  const [range, setRange] = useState(6);
  useEffect(() => {
    const timer = setInterval(() => setToday(dayKey()), 30000);
    return () => clearInterval(timer);
  }, []);
  const weeks = weeklyTrend(journal.days, today, range);
  const choices = recommendations(skills);
  const completed = weeks.slice(0, -1);
  const total = completed.reduce((sum, week) => sum + week.days, 0);
  const label = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return <>
    <section className="trends">
      <div className="planner-top">
        <h2>Weekly learning days</h2>
        <select aria-label="Trend period" value={range} onChange={e => setRange(Number(e.target.value))}>
          <option value="6">6 weeks</option>
          <option value="12">12 weeks</option>
        </select>
      </div>
      <p>Each week starts Monday. The current week is still in progress.</p>
      <div className="week-scroll">
        <div className="week-chart" style={{ minWidth: range * 52 }}>
          {weeks.map(({ start, days }, index) => (
            <div key={start} className="week">
              <strong>{days}</strong>
              <div className="column"><div style={{ height: days / 7 * 100 + '%' }} /></div>
              <small>{index === weeks.length - 1 ? 'Now' : label.format(new Date(start))}</small>
            </div>
          ))}
        </div>
      </div>
      <p>{weeks.at(-1).days} of 7 days this week &middot; {total} recorded days in the previous {range - 1} weeks</p>
      {!journal.days.length && <small>Increase your progress or finish a task or goal to record a learning day.</small>}
    </section>
    <section className="suggestions">
      <h2>Skills to explore</h2>
      {choices.map(choice => <div className="agenda" key={choice.name}>
        <div><strong>{choice.name}</strong>
          <small>{choice.related ? 'Build on your skills in ' : 'Explore a new category in '}{choice.category}</small>
        </div>
        <button aria-label={'Add ' + choice.name} onClick={() => add(choice)}>+ Add skill</button>
      </div>)}
      {!choices.length && <p>All suggested skills are already on your list.</p>}
    </section>
  </>;
}

export function Portfolio({ journal, skills, navigate }) {
  const [onlyComplete, setOnlyComplete] = useState(false);
  const visible = skills.filter(skill => !onlyComplete || skill.progress === 100);
  return <>
    <div className="portfolio-tools">
      <label><input type="checkbox" checked={onlyComplete} onChange={e => setOnlyComplete(e.target.checked)} /> Completed skills only</label>
      <button className="edit" onClick={() => navigate('Profile')}>Edit profile</button>
      <button onClick={() => window.print()}>Print or save PDF</button>
    </div>
    <section className="portfolio">
      <small>Learning portfolio</small>
      <h2>{journal.name || 'My skills'}</h2>
      {journal.bio && <p>{journal.bio}</p>}
      {categories.map(category => {
        const items = visible.filter(skill => skill.category === category);
        if (!items.length) return null;
        return <div key={category}>
          <h3>{category}</h3>
          {items.map(skill => <div className="portfolio-row" key={skill.name}>
            <strong>{skill.name}</strong>
            <progress aria-label={skill.name} max="100" value={skill.progress} />
            <span>{skill.progress}%</span>
          </div>)}
        </div>;
      })}
      {!visible.length && <p>{onlyComplete ? 'No completed skills yet.' : 'Add skills in My skills to start your portfolio.'}</p>}
    </section>
    <p className="private-note">Private preview. Only the profile and skills shown in the portfolio are included when printing.</p>
  </>;
}
