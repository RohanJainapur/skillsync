export function normalizeSkills(saved) {
  if (!Array.isArray(saved)) return [];
  return saved.flatMap(item => {
    const name = typeof item === 'string' ? item : item?.name;
    if (typeof name !== 'string' || !name.trim()) return [];
    const progress = Number.isInteger(item.progress)
      ? Math.max(0, Math.min(100, item.progress)) : 0;
    const category = categories.includes(item.category) ? item.category : 'General';
    return [{ name, progress, category, ...(validPlan(item.plan) && { plan: item.plan }) }];
  });
}

export function summarize(skills) {
  const completed = skills.filter(skill => skill.progress === 100).length;
  const started = skills.filter(skill => skill.progress > 0).length;
  return { completed, inProgress: started - completed };
}
export const categories = ['General', 'Programming', 'Web development', 'Data', 'Design', 'Communication', 'Other'];

export function filterSkills(skills, query, category, status) {
  const term = query.trim().toLowerCase();
  return skills.filter(skill => {
    const state = skill.progress === 100 ? 'Completed' : skill.progress ? 'In progress' : 'Not started';
    return skill.name.toLowerCase().includes(term)
      && (!category || skill.category === category)
      && (!status || state === status);
  });
}

export function editSkill(skills, originalName, name, category) {
  return skills.map(item => item.name === originalName ? { ...item, name, category } : item);
}

export function learningStats(skills) {
  const average = items => items.length
    ? Math.round(items.reduce((sum, item) => sum + item.progress, 0) / items.length)
    : 0;
  const groups = categories.flatMap(category => {
    const items = skills.filter(skill => skill.category === category);
    return items.length ? [{ category, count: items.length, value: average(items) }] : [];
  });
  return { average: average(skills), groups };
}

export function validPlan(plan) {
  if (!plan || typeof plan.title !== 'string' || !plan.title.trim() || plan.title.length > 150 ||
      typeof plan.due !== 'string' || typeof plan.done !== 'boolean' || !Array.isArray(plan.tasks)) return false;
  if (plan.due) {
    const date = new Date(plan.due);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(plan.due) || !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== plan.due) return false;
  }
  return plan.tasks.every(task => typeof task?.text === 'string' && task.text.trim() &&
    task.text.length <= 150 && typeof task.done === 'boolean' && (!plan.done || task.done));
}

export function goalStatus(plan, today) {
  if (plan.done) return 'Completed';
  if (!plan.due) return 'No deadline';
  if (plan.due === today) return 'Due today';
  return plan.due < today ? 'Overdue' : 'Upcoming';
}

export function achievements(skills) {
  const goals = skills.map(skill => skill.plan).filter(Boolean);
  return [
    ['First task', goals.some(goal => goal.tasks.some(task => task.done))],
    ['First goal', goals.some(goal => goal.done)],
    ['Three goals', goals.filter(goal => goal.done).length >= 3],
    ['Skill at 100%', skills.some(skill => skill.progress === 100)],
  ];
}
