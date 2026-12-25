import React, { useState } from 'react';
import { LogOut, X } from 'lucide-react';
import { useAppContext } from '../../AppContext';
import { isFirebaseConfigured } from '../../firebase';
import Button from '../ui/Button';
import Field from '../ui/Field';
import TournamentTab from './tabs/TournamentTab';
import MatchesTab from './tabs/MatchesTab';
import TeamsTab from './tabs/TeamsTab';
import SponsorsTab from './tabs/SponsorsTab';
import HeroTab from './tabs/HeroTab';
import VenueTab from './tabs/VenueTab';
import SocialLinksTab from './tabs/SocialLinksTab';

type Tab = 'tournament' | 'matches' | 'teams' | 'sponsors' | 'hero' | 'venue' | 'socialLinks';

const TABS: { id: Tab; label: string }[] = [
  { id: 'tournament', label: 'Tournament' },
  { id: 'matches', label: 'Matches' },
  { id: 'teams', label: 'Teams' },
  { id: 'sponsors', label: 'Sponsors' },
  { id: 'hero', label: 'Hero' },
  { id: 'venue', label: 'Venue' },
  { id: 'socialLinks', label: 'Social Links' },
];

export default function AdminPanel({ onClose }: { onClose: () => void }) {
  const { adminUser, authError, signIn, signOut, useDummyData, setUseDummyData } = useAppContext();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('tournament');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    try {
      await signIn(email, password);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    onClose();
  };

  if (!adminUser) {
    return (
      <div data-admin-root className="px-safe fixed inset-0 z-[100] flex overflow-y-auto bg-surface py-4">
        <div className="m-auto w-full min-w-0 max-w-sm rounded-lg border border-line bg-raised p-5">
          <div className="mb-6 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-xl font-semibold">Admin sign in</h2>
              <p className="text-sm text-muted">Admin authentication required</p>
            </div>
            <Button variant="ghost" className="shrink-0 !px-0" aria-label="Close" onClick={onClose}>
              <X aria-hidden="true" size={20} />
            </Button>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <Field label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="username" autoFocus required />
            <Field label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" error={authError ?? undefined} required />
            <Button type="submit" className="w-full" disabled={isLoggingIn}>
              {isLoggingIn ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div data-admin-root className="fixed inset-0 z-[100] overflow-y-auto bg-surface text-text">
      <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-col">
        <header className="pt-safe border-b border-line">
          <div className="px-safe flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="min-w-0">
              <h2 className="font-display text-xl font-semibold">Admin</h2>
              <p className="break-all text-xs text-muted">{adminUser.email}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" aria-pressed={useDummyData || !isFirebaseConfigured} disabled={!isFirebaseConfigured} onClick={() => setUseDummyData(!useDummyData)}>
                Sample data: {useDummyData || !isFirebaseConfigured ? 'on' : 'off'}
              </Button>
              <Button variant="secondary" aria-label="Sign out" onClick={handleSignOut}>
                <LogOut aria-hidden="true" size={16} />
              </Button>
              <Button variant="secondary" onClick={onClose}>Close</Button>
            </div>
          </div>
        </header>

        {(useDummyData || !isFirebaseConfigured) && (
          <p className="px-safe border-b border-accent py-2 text-sm font-semibold text-accent">Viewing sample data, saving is off</p>
        )}

        <div role="tablist" aria-label="Admin sections" data-hscroll className="px-safe flex gap-1 overflow-x-auto sm:flex-wrap border-b border-line py-2">
          {TABS.map(tab => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`admin-tab-${tab.id}`}
              aria-selected={activeTab === tab.id}
              aria-controls="admin-tabpanel"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-11 min-w-11 shrink-0 cursor-pointer rounded-md border px-3 text-sm font-semibold ${
                activeTab === tab.id ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-text'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div role="tabpanel" id="admin-tabpanel" aria-labelledby={`admin-tab-${activeTab}`} className="px-safe pb-safe min-w-0 py-6">
          {activeTab === 'tournament' && <TournamentTab />}
          {activeTab === 'matches' && <MatchesTab />}
          {activeTab === 'teams' && <TeamsTab />}
          {activeTab === 'sponsors' && <SponsorsTab />}
          {activeTab === 'hero' && <HeroTab />}
          {activeTab === 'venue' && <VenueTab />}
          {activeTab === 'socialLinks' && <SocialLinksTab />}
        </div>
      </div>
    </div>
  );
}
