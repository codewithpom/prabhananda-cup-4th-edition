import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { transformMatches } from '../src/utils/firebaseTransform';
import { stripUndefined, buildStats } from '../src/utils/payload';
import { computeStandings, computeTopScorers } from '../src/utils/standings';
import { assertWritable } from '../src/utils/writeGuard';

const player = { id: 'p', name: 'P One', photo: '', position: 'Forward' as const, bio: '' };
const teams = {
  a: { id: 'a', name: 'Alpha', logo: '', group: 'A', roster: [player] },
  b: { id: 'b', name: 'Beta', logo: '', group: 'A' },
};
const match = (extra: object) => ({ homeTeamId: 'a', awayTeamId: 'b', status: 'UPCOMING', date: '2026-01-01', time: '10:00', ...extra });

test('transform keeps TBD flags, name overrides and rosters', () => {
  const [m] = transformMatches({ m: match({ homeTeamTbd: true, awayTeamName: 'Winner SF1' }) }, teams);
  expect(m.homeTeamTbd).toBe(true);
  expect(m.awayTeamName).toBe('Winner SF1');
  expect(m.homeTeam.roster).toHaveLength(1);
});
test('stripUndefined removes undefined at any depth and keeps null', () => {
  expect(stripUndefined({ a: undefined, b: null, c: { d: undefined, e: 0 } })).toEqual({ b: null, c: { e: 0 } });
});
test('blank stats are not saved as zeros', () => {
  expect(buildStats({ possession: ['', ''], shots: ['', ''], fouls: ['', ''] })).toBeNull();
  expect(buildStats({ possession: ['', ''], shots: [3, ''], fouls: ['', ''] })).toEqual({ shots: [3, 0] });
});
test('standings use finished matches only, 3 points a win', () => {
  const ms = transformMatches({
    x: match({ status: 'FINISHED', homeScore: 2, awayScore: 0 }),
    y: match({ status: 'LIVE', homeScore: 0, awayScore: 5 }),
  }, teams);
  const rows = computeStandings(Object.values(teams), ms).find(g => g.group === 'A')!.rows;
  expect(rows[0]).toMatchObject({ teamId: 'a', played: 1, won: 1, points: 3, goalDifference: 2 });
  expect(rows[1]).toMatchObject({ teamId: 'b', lost: 1, points: 0 });
});
test('top scorers count goal events that name a player', () => {
  const ms = transformMatches({ x: match({ status: 'FINISHED', events: {
    1: { type: 'Goal', playerId: 'p', teamId: 'a' }, 2: { type: 'Goal', playerId: 'p', teamId: 'a' }, 3: { type: 'Goal', teamId: 'b' },
  } }) }, teams);
  expect(computeTopScorers(Object.values(teams), ms)).toEqual([{ playerId: 'p', name: 'P One', teamId: 'a', teamName: 'Alpha', goals: 2 }]);
});
test('writes are refused in demo mode', () => {
  expect(() => assertWritable(true)).toThrow(/demo/i);
  expect(() => assertWritable(false)).not.toThrow();
});

const read = (f: string) => fs.readFileSync(f, 'utf8');
const sources = (dir: string): string => fs.readdirSync(dir, { withFileTypes: true })
  .map(e => e.isDirectory() ? sources(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? read(`${dir}/${e.name}`) : '').join('\n');

test('no invented content or dead code remains', () => {
  const ui = sources('src/components');
  for (const s of ['Stunning exhibition', 'Prep-work is currently', 'defaultStats', 'Narendrapur STDM', 'P. K. Bandyopadhyay', 'KOLKATA ATHLETICS', 'admin123', 'Page Center', 'Deep Analysis', 'click to view page', 'images.unsplash.com'])
    expect(ui, s).not.toContain(s);
  expect(sources('src'), 'rickroll').not.toContain('dQw4w9WgXcQ');
  expect(fs.existsSync('src/components/AdminPanel.tsx')).toBe(false);
});
test('real data is never replaced by sample data', () => {
  expect(read('src/AppContext.tsx')).not.toMatch(/setFirebase\w+\((TEAMS|FIXTURES|SPONSORS)\)|:\s*(TEAMS|FIXTURES|SPONSORS)\)/);
});
test('retired Gemini model is gone', () => {
  expect(read('src/services/gemini.ts')).not.toContain('gemini-2.0');
});

test('a team that is not decided or no longer exists shows as TBD', () => {
  const [m] = transformMatches({ m: match({ homeTeamId: 'tbd', awayTeamId: 'deleted' }) }, teams);
  expect([m.homeTeam.name, m.awayTeam.name]).toEqual(['TBD', 'TBD']);
});
