import { useState } from 'react';
import { useAppContext } from '../AppContext';
import { formatDate } from './Fixtures';
import Button from './ui/Button';
import SectionHeading from './ui/SectionHeading';
import TeamCrest from './ui/TeamCrest';

export default function MatchHighlights() {
  const { fixtures } = useAppContext();
  const [playingId, setPlayingId] = useState<string | null>(null);
  // latest first; only matches with something to show
  const matches = fixtures
    .filter(m => m.status === 'FINISHED' && (m.highlightsUrl || m.aiCommentary?.trim()))
    .reverse();

  return (
    <section id="highlights" className="border-t border-line py-12 sm:py-20">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-8">
        <SectionHeading title="Match highlights" />
        {matches.length === 0 && <p className="text-sm text-muted">No highlights or match summaries have been published yet.</p>}

        <div className="grid gap-4 md:grid-cols-2">
          {matches.map(match => {
            const { homeTeam, awayTeam } = match;
            const title = `${homeTeam.name} v ${awayTeam.name}`;
            return (
              <article key={match.id} className="flex min-w-0 flex-col gap-3 rounded-lg border border-line bg-raised p-4">
                {playingId === match.id && match.highlightsUrl && (
                  <iframe
                    src={match.highlightsUrl}
                    title={`Highlights: ${title}`}
                    className="aspect-video w-full rounded-md border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                )}
                <p className="font-mono text-xs tabular-nums text-muted">{formatDate(match.date)}</p>
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="flex shrink-0 gap-1">
                    <TeamCrest name={homeTeam.name} logo={homeTeam.logo} size="sm" />
                    <TeamCrest name={awayTeam.name} logo={awayTeam.logo} size="sm" />
                  </span>
                  <h3 className="min-w-0 flex-1 break-words font-display text-base font-semibold sm:text-lg">{title}</h3>
                  <p className="whitespace-nowrap font-mono text-xl font-bold tabular-nums">
                    {match.homeScore ?? '–'} : {match.awayScore ?? '–'}
                  </p>
                </div>
                {match.aiCommentary?.trim() && <p className="break-words text-sm text-muted">{match.aiCommentary}</p>}
                <div className="mt-auto flex flex-wrap gap-2">
                  {match.highlightsUrl && (
                    <Button onClick={() => setPlayingId(playingId === match.id ? null : match.id)}>
                      {playingId === match.id ? 'Close video' : 'Watch highlights'}
                    </Button>
                  )}
                  <a
                    href={`#/match/${match.id}`}
                    className="inline-flex min-h-11 items-center justify-center rounded-md border border-line px-4 text-sm font-semibold transition hover:border-muted"
                  >
                    Match details
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
