import React from 'react';

export interface SectionHeadingProps {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  as?: 'h2' | 'h3';
  id?: string;
  className?: string;
}

export default function SectionHeading({ title, description, action, as: Tag = 'h2', id, className = '' }: SectionHeadingProps) {
  return (
    <div className={`mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3 ${className}`}>
      <div className="min-w-0">
        <Tag id={id} className={`break-words font-display font-semibold ${Tag === 'h2' ? 'text-2xl sm:text-3xl' : 'text-xl'}`}>{title}</Tag>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
