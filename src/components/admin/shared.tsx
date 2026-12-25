import React, { useState } from 'react';

/** Runs a save or delete and reports failures; returns whether it succeeded. */
export function useSaver() {
  const [error, setError] = useState<string | null>(null);
  const attempt = async (what: string, action: () => Promise<void>): Promise<boolean> => {
    setError(null);
    try {
      await action();
      return true;
    } catch (err) {
      setError(`Could not save ${what}: ${err instanceof Error ? err.message : String(err)}`);
      return false;
    }
  };
  return { error, setError, attempt };
}

export function ErrorBanner({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="sticky top-0 z-10 mb-4 break-words rounded-md border border-danger bg-surface p-3 text-sm text-danger">
      {error}
    </p>
  );
}

export const CARD = 'min-w-0 rounded-lg border border-line bg-raised p-4';
