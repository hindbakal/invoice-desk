import { useEffect, useState } from 'react';
import type { Business } from '../../core/types';
import type { Locale } from '../../core/money';
import { api } from '../api';
import { useT } from '../context';

export function Settings({ onLocale }: { onLocale: (l: Locale) => void }) {
  const { t } = useT();
  const [business, setBusiness] = useState<Business | null>(null);
  const [message, setMessage] = useState('');
  useEffect(() => { api().getBusiness().then(setBusiness); }, []);
  if (!business) return null;
  const set = (patch: Partial<Business>) => setBusiness({ ...business, ...patch });

  async function save() {
    await api().saveBusiness(business!);
    onLocale(business!.uiLocale);
    setMessage(t('saved'));
  }

  return (
    <>
      <h1>{t('settings')}</h1>
      {message && <p className="flash">{message}</p>}
      <div className="card narrow">
        <label>{t('businessName')}<input value={business.name} onChange={(e) => set({ name: e.target.value })} /></label>
        <label>{t('address')}<textarea rows={3} value={business.address} onChange={(e) => set({ address: e.target.value })} /></label>
        <label>{t('email')}<input type="email" value={business.email} onChange={(e) => set({ email: e.target.value })} /></label>
        <label>{t('gstNumber')}<input value={business.gstNumber} onChange={(e) => set({ gstNumber: e.target.value })} /></label>
        <label>{t('appLanguage')}
          <select value={business.uiLocale} onChange={(e) => set({ uiLocale: e.target.value as Locale })}>
            <option value="en">English</option><option value="fr">Français</option>
          </select>
        </label>
        <div className="actions"><button className="btn" onClick={save}>{t('save')}</button></div>
      </div>
    </>
  );
}
