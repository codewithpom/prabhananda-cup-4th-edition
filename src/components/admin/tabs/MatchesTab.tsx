import React, { useState } from 'react';
import { Trash2, Pencil, Plus, Minus, X, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { useAppContext } from '../../../AppContext';
import { Match, PlayEvent, Team } from '../../../types';
import { generateMatchCommentary } from '../../../services/gemini';
import { buildStats } from '../../../utils/payload';
import Button from '../../ui/Button';
import Field from '../../ui/Field';
import SectionHeading from '../../ui/SectionHeading';
import StatusBadge from '../../ui/StatusBadge';
import { CARD, ErrorBanner, useSaver } from '../shared';
import { formatDate } from '../../Fixtures';

const EMPTY_EVENT: Omit<PlayEvent, 'id'> = {
  time: '',
  type: 'Goal',
  description: '',
};

const EMPTY_MATCH = {
  homeTeamId: '',
  awayTeamId: '',
  date: '',
  time: '',
  status: 'UPCOMING' as Match['status'],
  homeScore: null as number | null,
  awayScore: null as number | null,
  streamUrl: '',
  highlightsUrl: '',
};

const STATUSES: Match['status'][] = ['UPCOMING', 'LIVE', 'FINISHED'];
const EVENT_TYPES: PlayEvent['type'][] = ['Goal', 'Yellow Card', 'Red Card', 'Substitution', 'Commentary'];
const STATS = [
  { key: 'possession', label: 'possession %', max: 100 },
  { key: 'shots', label: 'shots', max: undefined },
  { key: 'fouls', label: 'fouls', max: undefined },
] as const;

type StatKey = 'possession' | 'shots' | 'fouls';
type StatPair = [number | '', number | ''];

// Unsaved edits only: a field is present once the admin has changed it.
type Draft = {
  streamUrl?: string;
  highlightsUrl?: string;
  stats?: Partial<Record<StatKey, StatPair>>;
  homeTeamName?: string;
  awayTeamName?: string;
  homeTeamTbd?: boolean;
  awayTeamTbd?: boolean;
};

type EventForm = Omit<PlayEvent, 'id'>;

/** Only goals carry a scorer; other types never add or keep a playerId. */
function toEventPayload({ teamId, playerId, ...rest }: EventForm): EventForm {
  if (rest.type !== 'Goal') return rest;
  return { ...rest, ...(teamId && { teamId }), ...(teamId && playerId && { playerId }) };
}

function EventFields({ form, sides, minuteError, descriptionError, onChange }: {
  form: EventForm;
  sides: Team[];
  minuteError?: string;
  descriptionError?: string;
  onChange: (changes: Partial<EventForm>) => void;
}) {
  const roster = sides.find(t => t.id === form.teamId)?.roster ?? [];
  return (
    <>
      <Field label="Minute" required value={form.time} placeholder="45'" error={minuteError} onChange={e => onChange({ time: e.target.value })} />
      <Field as="select" label="Event type" value={form.type} onChange={e => onChange({ type: e.target.value as PlayEvent['type'] })}>
        {EVENT_TYPES.map(type => <option key={type}>{type}</option>)}
      </Field>
      {form.type === 'Goal' && (
        <>
          <Field as="select" label="Scoring team (optional)" value={form.teamId ?? ''} onChange={e => onChange({ teamId: e.target.value || undefined, playerId: undefined })}>
            <option value="">Not specified</option>
            {sides.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Field>
          <Field as="select" label="Scorer (optional)" disabled={!form.teamId} value={form.playerId ?? ''} onChange={e => onChange({ playerId: e.target.value || undefined })}>
            <option value="">Not specified</option>
            {roster.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Field>
        </>
      )}
      <Field className="sm:col-span-2" label="Description" required value={form.description} error={descriptionError} onChange={e => onChange({ description: e.target.value })} />
    </>
  );
}

/** Converts youtube watch / live / youtu.be links to embed URLs; anything else is returned trimmed. */
function toEmbedUrl(value: string): string {
  const trimmed = value.trim();
  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^(www|m)\./, '');
    let id: string | null | undefined;
    if (host === 'youtu.be') id = url.pathname.split('/')[1];
    else if (host === 'youtube.com') {
      id = url.pathname === '/watch' ? url.searchParams.get('v') : /^\/live\/([^/]+)/.exec(url.pathname)?.[1];
    }
    return id ? `https://www.youtube.com/embed/${id}` : trimmed;
  } catch {
    return trimmed;
  }
}

export default function MatchesTab() {
  const { fixtures, teams, updateMatch, addMatch, deleteMatch, addEvent, updateEvent, deleteEvent } = useAppContext();
  const [expandedMatchId, setExpandedMatchId] = useState<string | null>(null);
  const [eventForms, setEventForms] = useState<Record<string, Omit<PlayEvent, 'id'>>>({});
  const [editingEvent, setEditingEvent] = useState<{ matchId: string; id: string; form: EventForm } | null>(null);
  const [showAddMatch, setShowAddMatch] = useState(false);
  const [addForm, setAddForm] = useState(EMPTY_MATCH);
  const [aiState, setAiState] = useState<Record<string, { loading: boolean; result: string; saved: boolean }>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [scoreDrafts, setScoreDrafts] = useState<Record<string, string>>({});
  const [tried, setTried] = useState<string | null>(null); // which form was submitted incomplete
  const { error, setError, attempt } = useSaver();

  const editDraft = (matchId: string, changes: Draft) =>
    setDrafts(prev => ({ ...prev, [matchId]: { ...prev[matchId], ...changes } }));

  const discardDraft = (matchId: string) =>
    setDrafts(prev => {
      const { [matchId]: _discarded, ...others } = prev;
      return others;
    });

  const statPair = (match: Match, key: StatKey): StatPair =>
    drafts[match.id]?.stats?.[key] ?? match.stats?.[key] ?? ['', ''];

  const editStat = (match: Match, key: StatKey, side: 0 | 1, value: string) => {
    const pair: StatPair = [...statPair(match, key)];
    pair[side] = value === '' ? '' : Number(value);
    editDraft(match.id, { stats: { ...drafts[match.id]?.stats, [key]: pair } });
  };

  const handleSaveMatchDetails = async (match: Match) => {
    const form = drafts[match.id];
    if (!form) return;
    const updates: Record<string, unknown> = {};
    if (form.streamUrl !== undefined) updates.streamUrl = toEmbedUrl(form.streamUrl) || null;
    if (form.highlightsUrl !== undefined) updates.highlightsUrl = toEmbedUrl(form.highlightsUrl) || null;
    if (form.homeTeamName !== undefined) updates.homeTeamName = form.homeTeamName.trim() || null;
    if (form.awayTeamName !== undefined) updates.awayTeamName = form.awayTeamName.trim() || null;
    if (form.homeTeamTbd !== undefined) updates.homeTeamTbd = form.homeTeamTbd;
    if (form.awayTeamTbd !== undefined) updates.awayTeamTbd = form.awayTeamTbd;
    if (form.stats) {
      updates.stats = buildStats({
        possession: statPair(match, 'possession'),
        shots: statPair(match, 'shots'),
        fouls: statPair(match, 'fouls'),
      });
    }
    setSavingId(match.id);
    // On failure the draft is kept so the admin can retry.
    if (await attempt('match details', () => updateMatch(match.id, updates as Partial<Match>))) {
      discardDraft(match.id);
    }
    setSavingId(null);
  };

  const clearScoreDraft = (key: string) =>
    setScoreDrafts(prev => {
      const { [key]: _discarded, ...others } = prev;
      return others;
    });

  const commitScore = async (match: Match, field: 'homeScore' | 'awayScore') => {
    const key = `${match.id}:${field}`;
    const value = scoreDrafts[key];
    if (value === undefined) return;
    const num = value === '' ? null : Math.max(0, parseInt(value, 10) || 0);
    if (num !== match[field]) {
      await attempt('the score', () => updateMatch(match.id, { [field]: num }));
    }
    clearScoreDraft(key);
  };

  const handleStatusChange = async (matchId: string, status: Match['status']) => {
    await attempt('the status', () => updateMatch(matchId, { status }));
  };

  const handleQuickScore = async (matchId: string, team: 'home' | 'away', delta: number) => {
    const match = fixtures.find(item => item.id === matchId);
    if (!match) return;
    const field = team === 'home' ? 'homeScore' : 'awayScore';
    const next = Math.max(0, (match[field] ?? 0) + delta);
    clearScoreDraft(`${matchId}:${field}`);
    await attempt('the score', () => updateMatch(matchId, { [field]: next }));
  };

  const handleQuickEvent = (matchId: string, type: PlayEvent['type']) => {
    setEventForms(prev => ({
      ...prev,
      [matchId]: {
        ...(prev[matchId] || EMPTY_EVENT),
        type,
        description: prev[matchId]?.description || `${type} added quickly`,
      },
    }));
  };

  const handleAddEvent = async (matchId: string, e: React.FormEvent) => {
    e.preventDefault();
    const form = eventForms[matchId] || EMPTY_EVENT;
    if (!form.time || !form.description) return setTried(matchId);
    setTried(null);
    if (await attempt('the event', () => addEvent(matchId, toEventPayload(form)))) {
      setEventForms(prev => ({ ...prev, [matchId]: EMPTY_EVENT }));
    }
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;
    const { matchId, id, form } = editingEvent;
    if (!form.time || !form.description) return setTried('event-edit');
    setTried(null);
    const updates: Record<string, unknown> = { ...toEventPayload(form) };
    // null clears what was stored before; other types keep their teamId.
    updates.playerId ??= null;
    if (form.type === 'Goal') updates.teamId ??= null;
    if (await attempt('the event', () => updateEvent(matchId, id, updates))) setEditingEvent(null);
  };

  const handleDeleteEvent = async (matchId: string, event: PlayEvent) => {
    if (!confirm(`Delete the ${event.type} event at ${event.time}? This cannot be undone.`)) return;
    if (await attempt('the deletion', () => deleteEvent(matchId, event.id))) {
      setEditingEvent(current => (current?.matchId === matchId && current.id === event.id ? null : current));
    }
  };

  const handleGenerateAI = async (match: Match) => {
    setError(null);
    setAiState(prev => ({ ...prev, [match.id]: { loading: true, result: '', saved: false } }));
    let result = '';
    try {
      result = await generateMatchCommentary(match);
    } catch (err) {
      setError(`AI commentary failed: ${err instanceof Error ? err.message : String(err)}`);
    }
    setAiState(prev => ({ ...prev, [match.id]: { loading: false, result, saved: false } }));
  };

  const handleSaveAI = async (match: Match) => {
    const commentary = aiState[match.id]?.result;
    if (!commentary) return;
    setSavingId(match.id);
    if (await attempt('the commentary', () => updateMatch(match.id, { aiCommentary: commentary }))) {
      setAiState(prev => ({ ...prev, [match.id]: { ...prev[match.id], saved: true } }));
    }
    setSavingId(null);
  };

  const handleAddMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.homeTeamId || !addForm.awayTeamId || !addForm.date || !addForm.time) return setTried('add');
    setTried(null);
    const { streamUrl, highlightsUrl, ...fixture } = addForm;
    const added = await attempt('the new match', () => addMatch({
      ...fixture,
      ...(streamUrl.trim() && { streamUrl: toEmbedUrl(streamUrl) }),
      ...(highlightsUrl.trim() && { highlightsUrl: toEmbedUrl(highlightsUrl) }),
    }));
    if (!added) return;
    setAddForm(EMPTY_MATCH);
    setShowAddMatch(false);
  };

  const handleDeleteMatch = async (matchId: string) => {
    if (!confirm('Delete this match? This cannot be undone.')) return;
    setDeletingId(matchId);
    await attempt('the deletion', () => deleteMatch(matchId));
    setDeletingId(null);
  };

  const missing = (form: string, value: string, what: string) =>
    tried === form && !value ? `${what} is required` : undefined;

  return (
    <div className="min-w-0">
      <SectionHeading
        as="h3"
        title="Fixtures and scores"
        action={
          <Button variant="secondary" onClick={() => { setShowAddMatch(!showAddMatch); setTried(null); }}>
            {showAddMatch ? <X aria-hidden="true" size={16} /> : <Plus aria-hidden="true" size={16} />}
            {showAddMatch ? 'Cancel' : 'Add match'}
          </Button>
        }
      />
      <ErrorBanner error={error} />

      {showAddMatch && (
        <form onSubmit={handleAddMatch} onInvalid={() => setTried('add')} className={`${CARD} mb-6 space-y-4`}>
          <h4 className="font-display font-semibold">New fixture</h4>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(['home', 'away'] as const).map(side => {
              const key = `${side}TeamId` as const;
              const label = side === 'home' ? 'Home team' : 'Away team';
              return (
                <Field key={side} as="select" label={label} required value={addForm[key]} error={missing('add', addForm[key], label)} onChange={e => setAddForm(f => ({ ...f, [key]: e.target.value }))}>
                  <option value="">Select team...</option>
                  {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </Field>
              );
            })}
            <Field label="Date" type="date" required value={addForm.date} error={missing('add', addForm.date, 'Date')} onChange={e => setAddForm(f => ({ ...f, date: e.target.value }))} />
            <Field label="Time" type="time" required value={addForm.time} error={missing('add', addForm.time, 'Time')} onChange={e => setAddForm(f => ({ ...f, time: e.target.value }))} />
            <Field as="select" label="Status" value={addForm.status} onChange={e => setAddForm(f => ({ ...f, status: e.target.value as Match['status'] }))}>
              {STATUSES.map(v => <option key={v} value={v}>{v}</option>)}
            </Field>
            <Field label="Stream URL (optional)" type="url" value={addForm.streamUrl} onChange={e => setAddForm(f => ({ ...f, streamUrl: e.target.value }))} />
            <Field label="Highlights URL (optional)" type="url" value={addForm.highlightsUrl} onChange={e => setAddForm(f => ({ ...f, highlightsUrl: e.target.value }))} />
          </div>
          <Button type="submit">Create fixture</Button>
        </form>
      )}

      <div className="space-y-4">
        {fixtures.map(match => {
          const isExpanded = expandedMatchId === match.id;
          const eventForm = eventForms[match.id] || EMPTY_EVENT;
          const editEvent = (changes: Partial<PlayEvent>) =>
            setEventForms(prev => ({ ...prev, [match.id]: { ...eventForm, ...changes } }));
          const ai = aiState[match.id];
          const draft = drafts[match.id];
          const headerDirty = draft && [draft.homeTeamName, draft.awayTeamName, draft.homeTeamTbd, draft.awayTeamTbd].some(v => v !== undefined);
          const sides = (['home', 'away'] as const).map(side => ({
            side,
            label: side === 'home' ? 'Home' : 'Away',
            name: teams.find(t => t.id === match[`${side}Team`].id)?.name ?? match[`${side}Team`].name,
          }));
          const title = `${sides[0].name} v ${sides[1].name}`;
          const eventTeams = (['home', 'away'] as const).map(side => {
            const team = match[`${side}Team`];
            return teams.find(t => t.id === team.id) ?? team;
          });

          return (
            <div key={match.id} className={`${CARD} space-y-4`}>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={match.status} />
                <span className="font-mono text-sm tabular-nums text-muted">{formatDate(match.date)}</span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {sides.map(({ side, label, name }) => {
                  const scoreKey = `${match.id}:${side}Score`;
                  const score = match[`${side}Score`];
                  return (
                    <div key={side} className="min-w-0 space-y-2 rounded-md border border-line p-3">
                      <h4 className="break-words font-display font-semibold">{name}</h4>
                      <div className="flex items-center gap-2">
                        <Button variant="secondary" aria-label={`Remove goal, ${name}`} onClick={() => handleQuickScore(match.id, side, -1)}>
                          <Minus aria-hidden="true" size={16} />
                        </Button>
                        <input
                          type="number"
                          min="0"
                          aria-label={`${label} score, ${title}`}
                          className="min-h-11 w-20 min-w-0 rounded-md border border-muted/60 bg-surface text-center font-mono text-2xl tabular-nums text-text"
                          value={scoreDrafts[scoreKey] ?? score ?? ''}
                          placeholder="–"
                          onChange={e => setScoreDrafts(prev => ({ ...prev, [scoreKey]: e.target.value }))}
                          onBlur={() => commitScore(match, `${side}Score`)}
                          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                        />
                        <Button variant="secondary" aria-label={`Add goal, ${name}`} onClick={() => handleQuickScore(match.id, side, 1)}>
                          <Plus aria-hidden="true" size={16} />
                        </Button>
                      </div>
                      <Field
                        label={`${label} display name`}
                        value={draft?.[`${side}TeamName`] ?? match[`${side}TeamName`] ?? ''}
                        placeholder={name}
                        onChange={e => editDraft(match.id, { [`${side}TeamName`]: e.target.value })}
                      />
                      <label className="flex min-h-11 w-fit items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={Boolean(draft?.[`${side}TeamTbd`] ?? match[`${side}TeamTbd`])}
                          onChange={e => editDraft(match.id, { [`${side}TeamTbd`]: e.target.checked })}
                          className="size-5 accent-accent"
                        />
                        Show TBD
                      </label>
                    </div>
                  );
                })}
              </div>

              {!isExpanded && headerDirty && (
                <Button disabled={savingId === match.id} onClick={() => handleSaveMatchDetails(match)}>
                  {savingId === match.id ? 'Saving...' : 'Save details'}
                </Button>
              )}

              <Field as="select" label="Match status" value={match.status} onChange={e => handleStatusChange(match.id, e.target.value as Match['status'])}>
                {STATUSES.map(v => <option key={v} value={v}>{v}</option>)}
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => handleStatusChange(match.id, 'LIVE')}>Set Live</Button>
                <Button variant="secondary" onClick={() => handleStatusChange(match.id, 'FINISHED')}>Set Finished</Button>
                <Button variant="secondary" aria-expanded={isExpanded} onClick={() => setExpandedMatchId(isExpanded ? null : match.id)}>
                  {isExpanded ? <ChevronUp aria-hidden="true" size={16} /> : <ChevronDown aria-hidden="true" size={16} />}
                  Events and AI
                </Button>
                <Button variant="danger" className="ml-auto" aria-label={`Delete match ${title}`} disabled={deletingId === match.id} onClick={() => handleDeleteMatch(match.id)}>
                  <Trash2 aria-hidden="true" size={16} />
                </Button>
              </div>

              {isExpanded && (
                <div className="min-w-0 space-y-6 border-t border-line pt-4">
                  {match.events && match.events.length > 0 && (
                    <div>
                      <h4 className="mb-2 font-display font-semibold">Match events</h4>
                      <ul className="space-y-2">
                        {match.events.map(ev => editingEvent?.matchId === match.id && editingEvent.id === ev.id ? (
                          <li key={ev.id}>
                            <form onSubmit={handleSaveEvent} onInvalid={() => setTried('event-edit')} className="grid grid-cols-1 gap-3 rounded-md border border-line p-3 sm:grid-cols-2">
                              <EventFields
                                form={editingEvent.form}
                                sides={eventTeams}
                                minuteError={missing('event-edit', editingEvent.form.time, 'Minute')}
                                descriptionError={missing('event-edit', editingEvent.form.description, 'Description')}
                                onChange={changes => setEditingEvent(current => current && { ...current, form: { ...current.form, ...changes } })}
                              />
                              <div className="flex flex-wrap gap-2 sm:col-span-2">
                                <Button type="submit">Save event</Button>
                                <Button variant="secondary" onClick={() => setEditingEvent(null)}>Cancel edit</Button>
                              </div>
                            </form>
                          </li>
                        ) : (
                          <li key={ev.id} className="flex items-center gap-2 text-sm">
                            <div className="flex min-w-0 flex-1 flex-wrap gap-x-3">
                              <span className="font-mono tabular-nums">{ev.time}</span>
                              <span className="font-semibold">{ev.type}</span>
                              <span className="min-w-0 break-words text-muted">{ev.description}</span>
                            </div>
                            <Button variant="secondary" aria-label={`Edit event ${ev.time} ${ev.type}`} onClick={() => { const { id, ...form } = ev; setTried(null); setEditingEvent({ matchId: match.id, id, form }); }}>
                              <Pencil aria-hidden="true" size={16} />
                            </Button>
                            <Button variant="danger" aria-label={`Delete event ${ev.time} ${ev.type}`} onClick={() => handleDeleteEvent(match.id, ev)}>
                              <Trash2 aria-hidden="true" size={16} />
                            </Button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="space-y-3">
                    <h4 className="font-display font-semibold">Add event</h4>
                    <div className="flex flex-wrap gap-2">
                      {EVENT_TYPES.map(type => (
                        <Button key={type} variant="secondary" onClick={() => handleQuickEvent(match.id, type)}>{type}</Button>
                      ))}
                    </div>
                    <form onSubmit={e => handleAddEvent(match.id, e)} onInvalid={() => setTried(match.id)} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <EventFields
                        form={eventForm}
                        sides={eventTeams}
                        minuteError={missing(match.id, eventForm.time, 'Minute')}
                        descriptionError={missing(match.id, eventForm.description, 'Description')}
                        onChange={editEvent}
                      />
                      <Button type="submit" className="sm:col-span-2 sm:justify-self-start">Add event</Button>
                    </form>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-display font-semibold">AI commentary (Gemini)</h4>
                    {match.aiCommentary && !ai?.result && <p className="break-words text-sm text-muted">{match.aiCommentary}</p>}
                    <Button variant="secondary" disabled={ai?.loading} onClick={() => handleGenerateAI(match)}>
                      <Sparkles aria-hidden="true" size={16} />
                      {ai?.loading ? 'Generating...' : 'Generate AI commentary'}
                    </Button>
                    {ai?.result && (
                      <div className="space-y-3">
                        <p className="break-words text-sm">{ai.result}</p>
                        <Button disabled={savingId === match.id || ai.saved} onClick={() => handleSaveAI(match)}>
                          {ai.saved ? 'Saved to match' : savingId === match.id ? 'Saving...' : 'Save to match'}
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-display font-semibold">Stream, highlights and stats</h4>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Field label="Stream URL" type="url" value={draft?.streamUrl ?? match.streamUrl ?? ''} onChange={e => editDraft(match.id, { streamUrl: e.target.value })} />
                      <Field label="Highlights URL" type="url" value={draft?.highlightsUrl ?? match.highlightsUrl ?? ''} onChange={e => editDraft(match.id, { highlightsUrl: e.target.value })} />
                    </div>
                    {STATS.map(stat => (
                      <div key={stat.key} className="grid grid-cols-2 gap-3">
                        {sides.map(({ side, label }, i) => (
                          <Field key={side} label={`${label} ${stat.label}`} type="number" min="0" max={stat.max} value={statPair(match, stat.key)[i]} onChange={e => editStat(match, stat.key, i as 0 | 1, e.target.value)} />
                        ))}
                      </div>
                    ))}
                    <div className="flex flex-wrap gap-2">
                      <Button disabled={savingId === match.id} onClick={() => handleSaveMatchDetails(match)}>
                        {savingId === match.id ? 'Saving...' : 'Save details'}
                      </Button>
                      <Button variant="secondary" onClick={() => discardDraft(match.id)}>Reset</Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
