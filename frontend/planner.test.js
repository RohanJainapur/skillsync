import test from 'node:test';
import assert from 'node:assert/strict';
import { monthDays, reminders, report } from './src/planner.js';

test('calendar starts Monday and handles leap years and year rollover', () => {
  const february = monthDays('2024-01-31', 1);
  assert.equal(february[3], '2024-02-01');
  assert.equal(february.at(-1), '2024-02-29');
  assert.equal(monthDays('2027-01-01', -1).at(-1), '2026-12-31');
});

test('reminders include overdue and boundary dates and omit completed goals', () => {
  const skills = ['2027-01-02','2027-01-03','2026-12-30','2026-12-29',''].map(due => ({ plan: {due} }));
  skills.push({plan:{done:true,due:'2026-12-20'}}, {name:'No goal'});
  assert.deepEqual(reminders(skills, '2026-12-30', 3).map(s => s.plan.due),
    ['2026-12-29','2026-12-30','2027-01-02']);
  assert.equal(reminders(skills, '2026-12-30', 0).length, 2);
});

test('report escapes CSV cells and counts tasks', () => {
  const csv = report([{name:'=1+1', category:'Design', progress:45,
    plan:{title:'Make "A,B"', due:'2026-12-19',tasks:[{done:true},{done:false}]}}], '2026-12-19');
  assert.ok(csv.includes("'=1+1"));
  assert.ok(csv.includes('"Make ""A,B"""'));
  assert.ok(csv.endsWith('"Due today","1","2"'));
});
