import { formatMoney } from './money';
import { computeTotals, lineAmount } from './tax';
import { formatDate, t } from './i18n';
import type { Business, Client, Invoice } from './types';

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const multiline = (value: string): string => escapeHtml(value).replace(/\n/g, '<br>');

/** Printable invoice page, written in the invoice's own language. Used for the PDF export. */
export function renderInvoiceHtml(invoice: Invoice, business: Business, client: Client): string {
  const L = invoice.locale;
  const money = (c: number) => formatMoney(c, L);
  const colon = L === 'fr' ? '\u00a0: ' : ': ';
  const totals = computeTotals(invoice.lines, { gst: invoice.chargeGst, pst: invoice.chargePst });

  const rows = invoice.lines
    .map((line) => `<tr><td>${escapeHtml(line.description)}</td><td class="n">${line.quantity.toLocaleString(L === 'fr' ? 'fr-CA' : 'en-CA')}</td><td class="n">${money(line.unitPrice)}</td><td class="n">${money(lineAmount(line))}</td></tr>`)
    .join('');

  const taxRows = [
    invoice.chargeGst ? `<tr><td>${t(L, 'gst')}</td><td class="n">${money(totals.gst)}</td></tr>` : '',
    invoice.chargePst ? `<tr><td>${t(L, 'pst')}</td><td class="n">${money(totals.pst)}</td></tr>` : '',
  ].join('');

  return `<!DOCTYPE html>
<html lang="${L}"><head><meta charset="utf-8"><title>${escapeHtml(invoice.number)}</title>
<style>
  @page { size: Letter; margin: 18mm 16mm; }
  body { font-family: "Segoe UI", system-ui, sans-serif; color: #1d2433; font-size: 12px; margin: 0; }
  header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #1f4e79; padding-bottom: 14px; }
  .biz h1 { margin: 0 0 4px; font-size: 20px; color: #1f4e79; }
  .biz p, .meta p { margin: 2px 0; color: #4a5468; }
  .meta { text-align: right; }
  .meta h2 { margin: 0 0 6px; font-size: 22px; letter-spacing: 2px; color: #1f4e79; }
  .billto { margin: 22px 0; } .billto h3 { margin: 0 0 4px; font-size: 11px; text-transform: uppercase; color: #6b7385; letter-spacing: .5px; }
  table { width: 100%; border-collapse: collapse; }
  .lines th { background: #eef3f8; color: #1f4e79; text-align: left; padding: 8px; font-size: 11px; text-transform: uppercase; }
  .lines td { padding: 8px; border-bottom: 1px solid #e3e7ee; }
  .n { text-align: right; white-space: nowrap; }
  .totals { width: 45%; margin-left: auto; margin-top: 14px; } .totals td { padding: 5px 8px; }
  .totals .grand td { border-top: 2px solid #1f4e79; font-weight: 700; font-size: 14px; color: #1f4e79; }
  .notes { margin-top: 26px; color: #4a5468; } footer { margin-top: 30px; color: #6b7385; text-align: center; }
</style></head>
<body>
<header>
  <div class="biz"><h1>${escapeHtml(business.name)}</h1><p>${multiline(business.address)}</p><p>${escapeHtml(business.email)}</p>${business.gstNumber ? `<p>${t(L, 'gstNumber')}${colon}${escapeHtml(business.gstNumber)}</p>` : ''}</div>
  <div class="meta"><h2>${t(L, 'invoiceTitle')}</h2><p><b>${t(L, 'invoiceNumber')}</b> ${escapeHtml(invoice.number)}</p><p>${t(L, 'issueDate')}${colon}${formatDate(invoice.issueDate, L)}</p><p>${t(L, 'dueDate')}${colon}${formatDate(invoice.dueDate, L)}</p></div>
</header>
<section class="billto"><h3>${t(L, 'billTo')}</h3><b>${escapeHtml(client.name)}</b><p>${multiline(client.address)}</p><p>${escapeHtml(client.email)}</p></section>
<table class="lines"><thead><tr><th>${t(L, 'description')}</th><th class="n">${t(L, 'quantity')}</th><th class="n">${t(L, 'unitPrice')}</th><th class="n">${t(L, 'amount')}</th></tr></thead><tbody>${rows}</tbody></table>
<table class="totals"><tr><td>${t(L, 'subtotal')}</td><td class="n">${money(totals.subtotal)}</td></tr>${taxRows}<tr class="grand"><td>${t(L, 'total')}</td><td class="n">${money(totals.total)}</td></tr></table>
${invoice.notes ? `<p class="notes">${multiline(invoice.notes)}</p>` : ''}
<footer>${t(L, 'thankYou')}</footer>
</body></html>`;
}
