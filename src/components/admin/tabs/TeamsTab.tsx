import React, { useState } from 'react';
import { Trash2, Pencil, Plus, X, ChevronDown, ChevronUp } from 'lucide-react';
import { useAppContext } from '../../../AppContext';
import { Team, Player } from '../../../types';
import Button from '../../ui/Button';
import Field from '../../ui/Field';
import SectionHeading from '../../ui/SectionHeading';
import TeamCrest from '../../ui/TeamCrest';
import { CARD, ErrorBanner, useSaver } from '../shared';

const POSITIONS: Player['position'][] = ['Forward', 'Midfielder', 'Defender', 'Goalkeeper'];
const GROUPS = ['A', 'B', 'C', 'D'];

type TeamForm = Omit<Team, 'id' | 'roster'>;

const EMPTY_TEAM: TeamForm = { name: '', logo: '', group: 'A' };
const EMPTY_PLAYER: Omit<Player, 'id'> = { name: '', photo: '', position: 'Forward', bio: '' };

export default function TeamsTab() {
  const { teams, upsertTeam, deleteTeam } = useAppContext();
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [addTeamForm, setAddTeamForm] = useState(EMPTY_TEAM);
  const [newPlayerForms, setNewPlayerForms] = useState<Record<string, Omit<Player, 'id'>>>({});
  const [editForm, setEditForm] = useState<TeamForm>(EMPTY_TEAM);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editingPlayer, setEditingPlayer] = useState<{ teamId: string; player: Player } | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [tried, setTried] = useState<string | null>(null); // which form was submitted incomplete
  const { error, attempt } = useSaver();

  const save = async (what: string, action: () => Promise<void>) => {
    setSaving(true);
    const ok = await attempt(what, action);
    setSaving(false);
    return ok;
  };

  const handleAddTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addTeamForm.name.trim()) return setTried('add');
    if (await save('the new team', () => upsertTeam({ id: `team_${Date.now()}`, ...addTeamForm, roster: [] }))) {
      setAddTeamForm(EMPTY_TEAM);
      setShowAdd(false);
      setTried(null);
    }
  };

  const handleSaveTeamEdit = async (e: React.FormEvent, team: Team) => {
    e.preventDefault();
    if (!editForm.name.trim()) return setTried('edit');
    if (await save('the team', () => upsertTeam({ ...team, ...editForm }))) setEditingTeamId(null);
  };

  const handleDeleteTeam = async (team: Team) => {
    if (!confirm(`Delete team ${team.name}? This cannot be undone.`)) return;
    setDeletingId(team.id);
    await attempt('the deletion', () => deleteTeam(team.id));
    setDeletingId(null);
  };

  const handleAddPlayer = async (e: React.FormEvent, team: Team) => {
    e.preventDefault();
    const form = newPlayerForms[team.id] || EMPTY_PLAYER;
    if (!form.name.trim()) return setTried(team.id);
    const roster = [...(team.roster || []), { id: `p_${Date.now()}`, ...form }];
    if (await save('the player', () => upsertTeam({ ...team, roster }))) {
      setNewPlayerForms(prev => ({ ...prev, [team.id]: EMPTY_PLAYER }));
      setTried(null);
    }
  };

  const handleSavePlayer = async (e: React.FormEvent, team: Team) => {
    e.preventDefault();
    if (!editingPlayer) return;
    const { player } = editingPlayer;
    if (!player.name.trim()) return setTried('player-edit');
    const roster = (team.roster || []).map(p => (p.id === player.id ? player : p));
    if (await save('the player', () => upsertTeam({ ...team, roster }))) {
      setEditingPlayer(null);
      setTried(null);
    }
  };

  const handleDeletePlayer = async (team: Team, player: Player) => {
    if (!confirm(`Delete player ${player.name}? This cannot be undone.`)) return;
    const roster = (team.roster || []).filter(p => p.id !== player.id);
    await save('the roster', () => upsertTeam({ ...team, roster }));
  };

  const teamFields = (form: TeamForm, setForm: React.Dispatch<React.SetStateAction<TeamForm>>, formId: string) => (
    <>
      <Field label="Team name" value={form.name} required error={tried === formId && !form.name.trim() ? 'Team name is required' : undefined} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
      <Field as="select" label="Group" value={form.group} onChange={e => setForm(f => ({ ...f, group: e.target.value }))}>
        {GROUPS.map(g => <option key={g} value={g}>Group {g}</option>)}
      </Field>
      <Field label="Logo URL" type="url" value={form.logo} placeholder="https://..." onChange={e => setForm(f => ({ ...f, logo: e.target.value }))} />
    </>
  );

  const playerFields = (form: Omit<Player, 'id'>, change: (changes: Partial<Player>) => void, formId: string) => (
    <>
      <Field label="Player name" value={form.name} required error={tried === formId && !form.name.trim() ? 'Player name is required' : undefined} onChange={e => change({ name: e.target.value })} />
      <Field as="select" label="Position" value={form.position} onChange={e => change({ position: e.target.value as Player['position'] })}>
        {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
      </Field>
      <Field label="Photo URL (optional)" type="url" value={form.photo} onChange={e => change({ photo: e.target.value })} />
      <Field label="Short bio (optional)" value={form.bio} onChange={e => change({ bio: e.target.value })} />
    </>
  );

  return (
    <div className="min-w-0">
      <SectionHeading
        as="h3"
        title="Teams and rosters"
        action={
          <Button variant="secondary" onClick={() => { setShowAdd(!showAdd); setTried(null); }}>
            {showAdd ? <X aria-hidden="true" size={16} /> : <Plus aria-hidden="true" size={16} />}
            {showAdd ? 'Cancel' : 'Add team'}
          </Button>
        }
      />
      <ErrorBanner error={error} />

      {showAdd && (
        <form onSubmit={handleAddTeam} onInvalid={() => setTried('add')} className={`${CARD} mb-6 space-y-4`}>
          <h4 className="font-display font-semibold">New team</h4>
          {teamFields(addTeamForm, setAddTeamForm, 'add')}
          <Button type="submit" disabled={saving}>{saving ? 'Adding...' : 'Create team'}</Button>
        </form>
      )}

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
        {teams.map(team => {
          const isExpanded = expandedTeamId === team.id;
          const playerForm = newPlayerForms[team.id] || EMPTY_PLAYER;
          const editPlayer = (changes: Partial<Player>) =>
            setNewPlayerForms(prev => ({ ...prev, [team.id]: { ...playerForm, ...changes } }));

          return (
            <div key={team.id} className={`${CARD} space-y-3`}>
              <div className="flex items-center gap-3">
                <TeamCrest name={team.name} logo={team.logo} />
                <div className="min-w-0">
                  <h4 className="break-words font-display font-semibold">{team.name}</h4>
                  <p className="text-xs text-muted">Group {team.group} · {team.roster?.length || 0} players</p>
                </div>
              </div>

              {editingTeamId === team.id ? (
                <form onSubmit={e => handleSaveTeamEdit(e, team)} onInvalid={() => setTried('edit')} className="space-y-3">
                  {teamFields(editForm, setEditForm, 'edit')}
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={saving}>Save</Button>
                    <Button variant="secondary" onClick={() => setEditingTeamId(null)}>Cancel</Button>
                  </div>
                </form>
              ) : null}

              <div className="flex flex-wrap gap-2">
                {editingTeamId !== team.id && (
                  <Button variant="secondary" className="flex-1" onClick={() => { setTried(null); setEditingTeamId(team.id); setEditForm({ name: team.name, logo: team.logo, group: team.group }); }}>
                    Edit
                  </Button>
                )}
                <Button variant="secondary" className="flex-1" aria-expanded={isExpanded} onClick={() => setExpandedTeamId(isExpanded ? null : team.id)}>
                  {isExpanded ? <ChevronUp aria-hidden="true" size={16} /> : <ChevronDown aria-hidden="true" size={16} />}
                  Roster
                </Button>
                <Button variant="danger" aria-label={`Delete ${team.name}`} disabled={deletingId === team.id} onClick={() => handleDeleteTeam(team)}>
                  <Trash2 aria-hidden="true" size={16} />
                </Button>
              </div>

              {isExpanded && (
                <div className="space-y-3 border-t border-line pt-3">
                  {(team.roster || []).map(player => editingPlayer?.teamId === team.id && editingPlayer.player.id === player.id ? (
                    <form key={player.id} onSubmit={e => handleSavePlayer(e, team)} onInvalid={() => setTried('player-edit')} className="space-y-3 rounded-md border border-line p-3">
                      {playerFields(editingPlayer.player, changes => setEditingPlayer(current => current && { ...current, player: { ...current.player, ...changes } }), 'player-edit')}
                      <div className="flex flex-wrap gap-2">
                        <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save player'}</Button>
                        <Button variant="secondary" onClick={() => setEditingPlayer(null)}>Cancel edit</Button>
                      </div>
                    </form>
                  ) : (
                    <div key={player.id} className="flex items-center gap-3">
                      {player.photo && <img src={player.photo} alt={player.name} className="size-11 shrink-0 rounded-full object-cover" />}
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-semibold">{player.name}</p>
                        <p className="text-xs text-muted">{player.position}</p>
                      </div>
                      <Button variant="secondary" aria-label={`Edit ${player.name}`} onClick={() => { setTried(null); setEditingPlayer({ teamId: team.id, player }); }}>
                        <Pencil aria-hidden="true" size={16} />
                      </Button>
                      <Button variant="danger" aria-label={`Delete ${player.name}`} disabled={saving} onClick={() => handleDeletePlayer(team, player)}>
                        <Trash2 aria-hidden="true" size={16} />
                      </Button>
                    </div>
                  ))}
                  {(team.roster || []).length === 0 && <p className="text-sm text-muted">No players added yet</p>}

                  <form onSubmit={e => handleAddPlayer(e, team)} onInvalid={() => setTried(team.id)} className="space-y-3 border-t border-line pt-3">
                    {playerFields(playerForm, editPlayer, team.id)}
                    <Button type="submit" variant="secondary" className="w-full" disabled={saving}>{saving ? 'Saving...' : 'Add to roster'}</Button>
                  </form>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {teams.length === 0 && <p className="py-16 text-center text-sm text-muted">No teams yet. Add the first team above.</p>}
    </div>
  );
}
