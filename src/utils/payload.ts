import type { Match } from '../types';

/** Removes undefined at any depth (Realtime Database rejects it). null is kept. */
export function stripUndefined<T>(value: T): T {
  // Array holes become null so the remaining indices do not shift.
  if (Array.isArray(value)) {
    return value.map((v) => (v === undefined ? null : stripUndefined(v))) as T;
  }
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, stripUndefined(v)]),
  ) as T;
}

type StatKey = 'possession' | 'shots' | 'fouls';
type StatInput = [number | '', number | ''];

/** Omits pairs left fully blank; returns null when every pair is blank. */
export function buildStats(
  form: Partial<Record<StatKey, StatInput>>,
): Partial<NonNullable<Match['stats']>> | null {
  const stats: Partial<NonNullable<Match['stats']>> = {};
  for (const key of ['possession', 'shots', 'fouls'] as const) {
    const [home = '', away = ''] = form[key] ?? [];
    if (home === '' && away === '') continue;
    stats[key] = [Number(home), Number(away)];
  }
  return Object.keys(stats).length ? stats : null;
}
