import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useAppContext } from '../AppContext';
import SectionHeading from './ui/SectionHeading';

function SponsorLogo({ name, url }: { name: string; url: string }) {
  const [failed, setFailed] = useState(''); // the URL that failed, so a new logo gets retried
  return (
    <div className="flex h-20 items-center sm:h-28 justify-center">
      {url && url !== failed ? (
        <img src={url} alt={name} loading="lazy" className="max-h-full max-w-full object-contain" referrerPolicy="no-referrer" onError={() => setFailed(url)} />
      ) : (
        <span className="text-sm text-muted">No logo available</span>
      )}
    </div>
  );
}

export default function Sponsors() {
  const { sponsors } = useAppContext();

  return (
    <section id="sponsors" className="scroll-mt-20 border-t border-line bg-surface py-12 sm:py-20">
      <div className="mx-auto w-full max-w-7xl page-x">
        <SectionHeading title="Sponsors" />

        {sponsors.length === 0 ? (
          <p className="rounded-md border border-line bg-raised p-6 text-sm text-muted">No sponsors have been listed yet.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sponsors.map(sponsor => {
              const body = (
                <>
                  <SponsorLogo name={sponsor.name} url={sponsor.logoUrl} />
                  <div className="mt-4 flex items-end justify-between gap-3 border-t border-line pt-3">
                    <div className="min-w-0">
                      <h3 className="break-words font-display text-lg font-semibold text-text">{sponsor.name}</h3>
                      <p className="text-xs text-accent">{sponsor.tier} sponsor</p>
                    </div>
                    {sponsor.websiteUrl && <ArrowUpRight className="size-5 shrink-0 text-muted" aria-hidden="true" />}
                  </div>
                </>
              );
              const card = 'block h-full rounded-md border border-line bg-raised p-5';
              return (
                <li key={sponsor.id} className="min-w-0">
                  {sponsor.websiteUrl ? (
                    <a href={sponsor.websiteUrl} target="_blank" rel="noopener noreferrer" className={`${card} transition-colors hover:border-accent`}>
                      {body}
                    </a>
                  ) : (
                    <div className={card}>{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
