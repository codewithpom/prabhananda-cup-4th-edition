import React from 'react';

export interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  children?: React.ReactNode;
  [attr: string]: any; // other native <button> attributes
}

const VARIANTS = {
  primary: 'bg-accent text-surface border-accent hover:brightness-110',
  secondary: 'bg-raised text-text border-line hover:border-muted',
  ghost: 'bg-transparent text-text border-transparent hover:bg-raised',
  danger: 'bg-transparent text-danger border-danger hover:bg-danger/10',
};

export default function Button({ variant = 'primary', type = 'button', className = '', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md border px-4 py-2 text-sm font-semibold cursor-pointer transition disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...rest}
    />
  );
}
