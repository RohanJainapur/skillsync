export const statuses = ['Planned', 'In progress', 'Completed'];
export const blankCareer = {
  projects: [], certificates: [],
  resume: { name: '', role: '', contact: '', summary: '', education: '', experience: '', skills: [] },
};

const text = max => value => typeof value === 'string' && value.length <= max;
const title = value => text(120)(value) && !!value.trim();
const date = value => value === '' || (typeof value === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().startsWith(value));
const link = value => {
  if (!value) return value === '';
  try {
    const url = new URL(value);
    return text(500)(value) && ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
};

function matches(item, schema) {
  return item && typeof item === 'object' && !Array.isArray(item) &&
    Object.keys(item).length === Object.keys(schema).length &&
    Object.entries(schema).every(([key, valid]) => valid(item[key]));
}

const common = { title, link, include: value => typeof value === 'boolean' };
export function validCareer(data) {
  return matches(data, {
    projects: rows => Array.isArray(rows) && rows.every(row => matches(row, {
      ...common, description: text(1000), status: value => statuses.includes(value), due: date,
    })),
    certificates: rows => Array.isArray(rows) && rows.every(row => matches(row, {
      ...common, issuer: title, issued: date, expires: date,
    }) && row.issued && (!row.expires || row.expires >= row.issued)),
    resume: resume => matches(resume, {
      name: text(120), role: text(120), contact: text(250), summary: text(800),
      education: text(1200), experience: text(2500),
      skills: values => Array.isArray(values) && values.every(value => typeof value === 'string'),
    }),
  });
}
