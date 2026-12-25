import { useAppContext } from '../AppContext';
import type { Match, Team } from '../types';
import SectionHeading from './ui/SectionHeading';
import StatusBadge from './ui/StatusBadge';
import { isAwaitingResult } from '../utils/kickoff';
import TeamCrest from './ui/TeamCrest';

export const formatDate = (date: string) => {
  const d = new Date(`${date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return date || 'Date to be announced';
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
};

function TeamRow({ team, score }: { team: Team; score?: number | null }) {
  return (
    <span className="flex items-center gap-3">
      <span aria-hidden="true" className="flex">
        <TeamCrest name={team.name} logo={team.logo} size="sm" />
      </span>
      <span className="min-w-0 flex-1 break-words font-display text-base font-semibold sm:text-lg">{team.name}</span>
      {score !== undefined && <span className="font-mono text-xl font-bold tabular-nums">{score ?? '–'}</span>}
    </span>
  );
}

function MatchLink({ match }: { match: Match }) {
  const played = match.status !== 'UPCOMING';
  return (
    <a
      href={`#/match/${match.id}`}
      className="block rounded-lg border border-line bg-raised p-4 transition hover:border-muted"
    >
      <span className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs tabular-nums text-muted">
          {formatDate(match.date)}
          {match.time && ` · ${match.time} IST`}
        </span>
        {!isAwaitingResult(match) && <StatusBadge status={match.status} />}
      </span>
      <span className="flex flex-col gap-2">
        <TeamRow team={match.homeTeam} score={played ? match.homeScore : undefined} />
        <span className="sr-only">versus</span>
        <TeamRow team={match.awayTeam} score={played ? match.awayScore : undefined} />
      </span>
      <span className="mt-3 block text-sm font-semibold text-accent">Match details</span>
    </a>
  );
}

export default function Fixtures() {
  const { fixtures } = useAppContext();
  // fixtures arrive in chronological order
  const groups = [
    { title: 'Live', matches: fixtures.filter(m => m.status === 'LIVE') },
    { title: 'Upcoming', matches: fixtures.filter(m => m.status === 'UPCOMING' && !isAwaitingResult(m)) },
    { title: 'Awaiting result', matches: fixtures.filter(m => isAwaitingResult(m)) },
    { title: 'Results', matches: fixtures.filter(m => m.status === 'FINISHED').reverse() },
  ].filter(g => g.matches.length > 0);

  return (
    <section id="fixtures" className="border-t border-line py-12 sm:py-20">
      <div className="mx-auto w-full max-w-7xl page-x">
        <SectionHeading title="Fixtures and results" />
        {groups.length === 0 && <p className="text-sm text-muted">No fixtures have been published yet.</p>}
        <div className="space-y-8">
          {groups.map(group => (
            <div key={group.title}>
              <h3 className="mb-3 font-display text-xl font-semibold">{group.title}</h3>
              <ul className="grid gap-3 md:grid-cols-2">
                {group.matches.map(match => (
                  <li key={match.id} className="min-w-0">
                    <MatchLink match={match} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
