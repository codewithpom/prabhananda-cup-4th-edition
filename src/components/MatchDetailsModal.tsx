import React, { useState } from 'react';
import { Play, Share2, Sparkles, Tv } from 'lucide-react';
import { useAppContext } from '../AppContext';
import { generateMatchCommentary } from '../services/gemini';
import type { Match, PlayEvent, Team } from '../types';
import { formatDate } from './Fixtures';
import Button from './ui/Button';
import Dialog from './ui/Dialog';
import StatusBadge from './ui/StatusBadge';
import TeamCrest from './ui/TeamCrest';

const TABS = [
  { id: 'coverage', label: 'Coverage' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'stats', label: 'Stats' },
  { id: 'lineups', label: 'Lineups' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const EVENT_TONE: Record<PlayEvent['type'], string> = {
  Goal: 'bg-accent text-surface border-accent',
  'Yellow Card': 'border-accent text-accent',
  'Red Card': 'border-danger text-danger',
  Substitution: 'border-line text-text',
  Commentary: 'border-line text-muted',
};

export default function MatchDetailsModal() {
  const { fixtures, selectedMatchId, setSelectedMatchId } = useAppContext();
  const match = fixtures.find(m => m.id === selectedMatchId);
  const close = () => setSelectedMatchId(null);

  if (!match) {
    return (
      <Dialog open title="Match details" onClose={close}>
        <p className="text-muted">Match not found.</p>
      </Dialog>
    );
  }
  // Keyed so tab, player and commentary state reset when the link changes match.
  return <MatchView key={match.id} match={match} onClose={close} />;
}

function MatchView({ match, onClose }: { key?: string; match: Match; onClose: () => void }) {
  const { adminUser, updateMatch, tournamentMeta, venueInfo } = useAppContext();
  const [activeTab, setActiveTab] = useState<TabId>('coverage');
  const [playVideo, setPlayVideo] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPreview, setAiPreview] = useState('');
  const [aiError, setAiError] = useState('');
  const [shareNote, setShareNote] = useState('');

  const isLive = match.status === 'LIVE';
  const isUpcoming = match.status === 'UPCOMING';
  const isFinished = match.status === 'FINISHED';

  const handleShare = async () => {
    const url = window.location.href;
    setShareNote('');
    try {
      if (navigator.share) {
        await navigator.share({ title: `${match.homeTeam.name} vs ${match.awayTeam.name}`, url });
      } else {
        await navigator.clipboard.writeText(url);
        setShareNote('Link copied');
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') setShareNote(`Copy this link: ${url}`);
    }
  };

  const handleGenerateAI = async () => {
    setAiLoading(true);
    setAiError('');
    try {
      setAiPreview(await generateMatchCommentary(match));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Could not generate commentary');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveAI = async () => {
    if (!aiPreview) return;
    setAiError('');
    try {
      await updateMatch(match.id, { aiCommentary: aiPreview });
      setAiPreview('');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Could not save commentary');
    }
  };

  // Arrow keys move between tabs.
  const onTabKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (TABS.findIndex(t => t.id === activeTab) + step + TABS.length) % TABS.length;
    setActiveTab(TABS[next].id);
    e.currentTarget.querySelectorAll('button')[next].focus();
  };

  const videoUrl = isFinished ? match.highlightsUrl : isLive ? match.streamUrl : undefined;
  const { possession, shots, fouls } = match.stats ?? {};
  const statRows = [
    { label: 'Possession', pair: possession, unit: '%' },
    { label: 'Total shots', pair: shots, unit: '' },
    { label: 'Fouls conceded', pair: fouls, unit: '' },
  ].flatMap(({ label, pair, unit }) => (pair ? [{ label, pair, unit }] : []));
  const details = [
    { label: 'Date', value: match.date ? formatDate(match.date) : '' },
    { label: 'Kick-off', value: match.time ? `${match.time} IST` : '' },
    { label: 'Venue', value: venueInfo.name },
  ].filter(d => d.value);
  const credits = [
    { label: 'Referee', value: tournamentMeta.referee?.trim() },
    { label: 'Audio language', value: tournamentMeta.audioLanguage?.trim() },
    { label: 'Official partner', value: tournamentMeta.officialPartner?.trim() },
  ].filter(c => c.value);

  return (
    <Dialog
      open
      title="Match details"
      onClose={onClose}
      className="sm:max-w-3xl"
      footer={
        <>
          <p role="status" className="min-w-0 flex-1 self-center break-all text-sm text-muted">{shareNote}</p>
          <Button variant="secondary" onClick={handleShare}>
            <Share2 aria-hidden="true" size={18} />
            Share
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-col items-center gap-3">
          <StatusBadge status={match.status} />
          <div className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2">
            <TeamColumn team={match.homeTeam} />
            <div className="flex h-16 items-center">
              {isUpcoming ? (
                <span className="text-sm text-muted">vs</span>
              ) : (
                <p className="whitespace-nowrap font-mono text-2xl font-bold tabular-nums xs:text-3xl">
                  {match.homeScore ?? '-'}
                  <span className="px-1.5 text-muted">:</span>
                  {match.awayScore ?? '-'}
                </p>
              )}
            </div>
            <TeamColumn team={match.awayTeam} />
          </div>
        </div>

        <dl className="divide-y divide-line rounded-lg border border-line text-sm">
          {details.map(d => (
            <div key={d.label} className="flex justify-between gap-4 px-3 py-2">
              <dt className="shrink-0 text-muted">{d.label}</dt>
              <dd className="min-w-0 break-words text-right">{d.value}</dd>
            </div>
          ))}
        </dl>

        <div role="tablist" aria-label="Match sections" onKeyDown={onTabKey} className="grid grid-cols-4 border-b border-line">
          {TABS.map(t => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`match-tab-${t.id}`}
              aria-selected={activeTab === t.id}
              aria-controls="match-tabpanel"
              tabIndex={activeTab === t.id ? 0 : -1}
              onClick={() => setActiveTab(t.id)}
              className={`min-h-11 min-w-11 cursor-pointer border-b-2 px-1 text-xs font-semibold xs:text-sm ${activeTab === t.id ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-text'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div role="tabpanel" id="match-tabpanel" aria-labelledby={`match-tab-${activeTab}`} tabIndex={0} className="min-h-48 space-y-4">
          {activeTab === 'coverage' && (
            <>
              {videoUrl && playVideo ? (
                <iframe
                  src={videoUrl}
                  title={isLive ? 'Live stream' : 'Match highlights'}
                  className="aspect-video w-full rounded-lg border border-line"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : videoUrl ? (
                <Button className="w-full" onClick={() => setPlayVideo(true)}>
                  {isLive ? <Tv aria-hidden="true" size={18} /> : <Play aria-hidden="true" size={18} />}
                  {isLive ? 'Play live stream' : 'Play highlights'}
                </Button>
              ) : (
                !isUpcoming && <p className="text-sm text-muted">{isLive ? 'Live stream not available' : 'Highlights not available'}</p>
              )}

              <section className="space-y-2">
                <h3 className="font-display text-base font-semibold">Summary</h3>
                <p className={`text-sm ${match.aiCommentary ? '' : 'text-muted'}`}>{match.aiCommentary || 'No summary yet.'}</p>
                {adminUser && (
                  <div className="space-y-3">
                    <Button variant="secondary" onClick={handleGenerateAI} disabled={aiLoading}>
                      <Sparkles aria-hidden="true" size={18} />
                      {aiLoading ? 'Generating...' : 'Generate AI commentary'}
                    </Button>
                    {aiError && <p role="alert" className="text-sm text-danger">{aiError}</p>}
                    {aiPreview && (
                      <div className="space-y-2">
                        <p className="rounded-lg border border-line p-3 text-sm">{aiPreview}</p>
                        <Button onClick={handleSaveAI}>Save commentary</Button>
                      </div>
                    )}
                  </div>
                )}
              </section>

              {credits.length > 0 && (
                <div className="space-y-1 text-sm">
                  {credits.map(c => (
                    <p key={c.label}><span className="text-muted">{c.label}: </span>{c.value}</p>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'timeline' && (
            match.events?.length ? (
              <ol className="divide-y divide-line">
                {match.events.map(event => (
                  <li key={event.id} className="flex gap-3 py-3">
                    <span className="w-10 shrink-0 font-mono text-sm tabular-nums text-muted">{event.time}</span>
                    <div className="min-w-0 space-y-1">
                      <span className={`inline-block rounded border px-2 text-xs font-semibold ${EVENT_TONE[event.type] ?? 'border-line'}`}>{event.type}</span>
                      <p className="break-words text-sm">{event.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted">No match timeline events yet</p>
            )
          )}

          {activeTab === 'stats' && (
            statRows.length === 0 ? (
              <p className="text-sm text-muted">No stats recorded</p>
            ) : (
              <div className="space-y-4">
                {statRows.map(({ label, pair: [home, away], unit }) => (
                  <div key={label} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-mono tabular-nums">{home}{unit}</span>
                      <span className="min-w-0 text-center text-muted">{label}</span>
                      <span className="font-mono tabular-nums">{away}{unit}</span>
                    </div>
                    <div aria-hidden="true" className="flex h-2 overflow-hidden rounded-full bg-line">
                      <div className="bg-accent" style={{ width: `${(home / (home + away || 1)) * 100}%` }} />
                      <div className="bg-muted" style={{ width: `${(away / (home + away || 1)) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {activeTab === 'lineups' && (
            <div className="grid gap-5 sm:grid-cols-2">
              <Lineup team={match.homeTeam} />
              <Lineup team={match.awayTeam} />
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}

function TeamColumn({ team }: { team: Team }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 text-center">
      <TeamCrest name={team.name} logo={team.logo} size="lg" />
      <p className="w-full font-display text-sm font-semibold [overflow-wrap:anywhere] sm:text-lg">{team.name}</p>
    </div>
  );
}

function Lineup({ team }: { team: Team }) {
  return (
    <section className="min-w-0 space-y-2">
      <h3 className="break-words font-display text-base font-semibold">{team.name}</h3>
      {team.roster?.length ? (
        <ul className="divide-y divide-line">
          {team.roster.map(p => (
            <li key={p.id} className="flex items-center gap-3 py-2">
              <TeamCrest name={p.name} logo={p.photo} size="sm" />
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold">{p.name}</p>
                <p className="text-xs text-muted">{p.position}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">No lineup recorded</p>
      )}
    </section>
  );
}
