import { useAppContext } from '../AppContext';
import { computeStandings, computeTopScorers, type GroupStanding } from '../utils/standings';
import SectionHeading from './ui/SectionHeading';
import TeamCrest from './ui/TeamCrest';

// [abbreviation, full name, row value, hidden on phones]
const COLUMNS = [
  ['P', 'Played', 'played', false],
  ['W', 'Won', 'won', false],
  ['D', 'Drawn', 'drawn', false],
  ['L', 'Lost', 'lost', false],
  ['GF', 'Goals for', 'goalsFor', true],
  ['GA', 'Goals against', 'goalsAgainst', true],
  ['GD', 'Goal difference', 'goalDifference', false],
  ['Pts', 'Points', 'points', false],
] as const;

const cell = (hidden: boolean) => `px-1 py-3 text-center sm:px-3 xl:px-1.5 ${hidden ? 'hidden sm:table-cell' : ''}`;

// `key` is listed because the project has no React type package to supply it.
function GroupTable({ group, rows }: GroupStanding & { key?: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-line bg-raised px-2 sm:px-3">
      <table className="w-full border-collapse text-sm">
        <caption className="px-1 pt-3 text-left font-display text-lg font-semibold">
          {group ? `Group ${group}` : 'All teams'}
        </caption>
        <thead>
          <tr className="border-b border-line text-xs text-muted">
            <th scope="col" className="w-full px-1 py-3 text-left font-semibold">Team</th>
            {COLUMNS.map(([short, full, , hidden]) => (
              <th key={short} scope="col" className={`${cell(hidden)} font-semibold`}>
                <abbr title={full} aria-label={full} className="no-underline">{short}</abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.teamId} className="border-b border-line last:border-0">
              <th scope="row" className="px-1 py-3 text-left font-semibold">
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className="hidden sm:flex">
                    <TeamCrest name={row.name} logo={row.logo} size="sm" />
                  </span>
                  <span className="min-w-0 break-words">{row.name}</span>
                </span>
              </th>
              {COLUMNS.map(([short, , key, hidden]) => (
                <td key={short} className={`${cell(hidden)} font-mono tabular-nums ${key === 'points' ? 'font-bold text-accent' : ''}`}>
                  {key === 'goalDifference' && row[key] > 0 ? `+${row[key]}` : row[key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Standings() {
  const { teams, fixtures } = useAppContext();
  const all = computeStandings(teams, fixtures);
  // Once any team has a group, teams without one are left out of the tables.
  const grouped = all.filter(g => g.group);
  const groups = grouped.length ? grouped : all;
  const scorers = computeTopScorers(teams, fixtures);
  const hasResults = groups.some(g => g.rows.some(r => r.played > 0));

  return (
    <section id="standings" className="border-t border-line py-12 sm:py-20">
      <div className="mx-auto w-full max-w-7xl page-x">
        <SectionHeading title="Standings" />
        {groups.length === 0 ? (
          <p className="text-sm text-muted">No teams have been published yet.</p>
        ) : (
          <>
            {!hasResults && (
              <p className="mb-4 text-sm text-muted">No group results yet. The table fills in as matches finish.</p>
            )}
            <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
              {groups.map(g => <GroupTable key={g.group} group={g.group} rows={g.rows} />)}
            </div>
          </>
        )}

        <h3 className="mb-3 mt-10 font-display text-xl font-semibold">Top scorers</h3>
        {scorers.length === 0 ? (
          <p className="text-sm text-muted">No goalscorers have been recorded yet.</p>
        ) : (
          <ol className="max-w-3xl divide-y divide-line rounded-lg border border-line bg-raised px-4">
            {scorers.map(s => (
              <li key={`${s.teamId}/${s.playerId}`} className="flex items-center justify-between gap-4 py-3">
                <span className="min-w-0 break-words">
                  <span className="block font-semibold">{s.name}</span>
                  <span className="block text-sm text-muted">{s.teamName}</span>
                </span>
                <span className="shrink-0 text-sm text-muted">
                  <span className="font-mono text-xl font-bold tabular-nums text-text">{s.goals}</span>{' '}
                  {s.goals === 1 ? 'goal' : 'goals'}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
