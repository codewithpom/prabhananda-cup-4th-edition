import React, { useEffect, useState } from 'react';
import Button from '../ui/Button';
import SectionHeading from '../ui/SectionHeading';
import { ErrorBanner, useSaver } from './shared';

interface SettingsFormProps<T> {
  title: string;
  what: string;
  value: T;
  onSave: (form: T) => Promise<void>;
  children: (form: T, set: (field: keyof T, value: string | number) => void) => React.ReactNode;
}

export default function SettingsForm<T>({ title, what, value, onSave, children }: SettingsFormProps<T>) {
  const [form, setForm] = useState(value);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const { error, attempt } = useSaver();

  useEffect(() => { setForm(value); }, [value]);

  const set = (field: keyof T, next: string | number) => setForm(prev => ({ ...prev, [field]: next }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    if (await attempt(what, () => onSave(form))) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
    setSaving(false);
  };

  return (
    <div className="min-w-0 max-w-2xl">
      <SectionHeading as="h3" title={title} />
      <ErrorBanner error={error} />
      <form onSubmit={handleSave} className="space-y-4">
        {children(form, set)}
        <Button type="submit" disabled={saving} className="w-full sm:w-auto">
          {saving ? 'Saving...' : saved ? 'Saved' : 'Save changes'}
        </Button>
      </form>
    </div>
  );
}
