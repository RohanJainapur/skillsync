import { goalStatus } from './skills.js';

export function monthDays(day, offset = 0) {
  const date = new Date(day);
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + offset);
  const month = date.getUTCMonth();
  const cells = Array((date.getUTCDay() + 6) % 7).fill(null);
  while (date.getUTCMonth() === month) {
    cells.push(date.toISOString().slice(0, 10));
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return cells;
}

export function reminders(skills, today, lead) {
  const limit = Date.parse(today) + lead * 86400000;
  return skills.filter(({ plan }) => plan?.due && !plan.done && Date.parse(plan.due) <= limit)
    .sort((a, b) => a.plan.due.localeCompare(b.plan.due));
}

function cell(value) {
  const text = String(value);
  const safe = /^\s*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function report(skills, today) {
  const rows = [['Report date','Skill','Category','Progress (%)','Goal','Deadline','Goal status','Tasks done','Total tasks']];
  for (const { name, category, progress, plan } of skills) {
    rows.push([today, name, category, progress, plan?.title ?? '', plan?.due ?? '',
      plan ? goalStatus(plan, today) : '', plan?.tasks.filter(task => task.done).length ?? 0,
      plan?.tasks.length ?? 0]);
  }
  return rows.map(row => row.map(cell).join(',')).join('\r\n');
}
