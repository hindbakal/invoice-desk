import { useEffect, useState } from 'react';
import type { Client } from '../../core/types';
import { api } from '../api';
import { useT } from '../context';

const empty: Client = { name: '', email: '', address: '' };

export function Clients() {
  const { t } = useT();
  const [clients, setClients] = useState<Client[]>([]);
  const [draft, setDraft] = useState<Client>(empty);
  const [message, setMessage] = useState('');
  const load = () => api().listClients().then(setClients);
  useEffect(() => { load(); }, []);

  async function save() {
    if (!draft.name.trim()) { setMessage(t('required')); return; }
    await api().saveClient(draft);
    setDraft(empty);
    setMessage(t('saved'));
    load();
  }

  async function remove(id: number) {
    if (!window.confirm(t('confirmDelete'))) return;
    const { ok } = await api().deleteClient(id);
    setMessage(ok ? '' : t('clientHasInvoices'));
    load();
  }

  return (
    <>
      <h1>{t('clients')}</h1>
      {message && <p className="flash">{message}</p>}
      <div className="grid">
        <div className="card flush">
          <table>
            <thead><tr><th>{t('name')}</th><th>{t('email')}</th><th /></tr></thead>
            <tbody>
              {clients.length === 0 && <tr><td colSpan={3} className="muted">{t('noClients')}</td></tr>}
              {clients.map((c) => (
                <tr key={c.id}>
                  <td><b>{c.name}</b><small className="block muted">{c.address.split('\n')[0]}</small></td>
                  <td>{c.email}</td>
                  <td className="n"><button className="link" onClick={() => setDraft(c)}>{t('edit')}</button> <button className="link danger" onClick={() => remove(c.id!)}>{t('delete')}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h2>{draft.id ? t('edit') : t('newClient')}</h2>
          <label>{t('name')}<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
          <label>{t('email')}<input type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></label>
          <label>{t('address')}<textarea rows={3} value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} /></label>
          <div className="actions">{draft.id && <button className="btn ghost" onClick={() => setDraft(empty)}>{t('cancel')}</button>}<button className="btn" onClick={save}>{t('save')}</button></div>
        </div>
      </div>
    </>
  );
}
