import test from 'node:test';
import assert from 'node:assert/strict';
import { weeklyTrend, recommendations } from './src/analytics.js';

test('Monday weeks count unique days across New Year and ignore future days', () => {
  const weeks = weeklyTrend(['2026-12-27','2026-12-28','2027-01-01','2027-01-01','2027-01-02'], '2027-01-01', 12);
  assert.equal(weeks.length, 12);
  assert.deepEqual(weeks.slice(-2), [{start:'2026-12-21', days:1},{start:'2026-12-28', days:2}]);
  assert.equal(weeklyTrend([], '2027-01-01').length, 6);
});

test('recommendations prioritize familiar categories and exclude existing names', () => {
  const skills = [{name:'sql',category:'Data'}, {name:' Python ',category:'General'}];
  const picks = recommendations(skills);
  assert.equal(picks[0].name,'Data visualization');
  assert.equal(picks[0].related,true);
  assert.ok(!recommendations([...skills,picks[0]]).some(item => item.name === picks[0].name));
});
