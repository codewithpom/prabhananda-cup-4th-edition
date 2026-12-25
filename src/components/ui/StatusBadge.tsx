import React from 'react';
import type { Match } from '../../types';

export interface StatusBadgeProps {
  status: Match['status'];
  className?: string;
}

const STATUS = {
  UPCOMING: { label: 'Upcoming', tone: 'border-line text-muted' },
  LIVE: { label: 'Live', tone: 'border-live text-live' },
  FINISHED: { label: 'Full time', tone: 'border-line text-text' },
};

export default function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const { label, tone } = STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tone} ${className}`}>
      {status === 'LIVE' && <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-live" />}
      {label}
    </span>
  );
}
