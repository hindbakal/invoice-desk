import { useEffect, useState } from 'react';
import type { Locale } from '../core/money';
import { t as translate } from '../core/i18n';
import { api } from './api';
import { LocaleContext } from './context';
import { Dashboard } from './components/Dashboard';
import { InvoiceList } from './components/InvoiceList';
import { InvoiceEditor } from './components/InvoiceEditor';
import { Clients } from './components/Clients';
import { Settings } from './components/Settings';

type View = 'dashboard' | 'invoices' | 'editor' | 'clients' | 'settings';

export function App() {
  const [locale, setLocale] = useState<Locale>('en');
  const [view, setView] = useState<View>('dashboard');
  const [invoiceId, setInvoiceId] = useState<number | undefined>();
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    api().getBusiness().then((b) => setLocale(b.uiLocale));
    // Hook used by the screenshot script to switch screens.
    window.__go = (next, lang, id) => { setLocale(lang); setInvoiceId(id); setView(next as View); setRefresh((r) => r + 1); };
  }, []);

  const go = (next: View, id?: number) => { setInvoiceId(id); setView(next); setRefresh((r) => r + 1); };
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);
  const nav: [View, string][] = [['dashboard', t('dashboard')], ['invoices', t('invoices')], ['clients', t('clients')], ['settings', t('settings')]];
  const toggleLocale = async () => {
    const next: Locale = locale === 'fr' ? 'en' : 'fr';
    setLocale(next);
    await api().saveBusiness({ ...(await api().getBusiness()), uiLocale: next });
  };

  return (
    <LocaleContext.Provider value={locale}>
      <div className="shell" lang={locale}>
        <aside className="side">
          <div className="brand"><span className="logo">ID</span> Invoice Desk</div>
          <nav>
            {nav.map(([key, label]) => (
              <button key={key} className={view === key || (key === 'invoices' && view === 'editor') ? 'active' : ''} onClick={() => go(key)}>{label}</button>
            ))}
          </nav>
          <button className="lang" onClick={toggleLocale}>{locale === 'fr' ? 'English' : 'Français'}</button>
        </aside>
        <main className="content" key={refresh}>
          {view === 'dashboard' && <Dashboard onOpen={(id) => go('editor', id)} onNew={() => go('editor')} />}
          {view === 'invoices' && <InvoiceList onOpen={(id) => go('editor', id)} onNew={() => go('editor')} />}
          {view === 'editor' && <InvoiceEditor invoiceId={invoiceId} onDone={() => go('invoices')} onSaved={setInvoiceId} />}
          {view === 'clients' && <Clients />}
          {view === 'settings' && <Settings onLocale={setLocale} />}
        </main>
      </div>
    </LocaleContext.Provider>
  );
}
