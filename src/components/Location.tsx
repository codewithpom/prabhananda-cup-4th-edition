import { useAppContext } from '../AppContext';
import SectionHeading from './ui/SectionHeading';

export default function Location() {
  const { venueInfo } = useAppContext();

  return (
    <section id="location" className="scroll-mt-20 border-t border-line bg-surface py-12 sm:py-20">
      <div className="mx-auto w-full max-w-7xl px-safe lg:px-8">
        <SectionHeading title="Venue" />
        <div className="mb-4 break-words">
          <p className="font-display text-lg font-semibold text-text">{venueInfo.name || 'Venue to be announced'}</p>
          {venueInfo.stadiumLabel && <p className="text-sm text-accent">{venueInfo.stadiumLabel}</p>}
          {venueInfo.address && <p className="mt-1 text-sm text-muted">{venueInfo.address}</p>}
        </div>
        <div className="aspect-[4/3] w-full overflow-hidden rounded-md border border-line bg-raised sm:aspect-[21/9]">
          {venueInfo.mapEmbedUrl ? (
            <iframe
              src={venueInfo.mapEmbedUrl}
              title={`Map of ${venueInfo.name || 'the venue'}`}
              className="size-full border-0"
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          ) : (
            <div className="flex size-full items-center justify-center p-4 text-center">
              <p className="text-sm text-muted">Map not available yet.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
