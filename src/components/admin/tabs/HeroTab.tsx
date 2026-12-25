import React from 'react';
import { useAppContext } from '../../../AppContext';
import Field from '../../ui/Field';
import SettingsForm from '../SettingsForm';

export default function HeroTab() {
  const { heroContent, updateHeroContent } = useAppContext();

  return (
    <SettingsForm title="Hero section" what="the hero section" value={heroContent} onSave={updateHeroContent}>
      {(form, set) => (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Title line 1" value={form.titleLine1} onChange={e => set('titleLine1', e.target.value)} />
            <Field label="Title line 2" value={form.titleLine2} onChange={e => set('titleLine2', e.target.value)} />
          </div>
          <Field label="Badge text" value={form.badgeText} onChange={e => set('badgeText', e.target.value)} hint="Yellow badge below the title" />
          <Field label="Subtitle" value={form.subtitleText} onChange={e => set('subtitleText', e.target.value)} />
          <Field label="Background image URL" value={form.backgroundImageUrl} onChange={e => set('backgroundImageUrl', e.target.value)} hint="Direct image URL. Leave empty to use the bundled photo." />
          {form.backgroundImageUrl && (
            <img src={form.backgroundImageUrl} alt="Background preview" className="aspect-video w-full rounded-lg border border-line object-cover" />
          )}
        </>
      )}
    </SettingsForm>
  );
}
