import React, { useId } from 'react';

export interface FieldProps {
  label: string;
  as?: 'input' | 'select' | 'textarea';
  id?: string;
  hint?: string;
  error?: string;
  className?: string; // applied to the wrapper
  children?: React.ReactNode; // <option>s when as="select"
  [attr: string]: any; // value, onChange, type, required, etc. go to the control
}

export default function Field({ label, as: Control = 'input', id, hint, error, className = '', ...rest }: FieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const noteId = error || hint ? `${fieldId}-note` : undefined;

  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={fieldId} className="text-sm font-medium text-text">{label}</label>
      {/* text-base stops iOS zooming on focus */}
      <Control
        id={fieldId}
        aria-describedby={noteId}
        aria-invalid={error ? true : undefined}
        className={`min-h-11 w-full min-w-0 rounded-md border bg-surface px-3 py-2 text-base text-text placeholder:text-muted ${error ? 'border-danger' : 'border-muted/60'}`}
        {...rest}
      />
      {noteId && (
        <p id={noteId} role={error ? 'alert' : undefined} className={`text-xs ${error ? 'text-danger' : 'text-muted'}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}
