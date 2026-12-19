import { validCareer } from './career.js';
export function dayKey(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function emptyJournal() {
  return { name: '', bio: '', events: [], days: [] };
}

function validDay(value) {
  return typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
}

export function validJournal(data) {
  return (data?.career === undefined || validCareer(data.career)) && typeof data?.name === 'string' && data.name.length <= 60 &&
    typeof data.bio === 'string' && data.bio.length <= 240 &&
    Array.isArray(data.days) && data.days.length <= 10000 && data.days.every(validDay) &&
    Array.isArray(data.events) && data.events.length <= 100 && data.events.every(event =>
      validDay(event?.day) && typeof event.label === 'string' && event.label.length <= 200 &&
      typeof event.slider === 'boolean' && Number.isSafeInteger(event.time) &&
      event.time > 0 && event.time < 8640000000000000);
}

export function streak(days, today) {
  const active = new Set(days);
  let cursor = Date.parse(today);
  const key = () => new Date(cursor).toISOString().slice(0, 10);
  if (!active.has(key())) cursor -= 86400000;
  let count = 0;
  while (active.has(key())) {
    count++;
    cursor -= 86400000;
  }
  return count;
}

function describe(before, after) {
  if (!before) return ['Added skill', false];
  if (!after) return ['Removed skill', false];
  if (before.progress !== after.progress)
    return ['Progress ' + after.progress + '%', after.progress > before.progress, true];
  const a = before.plan;
  const b = after.plan;
  if (a === b) return ['Edited skill', false];
  if (!a) return ['Set goal', false];
  if (!b) return ['Removed goal', false];
  if (a.done !== b.done) return [b.done ? 'Completed goal' : 'Reopened goal', b.done];
  if (a.tasks.length !== b.tasks.length)
    return [a.tasks.length < b.tasks.length ? 'Added task' : 'Removed task', false];
  const task = b.tasks.find((item, i) => item.done !== a.tasks[i].done);
  if (task) return [(task.done ? 'Finished ' : 'Reopened ') + task.text, task.done];
  return ['Edited goal', false];
}

export function record(data, previous, next, now = new Date()) {
  const before = previous.find(item => !next.includes(item));
  const after = next.find(item => !previous.includes(item));
  if (!before && !after) return data;
  const [action, learned, slider = false] = describe(before, after);
  const skill = (after ?? before).name.slice(0, 70);
  const day = dayKey(now);
  const time = now.getTime();
  const event = { day, time, slider, label: (skill + ' - ' + action).slice(0, 200) };
  const last = data.events[0];
  const merge = slider && last?.slider && last.day === day &&
    last.label.startsWith(skill + ' - Progress ') && time - last.time < 5000;
  const events = [event, ...data.events.slice(merge ? 1 : 0)].slice(0, 100);
  const days = learned && !data.days.includes(day) ? [...data.days, day].slice(-10000) : data.days;
  return { ...data, events, days };
}
