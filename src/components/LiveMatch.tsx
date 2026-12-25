import { useState } from 'react';
import { useAppContext } from '../AppContext';
import type { PlayEvent, Team } from '../types';
import { formatDate } from './Fixtures';
import Button from './ui/Button';
import SectionHeading from './ui/SectionHeading';
import StatusBadge from './ui/StatusBadge';
import { isAwaitingResult } from '../utils/kickoff';
import TeamCrest from './ui/TeamCrest';

const HEADINGS = { LIVE: 'Live now', UPCOMING: 'Next match', FINISHED: 'Latest result' };

const EVENT_TONES: Record<PlayEvent['type'], string> = {
  Goal: 'border-accent text-accent',
  'Yellow Card': 'border-accent text-text',
  'Red Card': 'border-danger text-danger',
  Substitution: 'border-line text-muted',
  Commentary: 'border-line text-muted',
};

function Side({ team }: { team: Team }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 text-center">
      <TeamCrest name={team.name} logo={team.logo} size="lg" />
      <p className="w-full font-display text-xs font-semibold min-[360px]:text-sm [overflow-wrap:anywhere] sm:text-lg">{team.name}</p>
    </div>
  );
}

export default function LiveMatch() {
  const { fixtures } = useAppContext();
  const [streamId, setStreamId] = useState<string | null>(null);
  // fixtures arrive in chronological order
  const match = fixtures.find(m => m.status === 'LIVE')
    ?? fixtures.find(m => m.status === 'UPCOMING' && !isAwaitingResult(m))
    ?? [...fixtures].reverse().find(m => m.status === 'FINISHED');

  if (!match) {
    return (
      <section id="live" className="border-y border-line py-12 sm:py-20">
        <div className="mx-auto max-w-7xl page-x">
          <SectionHeading title="Match centre" />
          <p className="text-sm text-muted">{fixtures.length ? 'No live or upcoming match right now.' : 'No matches have been published yet.'}</p>
        </div>
      </section>
    );
  }

  const { homeTeam, awayTeam, events = [] } = match;
  const group = homeTeam.group && homeTeam.group === awayTeam.group ? `Group ${homeTeam.group}` : '';
  const details = [formatDate(match.date), match.time && `${match.time} IST`, group].filter(Boolean).join(' · ');

  return (
    <section id="live" className="border-y border-line py-12 sm:py-20">
      <div className="mx-auto max-w-7xl page-x">
        <SectionHeading title={HEADINGS[match.status]} description={details} action={<StatusBadge status={match.status} />} />

        <div className={`grid gap-4 ${match.streamUrl ? 'lg:grid-cols-[1fr_24rem]' : 'mx-auto max-w-2xl'}`}>
          {match.streamUrl && (
            <div className="flex aspect-video min-w-0 items-center justify-center self-start overflow-hidden rounded-lg border border-line bg-raised">
              {streamId === match.id ? (
                <iframe
                  src={match.streamUrl}
                  title={`Stream: ${homeTeam.name} v ${awayTeam.name}`}
                  className="size-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <Button onClick={() => setStreamId(match.id)}>Watch stream</Button>
              )}
            </div>
          )}

          <div className="min-w-0 rounded-lg border border-line bg-raised p-4 sm:p-6">
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 min-[360px]:gap-3">
              <Side team={homeTeam} />
              {match.status === 'UPCOMING' ? (
                <span className="text-sm text-muted">vs</span>
              ) : (
                <p className="whitespace-nowrap font-mono text-xl min-[360px]:text-2xl font-bold tabular-nums sm:text-4xl">
                  {match.homeScore ?? '–'} : {match.awayScore ?? '–'}
                </p>
              )}
              <Side team={awayTeam} />
            </div>

            <div className="mt-6 border-t border-line pt-4">
              <h3 className="mb-3 font-display text-base font-semibold">Play by play</h3>
              {events.length > 0 ? (
                <ul className="space-y-3">
                  {events.slice(-6).map(event => (
                    <li key={event.id} className="flex gap-3">
                      <span className="w-10 shrink-0 font-mono text-xs tabular-nums text-muted">{event.time}</span>
                      <div className="min-w-0 flex-1 break-words">
                        <span className={`inline-block rounded border px-1.5 text-xs font-semibold ${EVENT_TONES[event.type] ?? 'border-line text-muted'}`}>
                          {event.type}
                        </span>
                        <p className="mt-1 text-sm">{event.description}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">No match events recorded.</p>
              )}
              <a
                href={`#/match/${match.id}`}
                className="mt-4 flex min-h-11 items-center justify-center rounded-md border border-line px-4 text-sm font-semibold transition hover:border-muted"
              >
                Match details
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
