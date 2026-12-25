import { useEffect, useRef, useState } from 'react';
import { useAppContext } from '../AppContext';
import SectionHeading from './ui/SectionHeading';
import TeamCrest from './ui/TeamCrest';

export default function Teams() {
  const { teams } = useAppContext();
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  const selectedTeam = teams.find(t => t.id === selectedTeamId);

  useEffect(() => {
    panel.current?.scrollIntoView({ block: 'nearest' });
  }, [selectedTeamId]);

  return (
    <section id="teams" className="scroll-mt-20 border-t border-line bg-surface py-12 sm:py-20">
      <div className="mx-auto w-full max-w-7xl px-safe lg:px-8">
        <SectionHeading title="Teams" description={teams.length ? 'Choose a team to see its roster.' : undefined} />

        {teams.length === 0 && (
          <p className="rounded-md border border-line bg-raised p-6 text-sm text-muted">No teams have been listed yet.</p>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {teams.map(team => {
            const isSelected = selectedTeamId === team.id;
            return (
              <button
                key={team.id}
                type="button"
                onClick={() => setSelectedTeamId(isSelected ? null : team.id)}
                aria-expanded={isSelected}
                aria-controls={isSelected ? 'team-roster' : undefined}
                className={`flex min-w-0 cursor-pointer flex-col items-center gap-2 rounded-md border bg-raised p-3 text-center transition-colors ${isSelected ? 'border-accent' : 'border-line hover:border-muted'}`}
              >
                <TeamCrest name={team.name} logo={team.logo} size="lg" />
                <span className="w-full break-words font-display text-sm font-semibold text-text sm:text-base">{team.name}</span>
                <span className={`text-xs ${isSelected ? 'text-accent' : 'text-muted'}`}>Group {team.group}</span>
              </button>
            );
          })}
        </div>

        {selectedTeam && (
          <div ref={panel} id="team-roster" role="region" aria-label={`${selectedTeam.name} roster`} className="mt-6 scroll-mt-20 rounded-md border border-line bg-raised p-4 sm:p-6">
            <div className="mb-4 flex items-center gap-3 border-b border-line pb-4">
              <TeamCrest name={selectedTeam.name} logo={selectedTeam.logo} size="lg" />
              <div className="min-w-0">
                <h3 className="break-words font-display text-xl font-semibold text-text sm:text-2xl">{selectedTeam.name}</h3>
                <p className="text-sm text-muted">Group {selectedTeam.group}</p>
              </div>
            </div>

            {selectedTeam.roster && selectedTeam.roster.length > 0 ? (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {selectedTeam.roster.map(player => (
                  <li key={player.id} className="flex min-w-0 items-start gap-3 rounded-md border border-line bg-surface p-3">
                    <TeamCrest name={player.name} logo={player.photo} />
                    <div className="min-w-0 break-words">
                      <h4 className="text-sm font-semibold text-text">{player.name}</h4>
                      <p className="text-xs text-accent">{player.position}</p>
                      {player.bio && <p className="mt-1 text-xs text-muted">{player.bio}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Roster to be announced.</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
