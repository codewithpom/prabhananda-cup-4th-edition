import type { Match } from '../types';

const MATCH_WINDOW_MS = 3 * 60 * 60 * 1000;

// Still marked UPCOMING well after kickoff: nobody has entered a result. Stored times are IST.
export const isAwaitingResult = (m: Match, now = Date.now()) =>
  m.status === 'UPCOMING' && new Date(`${m.date}T${m.time}:00+05:30`).getTime() + MATCH_WINDOW_MS < now;
