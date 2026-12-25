import { describe, expect, it } from 'vitest';
import { renderInvoiceHtml } from '../src/core/invoiceHtml';
import type { Business, Client, Invoice } from '../src/core/types';

const business: Business = { name: 'Studio Bakal', address: '123 Portage Ave', email: 'hi@studio.example', gstNumber: '123456789 RT0001', uiLocale: 'en' };
const client: Client = { id: 1, name: 'Café <Rivière>', email: 'c@example.com', address: '210 Provencher' };
const invoice: Invoice = {
  id: 1, number: 'INV-2026-0003', clientId: 1, issueDate: '2026-12-01', dueDate: '2026-12-31', locale: 'fr',
  chargeGst: true, chargePst: false, status: 'sent', notes: 'Merci',
  lines: [{ description: 'Site web', quantity: 1, unitPrice: 100000 }],
};

describe('printable invoice', () => {
  it('is written in the invoice language with French tax names', () => {
    const html = renderInvoiceHtml(invoice, business, client);
    expect(html).toContain('<html lang="fr">');
    expect(html).toContain('FACTURE');
    expect(html).toContain('TPS 5 %');
    expect(html).not.toContain('TVD 7 %');
    expect(html).toContain('1 décembre 2026');
  });

  it('shows the totals', () => {
    const html = renderInvoiceHtml({ ...invoice, locale: 'en', chargePst: true }, business, client).replace(/[\u00a0\u202f]/g, ' ');
    expect(html).toContain('$1,000.00');
    expect(html).toContain('$50.00');
    expect(html).toContain('$70.00');
    expect(html).toContain('$1,120.00');
    expect(html).toContain('Due: December 31, 2026');
  });

  it('escapes text typed by the user', () => {
    expect(renderInvoiceHtml(invoice, business, client)).toContain('Café &lt;Rivière&gt;');
  });
});
