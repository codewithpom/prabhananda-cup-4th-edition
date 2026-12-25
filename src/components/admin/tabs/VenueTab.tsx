import React from 'react';
import { useAppContext } from '../../../AppContext';
import Field from '../../ui/Field';
import SettingsForm from '../SettingsForm';

export default function VenueTab() {
  const { venueInfo, updateVenueInfo } = useAppContext();

  return (
    <SettingsForm title="Venue" what="the venue" value={venueInfo} onSave={updateVenueInfo}>
      {(form, set) => (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Venue name" value={form.name} onChange={e => set('name', e.target.value)} />
            <Field label="Stadium label" value={form.stadiumLabel} onChange={e => set('stadiumLabel', e.target.value)} />
          </div>
          <Field label="Address" value={form.address} onChange={e => set('address', e.target.value)} />
          <Field as="textarea" rows={3} label="Google Maps embed URL" value={form.mapEmbedUrl} onChange={e => set('mapEmbedUrl', e.target.value)} hint="In Google Maps: Share, Embed a map, then copy the src URL from the iframe code" />
          {form.mapEmbedUrl && (
            <iframe title="Map preview" src={form.mapEmbedUrl} className="aspect-video w-full rounded-lg border border-line" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          )}
        </>
      )}
    </SettingsForm>
  );
}
