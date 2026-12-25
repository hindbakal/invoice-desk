import { useEffect, useState } from 'react';
import type { InvoiceRow, Summary } from '../../core/types';
import { formatMoney } from '../../core/money';
import { formatDate } from '../../core/i18n';
import { api } from '../api';
import { useT } from '../context';
import { StatusBadge } from './StatusBadge';

export function Dashboard({ onOpen, onNew }: { onOpen: (id: number) => void; onNew: () => void }) {
  const { t, locale } = useT();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [recent, setRecent] = useState<InvoiceRow[]>([]);
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    api().summary().then(setSummary);
    api().listInvoices().then((rows) => setRecent(rows.slice(0, 6)));
  }, []);

  if (!summary) return null;
  return (
    <>
      <div className="head"><h1>{t('dashboard')}</h1><button className="btn" onClick={onNew}>{t('newInvoice')}</button></div>
      <section className="stats">
        <div className="stat"><span>{t('unpaid')}</span><strong>{formatMoney(summary.unpaidTotal, locale)}</strong><small>{summary.unpaidCount} {t('invoices').toLowerCase()}</small></div>
        <div className={`stat ${summary.overdueCount ? 'warn' : ''}`}><span>{t('overdue')}</span><strong>{summary.overdueCount}</strong></div>
        <div className="stat"><span>{t('paidThisYear')}</span><strong>{formatMoney(summary.paidThisYear, locale)}</strong></div>
        <div className="stat"><span>{t('invoiceCount')}</span><strong>{summary.invoiceCount}</strong></div>
      </section>
      <section className="card flush">
        <h2 className="pad">{t('recentInvoices')}</h2>
        {recent.length === 0 ? <p className="pad muted">{t('noInvoices')}</p> : (
          <table>
            <tbody>
              {recent.map((r) => (
                <tr key={r.id} className="click" onClick={() => onOpen(r.id)}>
                  <td className="mono">{r.number}</td><td>{r.clientName}</td><td>{formatDate(r.issueDate, locale)}</td>
                  <td><StatusBadge status={r.status} overdue={r.status !== 'paid' && r.dueDate < today} /></td>
                  <td className="n">{formatMoney(r.total, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
