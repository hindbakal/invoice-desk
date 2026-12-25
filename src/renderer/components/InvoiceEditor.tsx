import { useEffect, useMemo, useState } from 'react';
import type { Client, Invoice } from '../../core/types';
import { centsToInput, formatMoney, parseMoney, type Locale } from '../../core/money';
import { computeTotals, lineAmount } from '../../core/tax';
import { addDays } from '../../core/numbering';
import { api } from '../api';
import { useT } from '../context';
import { StatusBadge } from './StatusBadge';

interface LineDraft { description: string; quantity: string; unitPrice: string }

const toLines = (drafts: LineDraft[]) => drafts
  .map((d) => ({ description: d.description.trim(), quantity: Number(d.quantity.replace(',', '.')), unitPrice: parseMoney(d.unitPrice) ?? NaN }))
  .filter((l) => l.description && l.quantity > 0 && Number.isFinite(l.unitPrice));

export function InvoiceEditor({ invoiceId, onDone, onSaved }: { invoiceId?: number; onDone: () => void; onSaved: (id: number) => void }) {
  const { t, locale } = useT();
  const [clients, setClients] = useState<Client[]>([]);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [lines, setLines] = useState<LineDraft[]>([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    api().listClients().then(setClients);
    if (invoiceId) {
      api().getInvoice(invoiceId).then((inv) => {
        if (!inv) return;
        setInvoice(inv);
        setLines(inv.lines.map((l) => ({ description: l.description, quantity: String(l.quantity), unitPrice: centsToInput(l.unitPrice) })));
      });
    } else {
      const issueDate = new Date().toISOString().slice(0, 10);
      api().nextNumber(issueDate).then((number) => {
        setInvoice({ number, clientId: 0, issueDate, dueDate: addDays(issueDate, 30), locale, chargeGst: true, chargePst: true, status: 'draft', notes: '', lines: [] });
        setLines([{ description: '', quantity: '1', unitPrice: '' }]);
      });
    }
  }, [invoiceId]);

  const parsed = useMemo(() => toLines(lines), [lines]);
  const totals = invoice ? computeTotals(parsed, { gst: invoice.chargeGst, pst: invoice.chargePst }) : null;
  if (!invoice || !totals) return null;

  const set = <K extends keyof Invoice>(key: K, value: Invoice[K]) => setInvoice({ ...invoice, [key]: value });
  const setLine = (i: number, patch: Partial<LineDraft>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const money = (c: number) => formatMoney(c, locale);

  async function save() {
    if (!invoice!.clientId || parsed.length === 0) { setMessage(t('required')); return; }
    const saved = await api().saveInvoice({ ...invoice!, lines: parsed });
    setInvoice(saved);
    setMessage(t('saved'));
    onSaved(saved.id!);
  }

  async function status(next: Invoice['status']) {
    await api().setStatus(invoice!.id!, next);
    set('status', next);
  }

  async function exportPdf() {
    const result = await api().exportPdf(invoice!.id!);
    if (result.saved) setMessage(t('pdfSaved'));
  }

  async function remove() {
    if (!window.confirm(t('confirmDelete'))) return;
    await api().deleteInvoice(invoice!.id!);
    onDone();
  }

  return (
    <>
      <div className="head">
        <div><p className="muted mono">{invoice.number}</p><h1>{invoice.id ? t('edit') : t('newInvoice')} <StatusBadge status={invoice.status} /></h1></div>
        <div className="actions">
          {invoice.id && invoice.status === 'draft' && <button className="btn ghost" onClick={() => status('sent')}>{t('markSent')}</button>}
          {invoice.id && invoice.status !== 'paid' && <button className="btn ghost" onClick={() => status('paid')}>{t('markPaid')}</button>}
          {invoice.id && <button className="btn ghost" onClick={exportPdf}>{t('exportPdf')}</button>}
          <button className="btn" onClick={save}>{t('save')}</button>
        </div>
      </div>
      {message && <p className="flash" role="status">{message}</p>}

      <div className="card form-grid">
        <label>{t('client')}
          <select value={invoice.clientId} onChange={(e) => set('clientId', Number(e.target.value))}>
            <option value={0}>{t('chooseClient')}</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>{t('invoiceLanguage')}
          <select value={invoice.locale} onChange={(e) => set('locale', e.target.value as Locale)}>
            <option value="en">English</option><option value="fr">Français</option>
          </select>
        </label>
        <label>{t('issueDate')}<input type="date" value={invoice.issueDate} onChange={(e) => set('issueDate', e.target.value)} /></label>
        <label>{t('dueDate')}<input type="date" value={invoice.dueDate} onChange={(e) => set('dueDate', e.target.value)} /></label>
      </div>

      <div className="card flush">
        <table className="lines">
          <thead><tr><th>{t('description')}</th><th className="n w-qty">{t('quantity')}</th><th className="n w-price">{t('unitPrice')}</th><th className="n">{t('amount')}</th><th /></tr></thead>
          <tbody>
            {lines.map((line, i) => {
              const amount = toLines([line])[0];
              return (
                <tr key={i}>
                  <td><input aria-label={t('description')} value={line.description} onChange={(e) => setLine(i, { description: e.target.value })} /></td>
                  <td><input aria-label={t('quantity')} className="n" inputMode="decimal" value={line.quantity} onChange={(e) => setLine(i, { quantity: e.target.value })} /></td>
                  <td><input aria-label={t('unitPrice')} className="n" inputMode="decimal" value={line.unitPrice} onChange={(e) => setLine(i, { unitPrice: e.target.value })} /></td>
                  <td className="n">{amount ? money(lineAmount(amount)) : '—'}</td>
                  <td className="n"><button className="link" onClick={() => setLines(lines.filter((_, j) => j !== i))} disabled={lines.length === 1}>{t('removeLine')}</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="pad"><button className="btn ghost" onClick={() => setLines([...lines, { description: '', quantity: '1', unitPrice: '' }])}>{t('addLine')}</button></div>
      </div>

      <div className="grid">
        <div className="card">
          <label className="check"><input type="checkbox" checked={invoice.chargeGst} onChange={(e) => set('chargeGst', e.target.checked)} /> {t('chargeGst')}</label>
          <label className="check"><input type="checkbox" checked={invoice.chargePst} onChange={(e) => set('chargePst', e.target.checked)} /> {t('chargePst')}</label>
          <label>{t('notes')}<textarea rows={3} value={invoice.notes} onChange={(e) => set('notes', e.target.value)} /></label>
        </div>
        <div className="card totals">
          <div><span>{t('subtotal')}</span><b>{money(totals.subtotal)}</b></div>
          {invoice.chargeGst && <div><span>{t('gst')}</span><b>{money(totals.gst)}</b></div>}
          {invoice.chargePst && <div><span>{t('pst')}</span><b>{money(totals.pst)}</b></div>}
          <div className="grand"><span>{t('total')}</span><b>{money(totals.total)}</b></div>
          {invoice.id && <button className="link danger" onClick={remove}>{t('delete')}</button>}
        </div>
      </div>
    </>
  );
}
