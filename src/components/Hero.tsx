import { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import BackgroundImage from '../assets/images/action_shot_1779535595929.webp';
import { useAppContext } from '../AppContext';

const UNITS = ['days', 'hours', 'minutes', 'seconds'] as const;
const CTA = 'flex min-h-11 items-center justify-center gap-2 rounded-md border px-6 py-3 text-sm font-semibold transition';

export default function Hero() {
  const { fixtures, setSelectedMatchId, heroContent } = useAppContext();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Stored times are IST. Only a kickoff still in the future gets a countdown.
  const kickoff = (m: (typeof fixtures)[number]) => new Date(`${m.date}T${m.time}:00+05:30`).getTime();
  const nextMatch = fixtures
    .filter(m => m.status === 'UPCOMING' && kickoff(m) > now)
    .sort((a, b) => kickoff(a) - kickoff(b))[0];
  const distance = nextMatch ? kickoff(nextMatch) - now : 0;
  const timeLeft = {
    days: Math.floor(distance / 86_400_000),
    hours: Math.floor(distance / 3_600_000) % 24,
    minutes: Math.floor(distance / 60_000) % 60,
    seconds: Math.floor(distance / 1000) % 60,
  };
  const hasLiveStream = fixtures.some(m => m.status === 'LIVE' && m.streamUrl);

  const bgSrc = heroContent.backgroundImageUrl || BackgroundImage;

  return (
    <section
      id="hero"
      className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden pb-10 pt-[calc(6rem+env(safe-area-inset-top,0px))]"
    >
      <div className="absolute inset-0">
        <img
          src={bgSrc}
          alt=""
          width={1408}
          height={768}
          fetchPriority="high"
          className="size-full object-cover opacity-50"
          onError={e => {
            if (e.currentTarget.getAttribute('src') !== BackgroundImage) e.currentTarget.src = BackgroundImage;
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-surface/40 via-surface/80 to-surface" />
      </div>

      <div className="relative flex w-full max-w-4xl flex-col items-center gap-6 px-safe text-center">
        <h1 className="max-w-full break-words font-display text-[clamp(2.25rem,min(12vw,18svh),7rem)] font-bold leading-none text-text">
          <span className="block">{heroContent.titleLine1}</span>
          <span className="block">{heroContent.titleLine2}</span>
        </h1>

        <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-4">
          {heroContent.badgeText && (
            <span className="rounded-md bg-accent px-4 py-1.5 text-sm font-semibold text-surface sm:text-base">{heroContent.badgeText}</span>
          )}
          <span className="text-base text-text sm:text-lg">{heroContent.subtitleText}</span>
        </div>

        {nextMatch && (
          <button
            type="button"
            onClick={() => setSelectedMatchId(nextMatch.id)}
            title="Open match details"
            className="flex w-full max-w-md cursor-pointer flex-col items-center gap-3 rounded-md border border-line bg-raised/80 p-3 transition-colors hover:border-accent sm:p-4"
          >
            <span className="text-sm text-accent">Next match kickoff</span>
            <span className="grid w-full grid-cols-4 gap-2">
              {UNITS.map(unit => (
                <span key={unit} className="flex flex-col">
                  <span className="font-mono text-2xl font-semibold tabular-nums text-text">{String(timeLeft[unit]).padStart(2, '0')}</span>
                  <span className="text-xs capitalize text-muted">{unit}</span>
                </span>
              ))}
            </span>
            <span className="max-w-full break-words text-sm font-semibold text-text">
              {nextMatch.homeTeam.name} vs {nextMatch.awayTeam.name}
            </span>
          </button>
        )}

        <div className="flex w-full flex-col justify-center gap-3 sm:flex-row">
          {hasLiveStream && (
            <a href="#live" className={`${CTA} border-accent bg-accent text-surface hover:brightness-110`}>
              <Play className="size-4 fill-current" aria-hidden="true" />
              Watch live
            </a>
          )}
          <a href="#fixtures" className={`${CTA} border-muted text-text hover:bg-raised`}>
            View schedule
          </a>
        </div>
      </div>
    </section>
  );
}
