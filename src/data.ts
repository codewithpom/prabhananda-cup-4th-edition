import { Team, Match, Sponsor, SocialLinks } from './types';

// Generates a local SVG avatar (dark circle, yellow initials) as a data URI.
// Used for team logos, player photos and sponsor logos so no remote image is fetched.
function initials(text: string): string {
  const letters = text
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">` +
    `<circle cx="100" cy="100" r="100" fill="#111827"/>` +
    `<text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="80" font-weight="700" fill="#facc15">${letters}</text>` +
    `</svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

export const TEAMS: Team[] = [
  {
    id: '1',
    name: 'RKMV Narendrapur',
    logo: initials('RKMV Narendrapur'),
    group: 'A',
    roster: [
      { id: 'p1', name: 'Ayan Chatterjee', photo: initials('Ayan Chatterjee'), position: 'Forward', bio: 'Top scorer of the last tournament.' },
      { id: 'p2', name: 'Rohan Mitra', photo: initials('Rohan Mitra'), position: 'Midfielder', bio: 'Captain and playmaker.' },
      { id: 'p3', name: 'Sayan Das', photo: initials('Sayan Das'), position: 'Defender', bio: 'Solid at the back.' },
      { id: 'p4', name: 'Kunal Sen', photo: initials('Kunal Sen'), position: 'Goalkeeper', bio: 'Known for spectacular saves.' },
    ]
  },
  {
    id: '2',
    name: 'RKMV Deoghar',
    logo: initials('RKMV Deoghar'),
    group: 'A',
    roster: [
      { id: 'd1', name: 'Aryan Singh', photo: initials('Aryan Singh'), position: 'Forward', bio: 'Quick and agile.' },
      { id: 'd2', name: 'Vivek Kumar', photo: initials('Vivek Kumar'), position: 'Midfielder', bio: 'Excellent passing vision.' },
      { id: 'd3', name: 'Rahul Sharma', photo: initials('Rahul Sharma'), position: 'Defender', bio: 'Tough tackler.' },
    ]
  },
  { id: '3', name: 'RKM Narayanpur', logo: initials('RKM Narayanpur'), group: 'B' },
  { id: '4', name: 'Baranagore RKM', logo: initials('Baranagore RKM'), group: 'B' },
  { id: '5', name: 'Purulia RKM', logo: initials('Purulia RKM'), group: 'C' },
  { id: '6', name: 'Asansol RKM', logo: initials('Asansol RKM'), group: 'C' },
];

export const SOCIAL_LINKS: SocialLinks = {
  facebook: '',
  instagram: '',
  x: '',
};

export const FIXTURES: Match[] = [
  {
    id: 'm1',
    homeTeam: TEAMS[0],
    awayTeam: TEAMS[1],
    homeScore: 2,
    awayScore: 1,
    status: 'LIVE',
    date: '2026-05-23',
    time: '15:00',
    events: [
      { id: 'e1', time: '12\'', type: 'Goal', description: 'Ayan Chatterjee scores a screamer from 25 yards out!', teamId: '1', playerId: 'p1' },
      { id: 'e2', time: '28\'', type: 'Yellow Card', description: 'Rohan Mitra booked for a late challenge.', teamId: '1' },
      { id: 'e3', time: '45\'', type: 'Goal', description: 'Aryan Singh equalizes just before halftime.', teamId: '2', playerId: 'd1' },
      { id: 'e4', time: '68\'', type: 'Goal', description: 'Sayan Das heads in from a corner to restore the lead!', teamId: '1', playerId: 'p3' },
      { id: 'e5', time: '72\'', type: 'Commentary', description: 'Narendrapur dominating possession in the midfield.' }
    ],
    stats: {
      possession: [58, 42],
      shots: [12, 7],
      fouls: [8, 11]
    }
  },
  {
    id: 'm2',
    homeTeam: TEAMS[2],
    awayTeam: TEAMS[3],
    homeScore: null,
    awayScore: null,
    status: 'UPCOMING',
    date: '2026-05-24',
    time: '10:00',
  },
  {
    id: 'm3',
    homeTeam: TEAMS[4],
    awayTeam: TEAMS[5],
    homeScore: null,
    awayScore: null,
    status: 'UPCOMING',
    date: '2026-05-24',
    time: '14:30',
  },
  {
    id: 'm4',
    homeTeam: TEAMS[0],
    awayTeam: TEAMS[2],
    homeScore: 3,
    awayScore: 0,
    status: 'FINISHED',
    date: '2026-05-20',
    time: '16:00',
    events: [
      { id: 'e41', time: '18\'', type: 'Goal', description: 'Ayan Chatterjee scores an opening header setup by Mitra.', teamId: '1', playerId: 'p1' },
      { id: 'e42', time: '55\'', type: 'Goal', description: 'Rohan Mitra converts an elegant penalty kick.', teamId: '1', playerId: 'p2' },
      { id: 'e43', time: '82\'', type: 'Goal', description: 'Sunder Sen dashes through the defensive lines and bangs a low shot.', teamId: '1' }
    ],
    stats: {
      possession: [65, 35],
      shots: [18, 4],
      fouls: [6, 9]
    }
  },
  {
    id: 'm5',
    homeTeam: TEAMS[1],
    awayTeam: TEAMS[3],
    homeScore: 1,
    awayScore: 2,
    status: 'FINISHED',
    date: '2026-05-21',
    time: '14:30',
    events: [
      { id: 'e51', time: '8\'', type: 'Goal', description: 'Baranagore converts a speedy corner kick with a stunning volley.', teamId: '4' },
      { id: 'e52', time: '30\'', type: 'Goal', description: 'Aryan Singh levels the score with a stunning long-range drive!', teamId: '2' },
      { id: 'e53', time: '74\'', type: 'Goal', description: 'Baranagore attacker slips past the keeper to secure the victory.', teamId: '4' }
    ],
    stats: {
      possession: [45, 55],
      shots: [9, 14],
      fouls: [12, 10]
    }
  }
];

export const SPONSORS: Sponsor[] = [
  { id: 's1', name: 'EduSports India', logoUrl: initials('EduSports India'), tier: 'Title', websiteUrl: 'https://example.com/edusports' },
  { id: 's2', name: 'Kolkata Athletics', logoUrl: initials('Kolkata Athletics'), tier: 'Platinum', websiteUrl: 'https://example.com/kolkataathletics' },
  { id: 's3', name: 'Bengal Youth', logoUrl: initials('Bengal Youth'), tier: 'Gold', websiteUrl: 'https://example.com/bengalyouth' },
];
