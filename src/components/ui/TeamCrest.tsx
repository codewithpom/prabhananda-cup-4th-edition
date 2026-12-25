import React, { useState } from 'react';

export interface TeamCrestProps {
  name: string;
  logo?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZES = { sm: 'size-8 text-xs', md: 'size-12 text-sm', lg: 'size-16 text-lg' };

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 3).map(word => word[0]).join('').toUpperCase() || '?';

export default function TeamCrest({ name, logo, size = 'md', className = '' }: TeamCrestProps) {
  const [failed, setFailed] = useState(''); // the URL that failed, so a new logo gets retried
  const box = `inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-raised ${SIZES[size]} ${className}`;

  if (logo && logo !== failed) {
    return (
      <span className={box}>
        <img src={logo} alt={name} loading="lazy" className="size-full object-contain" referrerPolicy="no-referrer" onError={() => setFailed(logo)} />
      </span>
    );
  }
  return (
    <span className={`${box} font-display font-semibold text-text`} role="img" aria-label={name}>
      <span aria-hidden="true">{initials(name)}</span>
    </span>
  );
}
