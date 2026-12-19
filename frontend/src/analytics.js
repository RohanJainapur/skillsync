const day = 86400000;

export function weeklyTrend(days, today, count = 6) {
  const active = new Set(days);
  const monday = Date.parse(today) - ((new Date(today).getUTCDay() + 6) % 7) * day;
  return Array.from({ length: count }, (_, i) => {
    const start = monday - (count - i - 1) * 7 * day;
    const dates = Array.from({ length: 7 }, (_, j) => new Date(start + j * day).toISOString().slice(0, 10));
    return { start: dates[0], days: dates.filter(date => date <= today && active.has(date)).length };
  });
}

const suggestions = {
  Programming: ['Git', 'Data structures', 'Unit testing'],
  'Web development': ['HTML', 'CSS', 'JavaScript', 'React', 'Web accessibility'],
  Data: ['SQL', 'Python', 'Data visualization'],
  Design: ['Figma', 'Typography', 'Prototyping'],
  Communication: ['Public speaking', 'Technical writing', 'Presentation design'],
};

export function recommendations(skills) {
  const existing = new Set(skills.map(skill => skill.name.trim().toLowerCase()));
  const ranked = Object.entries(suggestions).map(([category, names]) => ({
    category, names, count: skills.filter(skill => skill.category === category).length,
  })).sort((a, b) => b.count - a.count);
  const results = [];
  for (const { category, names, count } of ranked) {
    const name = names.find(item => !existing.has(item.toLowerCase()));
    if (name) results.push({ category, name, related: count > 0 });
  }
  return results.slice(0, 3);
}
