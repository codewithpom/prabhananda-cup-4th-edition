import React from 'react';
import { useAppContext } from '../../../AppContext';
import Field from '../../ui/Field';
import SettingsForm from '../SettingsForm';

const LANGUAGES = ['Hindi / Bengali / English', 'Hindi', 'Bengali', 'English'];

export default function TournamentTab() {
  const { tournamentMeta, updateTournamentMeta } = useAppContext();

  return (
    <SettingsForm title="Tournament settings" what="the tournament settings" value={tournamentMeta} onSave={updateTournamentMeta}>
      {(form, set) => (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Tournament name" value={form.name} onChange={e => set('name', e.target.value)} />
            <Field label="Edition" value={form.edition} onChange={e => set('edition', e.target.value)} placeholder="4th Edition" />
            <Field label="Year" type="number" value={String(form.year)} onChange={e => set('year', Number(e.target.value))} />
            <Field label="Tagline" value={form.tagline} onChange={e => set('tagline', e.target.value)} />
          </div>
          <Field label="Match day status badge" value={form.matchDay} onChange={e => set('matchDay', e.target.value)} hint="Shown in the navbar, e.g. Match day 4" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Tournament start date" type="date" value={form.startDate} onChange={e => set('startDate', e.target.value)} />
            <Field label="Tournament end date" type="date" value={form.endDate} onChange={e => set('endDate', e.target.value)} />
            <Field label="Official partner or sponsor" value={form.officialPartner || ''} onChange={e => set('officialPartner', e.target.value)} hint="Shown in the match details" />
            <Field label="Referee" value={form.referee || ''} onChange={e => set('referee', e.target.value)} hint="Shown under match coverage" />
          </div>
          <Field as="select" label="Audio language" value={form.audioLanguage || ''} onChange={e => set('audioLanguage', e.target.value)} hint="Language tag shown on the match details card">
            <option value="">Not set</option>
            {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
          </Field>
        </>
      )}
    </SettingsForm>
  );
}
