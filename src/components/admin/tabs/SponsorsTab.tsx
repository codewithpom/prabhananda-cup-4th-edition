import React, { useState } from 'react';
import { Trash2, Plus, Edit2, X } from 'lucide-react';
import { useAppContext } from '../../../AppContext';
import { Sponsor } from '../../../types';
import Button from '../../ui/Button';
import Field from '../../ui/Field';
import SectionHeading from '../../ui/SectionHeading';
import { CARD, ErrorBanner, useSaver } from '../shared';

type SponsorForm = Omit<Sponsor, 'id'>;

const EMPTY_SPONSOR: SponsorForm = { name: '', logoUrl: '', tier: 'Gold', websiteUrl: '' };
const TIER_OPTIONS: Sponsor['tier'][] = ['Title', 'Platinum', 'Gold'];

export default function SponsorsTab() {
  const { sponsors, upsertSponsor, deleteSponsor } = useAppContext();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<SponsorForm>(EMPTY_SPONSOR);
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState<SponsorForm>(EMPTY_SPONSOR);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const { error, attempt } = useSaver();

  const startEdit = (sponsor: Sponsor) => {
    setTried(false);
    setEditingId(sponsor.id);
    setEditForm({ name: sponsor.name, logoUrl: sponsor.logoUrl, tier: sponsor.tier, websiteUrl: sponsor.websiteUrl });
  };

  const saveEdit = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!editForm.name.trim()) return setTried(true);
    setSaving(true);
    if (await attempt('the sponsor', () => upsertSponsor({ id, ...editForm }))) setEditingId(null);
    setSaving(false);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.name.trim()) return setTried(true);
    setSaving(true);
    if (await attempt('the new sponsor', () => upsertSponsor({ id: `s${Date.now()}`, ...addForm }))) {
      setAddForm(EMPTY_SPONSOR);
      setShowAdd(false);
      setTried(false);
    }
    setSaving(false);
  };

  const handleDelete = async (sponsor: Sponsor) => {
    if (!confirm(`Delete sponsor ${sponsor.name}? This cannot be undone.`)) return;
    setDeletingId(sponsor.id);
    await attempt('the deletion', () => deleteSponsor(sponsor.id));
    setDeletingId(null);
  };

  const fields = (form: SponsorForm, setForm: React.Dispatch<React.SetStateAction<SponsorForm>>) => (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Name" value={form.name} required error={tried && !form.name.trim() ? 'Sponsor name is required' : undefined} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
        <Field as="select" label="Tier" value={form.tier} onChange={e => setForm(f => ({ ...f, tier: e.target.value as Sponsor['tier'] }))}>
          {TIER_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </Field>
      </div>
      <Field label="Logo URL" value={form.logoUrl} placeholder="https://..." onChange={e => setForm(f => ({ ...f, logoUrl: e.target.value }))} />
      <Field label="Website URL" value={form.websiteUrl} placeholder="https://..." onChange={e => setForm(f => ({ ...f, websiteUrl: e.target.value }))} />
    </>
  );

  return (
    <div className="min-w-0">
      <SectionHeading
        as="h3"
        title="Sponsors"
        action={
          <Button variant="secondary" onClick={() => { setShowAdd(!showAdd); setTried(false); }}>
            {showAdd ? <X aria-hidden="true" size={16} /> : <Plus aria-hidden="true" size={16} />}
            {showAdd ? 'Cancel' : 'Add sponsor'}
          </Button>
        }
      />
      <ErrorBanner error={error} />

      {showAdd && (
        <form onSubmit={handleAdd} onInvalid={() => setTried(true)} className={`${CARD} mb-6 space-y-4`}>
          <h4 className="font-display font-semibold">New sponsor</h4>
          {fields(addForm, setAddForm)}
          <Button type="submit" disabled={saving}>{saving ? 'Adding...' : 'Add sponsor'}</Button>
        </form>
      )}

      <div className="space-y-3">
        {sponsors.map(sponsor => (
          <div key={sponsor.id} className={CARD}>
            {editingId === sponsor.id ? (
              <form onSubmit={e => saveEdit(e, sponsor.id)} onInvalid={() => setTried(true)} className="space-y-4">
                {fields(editForm, setEditForm)}
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
                  <Button variant="secondary" onClick={() => setEditingId(null)}>Cancel</Button>
                </div>
              </form>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                {sponsor.logoUrl && <img src={sponsor.logoUrl} alt={sponsor.name} className="size-11 shrink-0 object-contain" />}
                <div className="min-w-0 flex-1 basis-40">
                  <p className="break-words font-semibold">{sponsor.name}</p>
                  <p className="break-all text-xs text-muted">{sponsor.tier}{sponsor.websiteUrl && ` · ${sponsor.websiteUrl}`}</p>
                </div>
                <div className="ml-auto flex gap-2">
                  <Button variant="secondary" aria-label={`Edit ${sponsor.name}`} onClick={() => startEdit(sponsor)}>
                    <Edit2 aria-hidden="true" size={16} />
                  </Button>
                  <Button variant="danger" aria-label={`Delete ${sponsor.name}`} disabled={deletingId === sponsor.id} onClick={() => handleDelete(sponsor)}>
                    <Trash2 aria-hidden="true" size={16} />
                  </Button>
                </div>
              </div>
            )}
          </div>
        ))}
        {sponsors.length === 0 && <p className="py-12 text-center text-sm text-muted">No sponsors yet</p>}
      </div>
    </div>
  );
}
