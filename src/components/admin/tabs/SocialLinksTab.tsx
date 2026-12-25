import React from 'react';
import { useAppContext } from '../../../AppContext';
import Field from '../../ui/Field';
import SettingsForm from '../SettingsForm';

export default function SocialLinksTab() {
  const { socialLinks, updateSocialLinks } = useAppContext();

  return (
    <SettingsForm title="Social media links" what="the social links" value={socialLinks} onSave={updateSocialLinks}>
      {(form, set) => (
        <>
          <Field label="Facebook URL" value={form.facebook} onChange={e => set('facebook', e.target.value)} placeholder="https://facebook.com/..." />
          <Field label="Instagram URL" value={form.instagram} onChange={e => set('instagram', e.target.value)} placeholder="https://instagram.com/..." />
          <Field label="X (formerly Twitter) URL" value={form.x} onChange={e => set('x', e.target.value)} placeholder="https://x.com/..." />
        </>
      )}
    </SettingsForm>
  );
}
