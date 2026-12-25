import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { User } from 'firebase/auth';
import { ref, onValue } from 'firebase/database';
import { Team, Match, Sponsor, TournamentMeta, HeroContent, VenueInfo, SocialLinks } from './types';
import { subscribeToTournamentData, updateMatch as dbUpdateMatch, addMatch as dbAddMatch, deleteMatch as dbDeleteMatch, addEvent as dbAddEvent, updateEvent as dbUpdateEvent, deleteEvent as dbDeleteEvent, upsertTeam as dbUpsertTeam, deleteTeam as dbDeleteTeam, upsertSponsor as dbUpsertSponsor, deleteSponsor as dbDeleteSponsor, updateTournamentMeta as dbUpdateTournamentMeta, updateHeroContent as dbUpdateHeroContent, updateVenueInfo as dbUpdateVenueInfo, updateSocialLinks as dbUpdateSocialLinks } from './services/db';
import { signIn as authSignIn, signOut as authSignOut, onAuthChange } from './services/auth';
import { transformTeams, transformMatches, transformSponsors, transformTournamentMeta, transformHeroContent, transformVenueInfo } from './utils/firebaseTransform';
import { TEAMS, FIXTURES, SPONSORS, SOCIAL_LINKS } from './data';
import { isFirebaseConfigured, db } from './firebase';
import { assertWritable } from './utils/writeGuard';

interface AppContextType {
  teams: Team[];
  fixtures: Match[];
  sponsors: Sponsor[];
  tournamentMeta: TournamentMeta;
  heroContent: HeroContent;
  venueInfo: VenueInfo;
  socialLinks: SocialLinks;
  isLoading: boolean;
  loadError: string | null;
  selectedMatchId: string | null;
  setSelectedMatchId: (id: string | null) => void;
  adminUser: User | null;
  authError: string | null;
  useDummyData: boolean;
  setUseDummyData: (val: boolean) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateMatch: (matchId: string, updates: Partial<Match>) => Promise<void>;
  addMatch: (match: Omit<Match, 'id' | 'homeTeam' | 'awayTeam'> & { homeTeamId: string; awayTeamId: string }) => Promise<void>;
  deleteMatch: (matchId: string) => Promise<void>;
  addEvent: (matchId: string, event: Omit<import('./types').PlayEvent, 'id'>) => Promise<void>;
  updateEvent: (matchId: string, eventId: string, updates: Record<string, unknown>) => Promise<void>;
  deleteEvent: (matchId: string, eventId: string) => Promise<void>;
  upsertTeam: (team: Team) => Promise<void>;
  deleteTeam: (teamId: string) => Promise<void>;
  upsertSponsor: (sponsor: Sponsor) => Promise<void>;
  deleteSponsor: (sponsorId: string) => Promise<void>;
  updateTournamentMeta: (meta: Partial<TournamentMeta>) => Promise<void>;
  updateHeroContent: (hero: Partial<HeroContent>) => Promise<void>;
  updateVenueInfo: (venue: Partial<VenueInfo>) => Promise<void>;
  updateSocialLinks: (socialLinks: Partial<SocialLinks>) => Promise<void>;
}

export const AppContext = createContext<AppContextType | undefined>(undefined);

const DEFAULT_TOURNAMENT_META: TournamentMeta = {
  name: 'Prabhananda Cup',
  edition: '4th Edition',
  year: 2026,
  tagline: 'Under-16 State Championship',
  matchDay: '',
  startDate: '2026-05-20',
  endDate: '2026-05-28',
  officialPartner: '',
  referee: '',
  audioLanguage: '',
};

const DEFAULT_HERO_CONTENT: HeroContent = {
  titleLine1: 'PRABHA',
  titleLine2: 'NANDA',
  badgeText: 'CUP 4TH ED',
  subtitleText: 'Under-16 State Championship',
  backgroundImageUrl: '',
};

const DEFAULT_VENUE_INFO: VenueInfo = {
  name: 'Ramakrishna Mission Vidyalaya',
  address: 'Narendrapur, Kolkata, West Bengal 700103',
  mapEmbedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3686.974558237302!2d88.39655187600862!3d22.448777179579737!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a0271b80c3527df%3A0xe5ed809b02a90101!2sRamakrishna%20Mission%20Vidyalaya%2C%20Narendrapur!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin',
  stadiumLabel: 'MAIN STADIUM',
};

const DEFAULT_SOCIAL_LINKS: SocialLinks = SOCIAL_LINKS;

