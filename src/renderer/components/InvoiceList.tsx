import { useEffect, useState } from 'react';
import type { InvoiceRow } from '../../core/types';
import { formatMoney } from '../../core/money';
import { formatDate } from '../../core/i18n';
import { api } from '../api';
import { useT } from '../context';
import { StatusBadge } from './StatusBadge';

export function InvoiceList({ onOpen, onNew }: { onOpen: (id: number) => void; onNew: () => void }) {
  const { t, locale } = useT();
  const [rows, setRows] = useState<InvoiceRow[]>([]);
  const today = new Date().toISOString().slice(0, 10);
  useEffect(() => { api().listInvoices().then(setRows); }, []);

  return (
    <>
      <div className="head"><h1>{t('invoices')}</h1><button className="btn" onClick={onNew}>{t('newInvoice')}</button></div>
      <div className="card flush">
        <table>
          <thead><tr><th>{t('number')}</th><th>{t('client')}</th><th>{t('issueDate')}</th><th>{t('dueDate')}</th><th>{t('status')}</th><th className="n">{t('total')}</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} className="muted">{t('noInvoices')}</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="click" onClick={() => onOpen(r.id)}>
                <td className="mono">{r.number}</td><td>{r.clientName}</td>
                <td>{formatDate(r.issueDate, locale)}</td><td>{formatDate(r.dueDate, locale)}</td>
                <td><StatusBadge status={r.status} overdue={r.status !== 'paid' && r.dueDate < today} /></td>
                <td className="n">{formatMoney(r.total, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
