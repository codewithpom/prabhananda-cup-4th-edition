import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAppContext } from '../AppContext';

const LINKS = [
  ['live', 'Live'],
  ['fixtures', 'Fixtures'],
  ['standings', 'Standings'],
  ['teams', 'Teams'],
  ['sponsors', 'Sponsors'],
  ['location', 'Venue'],
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { tournamentMeta } = useAppContext();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setIsOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const links = LINKS.map(([id, label]) => (
    <a
      key={id}
      href={`#${id}`}
      onClick={() => setIsOpen(false)}
      className="flex min-h-11 min-w-11 items-center rounded-md px-3 text-sm font-medium text-muted transition-colors hover:bg-raised hover:text-text"
    >
      {label}
    </a>
  ));

  return (
    <nav aria-label="Main" className="fixed inset-x-0 top-0 z-50 border-b border-line bg-surface/95 pt-safe backdrop-blur-md">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-safe py-2 lg:px-8">
        <div className="min-w-0">
          <p className="break-words font-display text-base font-semibold text-text sm:text-xl">{tournamentMeta.name}</p>
          <p className="break-words text-xs text-muted">Ramakrishna Mission Vidyalaya, Narendrapur</p>
        </div>
        <div className="hidden items-center gap-1 lg:flex">
          {links}
          {tournamentMeta.matchDay && (
            <span className="ml-3 rounded-full border border-line px-3 py-1 text-xs text-accent">{tournamentMeta.matchDay}</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md border border-line text-text hover:bg-raised lg:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={isOpen}
          aria-controls="mobile-menu"
        >
          {isOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
        </button>
      </div>

      {isOpen && (
        <div id="mobile-menu" className="max-h-[calc(100svh-5rem)] overflow-y-auto border-t border-line px-safe pb-safe pt-2 lg:hidden">
          <div className="grid grid-cols-1 gap-1 xs:grid-cols-2">{links}</div>
          {tournamentMeta.matchDay && <p className="mt-2 border-t border-line pt-3 text-sm text-accent">{tournamentMeta.matchDay}</p>}
        </div>
      )}
    </nav>
  );
}