// The open match lives in the URL (#/match/<id>) so links and the Back button work.
function matchIdFromHash(): string | null {
  const found = window.location.hash.match(/^#\/match\/([^/?]+)/);
  if (!found) return null;
  try { return decodeURIComponent(found[1]); } catch { return found[1]; }
}

// history.state.matchDialog marks an entry that has one of our own pages behind it.
function useMatchRoute() {
  const [selectedMatchId, setId] = useState<string | null>(matchIdFromHash);
  const goingBack = useRef(false);

  useEffect(() => {
    const sync = () => {
      goingBack.current = false;
      setId(matchIdFromHash());
    };
    // hashchange only fires for in-page navigation (e.g. a match link), so Back is safe there.
    const onHashChange = () => {
      if (matchIdFromHash()) window.history.replaceState({ matchDialog: true }, '');
      sync();
    };
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  const setSelectedMatchId = (id: string | null) => {
    if (id) {
      const url = `#/match/${encodeURIComponent(id)}`;
      if (matchIdFromHash()) window.history.replaceState(window.history.state, '', url);
      else window.history.pushState({ matchDialog: true }, '', url);
    } else if (matchIdFromHash()) {
      if (window.history.state?.matchDialog) {
        if (!goingBack.current) {
          goingBack.current = true;
          window.history.back();
        }
        return; // popstate updates the state
      }
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setId(id);
  };

  return [selectedMatchId, setSelectedMatchId] as const;
}

export function AppProvider({ children }: { children: ReactNode }) {
  // Internal Firebase/static state (raw). Derived display values computed below.
  const [firebaseTeams, setFirebaseTeams] = useState<Team[]>([]);
  const [firebaseFixtures, setFirebaseFixtures] = useState<Match[]>([]);
  const [firebaseSponsors, setFirebaseSponsors] = useState<Sponsor[]>([]);
  const [tournamentMeta, setTournamentMeta] = useState<TournamentMeta>(DEFAULT_TOURNAMENT_META);
  const [heroContent, setHeroContent] = useState<HeroContent>(DEFAULT_HERO_CONTENT);
  const [venueInfo, setVenueInfo] = useState<VenueInfo>(DEFAULT_VENUE_INFO);
  const [socialLinks, setSocialLinks] = useState<SocialLinks>(DEFAULT_SOCIAL_LINKS);
  const [isLoading, setIsLoading] = useState(isFirebaseConfigured);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedMatchId, setSelectedMatchId] = useMatchRoute();
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Dummy data override — persisted across page refreshes via localStorage.
  const [useDummyData, setUseDummyDataState] = useState<boolean>(() => {
    try { return localStorage.getItem('useDummyData') === 'true'; } catch { return false; }
  });

  const setUseDummyData = (val: boolean) => {
    setUseDummyDataState(val);
    try { localStorage.setItem('useDummyData', val ? 'true' : 'false'); } catch {}
  };

  // Sample data is served only when Firebase is unconfigured or the demo toggle is on.
  const useSample = useDummyData || !isFirebaseConfigured;
  const teams = useSample ? TEAMS : firebaseTeams;
  const fixtures = useSample ? FIXTURES : firebaseFixtures;
  const sponsors = useSample ? SPONSORS : firebaseSponsors;

  useEffect(() => {
    const unsubscribeAuth = onAuthChange((user) => {
      setAdminUser(user);
    });
    return unsubscribeAuth;
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) return;

    const fail = (message: string) => {
      clearTimeout(timeout);
      setLoadError(message);
      setIsLoading(false);
    };
    const timeout = setTimeout(() => fail('Could not load tournament data. Check your connection.'), 4000);

    // Separate listener only to hear about read errors; Firebase shares the underlying subscription.
    const unsubscribeError = db
      ? onValue(ref(db, '/'), () => {}, (err) => fail(`Could not load tournament data: ${err.message}`))
      : () => {};

    const unsubscribeData = subscribeToTournamentData((rawData) => {
      clearTimeout(timeout);
      setLoadError(null);

      const teamsArray = transformTeams(rawData.teams as Record<string, unknown> | undefined);
      const teamsMap: Record<string, Team> = {};
      teamsArray.forEach(t => { teamsMap[t.id] = t; });
      const fixturesArray = transformMatches(rawData.matches as Record<string, unknown> | undefined, teamsMap);
      const sponsorsArray = transformSponsors(rawData.sponsors as Record<string, unknown> | undefined);

      setFirebaseTeams(teamsArray);
      setFirebaseFixtures(fixturesArray);
      setFirebaseSponsors(sponsorsArray);
      setTournamentMeta(transformTournamentMeta(rawData.tournament?.meta as Record<string, unknown> | undefined));
      setHeroContent(transformHeroContent(rawData.tournament?.hero as Record<string, unknown> | undefined));
      setVenueInfo(transformVenueInfo(rawData.tournament?.venue as Record<string, unknown> | undefined));
      setSocialLinks({
        facebook: (rawData.tournament?.socialLinks as Record<string, unknown> | undefined)?.facebook as string || '',
        instagram: (rawData.tournament?.socialLinks as Record<string, unknown> | undefined)?.instagram as string || '',
        x: (rawData.tournament?.socialLinks as Record<string, unknown> | undefined)?.x as string || '',
      });
      setIsLoading(false);
    });

    return () => {
      clearTimeout(timeout);
      unsubscribeData();
      unsubscribeError();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    setAuthError(null);
    try {
      await authSignIn(email, password);
    } catch (err: unknown) {
      let message = 'Login failed. Please try again.';
      if (err instanceof Error) {
        const codeMatch = err.message.match(/\(auth\/([^)]+)\)/);
        const code = codeMatch?.[1];
        if (code === 'invalid-credential' || code === 'wrong-password' || code === 'user-not-found') {
          message = 'Invalid email or password.';
        } else if (code === 'too-many-requests') {
          message = 'Too many failed attempts. Please wait and try again.';
        } else if (code === 'network-request-failed') {
          message = 'Network error — could not reach Firebase. Check your internet connection.';
        } else if (code === 'operation-not-allowed') {
          message = 'Email/Password login is not enabled. Enable it in Firebase Console → Authentication → Sign-in method.';
        } else if (code) {
          message = `Auth error: ${code}`;
        }
      }
      setAuthError(message);
      throw err;
    }
  };

  const signOut = async () => {
    await authSignOut();
  };

  const updateMatch = async (matchId: string, updates: Partial<Match>) => {
    assertWritable(useDummyData);
    const { homeTeam, awayTeam, ...rest } = updates as Record<string, unknown>;
    void homeTeam; void awayTeam;
    await dbUpdateMatch(matchId, rest);
  };

  const addMatch = async (match: Omit<Match, 'id' | 'homeTeam' | 'awayTeam'> & { homeTeamId: string; awayTeamId: string }) => {
    assertWritable(useDummyData);
    await dbAddMatch(match as Record<string, unknown>);
  };

  const deleteMatch = async (matchId: string) => {
    assertWritable(useDummyData);
    await dbDeleteMatch(matchId);
  };

  const addEvent = async (matchId: string, event: Omit<import('./types').PlayEvent, 'id'>) => {
    assertWritable(useDummyData);
    await dbAddEvent(matchId, event as Record<string, unknown>);
  };

  // null in updates clears a field (e.g. the scorer).
  const updateEvent = async (matchId: string, eventId: string, updates: Record<string, unknown>) => {
    assertWritable(useDummyData);
    await dbUpdateEvent(matchId, eventId, updates);
  };

  const deleteEvent = async (matchId: string, eventId: string) => {
    assertWritable(useDummyData);
    await dbDeleteEvent(matchId, eventId);
  };

  const upsertTeam = async (team: Team) => {
    assertWritable(useDummyData);
    const { roster, ...teamData } = team;
    const rosterMap: Record<string, unknown> = {};
    if (roster) {
      roster.forEach(p => { rosterMap[p.id] = p; });
    }
    await dbUpsertTeam({ ...teamData, roster: rosterMap } as Record<string, unknown> & { id: string });
  };

  const deleteTeam = async (teamId: string) => {
    assertWritable(useDummyData);
    await dbDeleteTeam(teamId);
  };

  const upsertSponsor = async (sponsor: Sponsor) => {
    assertWritable(useDummyData);
    await dbUpsertSponsor(sponsor as unknown as Record<string, unknown> & { id: string });
  };

  const deleteSponsor = async (sponsorId: string) => {
    assertWritable(useDummyData);
    await dbDeleteSponsor(sponsorId);
  };

  const updateTournamentMeta = async (meta: Partial<TournamentMeta>) => {
    assertWritable(useDummyData);
    await dbUpdateTournamentMeta(meta as Partial<Record<string, unknown>>);
  };

  const updateHeroContent = async (hero: Partial<HeroContent>) => {
    assertWritable(useDummyData);
    await dbUpdateHeroContent(hero as Partial<Record<string, unknown>>);
  };

  const updateVenueInfo = async (venue: Partial<VenueInfo>) => {
    assertWritable(useDummyData);
    await dbUpdateVenueInfo(venue as Partial<Record<string, unknown>>);
  };

  const updateSocialLinks = async (links: Partial<SocialLinks>) => {
    assertWritable(useDummyData);
    await dbUpdateSocialLinks(links as Partial<Record<string, unknown>>);
  };

  return (
    <AppContext.Provider value={{
      teams, fixtures, sponsors,
      tournamentMeta, heroContent, venueInfo, socialLinks,
      isLoading, loadError,
      selectedMatchId, setSelectedMatchId,
      adminUser, authError,
      useDummyData, setUseDummyData,
      signIn, signOut,
      updateMatch, addMatch, deleteMatch, addEvent, updateEvent, deleteEvent,
      upsertTeam, deleteTeam,
      upsertSponsor, deleteSponsor,
      updateTournamentMeta, updateHeroContent, updateVenueInfo, updateSocialLinks,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
