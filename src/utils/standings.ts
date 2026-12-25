import type { Match, Team } from '../types';

export interface StandingRow {
  teamId: string;
  name: string;
  logo: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export interface GroupStanding {
  group: string;
  rows: StandingRow[];
}

export interface TopScorer {
  playerId: string;
  name: string;
  teamId: string;
  teamName: string;
  goals: number;
}

export function computeStandings(teams: Team[], matches: Match[]): GroupStanding[] {
  const rows = new Map<string, StandingRow>();
  const groupOf = new Map<string, string>();
  for (const t of teams) {
    groupOf.set(t.id, t.group);
    rows.set(t.id, {
      teamId: t.id, name: t.name, logo: t.logo,
      played: 0, won: 0, drawn: 0, lost: 0,
      goalsFor: 0, goalsAgainst: 0, goalDifference: 0, points: 0,
    });
  }

  const record = (row: StandingRow, scored: number, conceded: number) => {
    row.played += 1;
    row.goalsFor += scored;
    row.goalsAgainst += conceded;
    row.goalDifference = row.goalsFor - row.goalsAgainst;
    if (scored > conceded) { row.won += 1; row.points += 3; }
    else if (scored === conceded) { row.drawn += 1; row.points += 1; }
    else row.lost += 1;
  };

  for (const m of matches) {
    if (m.status !== 'FINISHED' || m.homeScore == null || m.awayScore == null) continue;
    if (m.homeTeamTbd || m.awayTeamTbd) continue;
    const home = rows.get(m.homeTeam.id);
    const away = rows.get(m.awayTeam.id);
    // Teams from different groups only meet in knockouts.
    if (!home || !away || groupOf.get(home.teamId) !== groupOf.get(away.teamId)) continue;
    record(home, m.homeScore, m.awayScore);
    record(away, m.awayScore, m.homeScore);
  }

  const groups = [...new Set(teams.map((t) => t.group))].sort((a, b) => a.localeCompare(b));
  return groups.map((group) => ({
    group,
    rows: [...rows.values()]
      .filter((r) => groupOf.get(r.teamId) === group)
      .sort((a, b) =>
        b.points - a.points ||
        b.goalDifference - a.goalDifference ||
        b.goalsFor - a.goalsFor ||
        a.name.localeCompare(b.name)),
  }));
}

export function computeTopScorers(teams: Team[], matches: Match[]): TopScorer[] {
  const players = new Map<string, Omit<TopScorer, 'goals'>>();
  for (const t of teams) {
    for (const p of t.roster ?? []) {
      // Player ids are only unique within a team.
      players.set(`${t.id}/${p.id}`, { playerId: p.id, name: p.name, teamId: t.id, teamName: t.name });
    }
  }

  const scorers = new Map<string, TopScorer>();
  for (const m of matches) {
    if (m.status === 'UPCOMING') continue;
    for (const ev of m.events ?? []) {
      if (ev.type !== 'Goal' || !ev.playerId) continue;
      // Without a teamId, look for the player in the two sides of this match.
      const teamIds = ev.teamId ? [ev.teamId] : [m.homeTeam.id, m.awayTeam.id];
      const key = teamIds.map((id) => `${id}/${ev.playerId}`).find((k) => players.has(k));
      if (!key) continue;
      const scorer = scorers.get(key) ?? { ...players.get(key)!, goals: 0 };
      scorer.goals += 1;
      scorers.set(key, scorer);
    }
  }

  return [...scorers.values()].sort((a, b) => b.goals - a.goals || a.name.localeCompare(b.name));
}
