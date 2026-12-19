import { learningStats, summarize } from './skills.js';

export function Sidebar({ page, navigate, controls }) {
  const links = [
    ['Dashboard', 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
    ['My skills', 'M3 5h3v3H3z M10 6h11 M3 15h3v3H3z M10 16h11'],
    ['Goals', 'M4 21V3h15l-3 5 3 5H4'],
    ['Calendar', 'M3 5h18v16H3z M3 10h18 M8 2v6 M16 2v6'],
    ['Activity', 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 6v6l4 2'],
    ['Profile', 'M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 21a8 8 0 0 1 16 0'],
    ['Career', 'M5 2h10l4 4v16H5z M9 10h6 M9 14h6 M9 18h4'],
    ['Portfolio', 'M3 7h18v14H3z M8 7V3h8v4 M3 12h18 M10 12v3h4v-3'],
    ['Progress', 'M4 20V12 M12 20V4 M20 20V8'],
  ];
  return (
    <aside>
      <div className="brand">
        <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
          <rect width="34" height="34" rx="10" fill="#5265ea"/>
          <path d="m7 19 7 6 13-16M7 11l7 6 7-8" fill="none" stroke="white" strokeWidth="3"/>
        </svg>
        SkillSync
      </div>
      <nav aria-label="Main">
        {links.map(([label, path]) => (
          <button key={label} aria-current={page === label ? 'page' : undefined}
            onClick={() => navigate(label)}>
            <svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor"
              strokeWidth="2" fill="none" aria-hidden="true"><path d={path}/></svg>
            {label}
          </button>
        ))}
      </nav>
      {controls}
    </aside>
  );
}

export function Overview({ skills }) {
  const { completed, inProgress } = summarize(skills);
  const { average, groups } = learningStats(skills);
  return (
    <>
      <div className="metrics">
        <section>Total skills<strong>{skills.length}</strong></section>
        <section>Not started<strong>{skills.length - completed - inProgress}</strong></section>
        <section>In progress<strong>{inProgress}</strong></section>
        <section>Completed<strong>{completed}</strong></section>
      </div>
      <div className="charts">
        <section>
          <h2>Overall progress</h2>
          <div className="ring" style={{ '--value': average + '%' }}>
            <strong>{average}%</strong>
          </div>
          <p>Average across all skills</p>
        </section>
        <section>
          <h2>Average progress by category</h2>
          {!groups.length && <p>Add a skill to see its category here. Adjust the slider as you learn.</p>}
          {groups.map(({ category, count, value }) => (
            <div className="bar" key={category}>
              <div>{category} ({count}) <strong>{value}%</strong></div>
              <progress aria-label={category} max="100" value={value} />
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
