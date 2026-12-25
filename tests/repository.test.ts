import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { ClientInUseError, Repository } from '../src/core/repository';
import { seedDemo } from '../src/core/demo';
import type { Invoice } from '../src/core/types';

let SQL: SqlJsStatic;
let repo: Repository;

beforeAll(async () => { SQL = await initSqlJs(); });
beforeEach(() => { repo = new Repository(SQL); });

const draft = (clientId: number, over: Partial<Invoice> = {}): Invoice => ({
  number: '', clientId, issueDate: '2026-12-10', dueDate: '2027-01-09', locale: 'en', chargeGst: true, chargePst: true,
  status: 'draft', notes: '', lines: [{ description: 'Work', quantity: 2, unitPrice: 5000 }], ...over,
});

describe('repository', () => {
  it('saves and reads business settings', () => {
    repo.saveBusiness({ name: 'Studio', address: 'A', email: 'e', gstNumber: 'G', uiLocale: 'fr' });
    expect(repo.getBusiness().uiLocale).toBe('fr');
  });

  it('creates, updates and lists clients by name', () => {
    const b = repo.saveClient({ name: ' Zeta ', email: '', address: '' });
    repo.saveClient({ name: 'alpha', email: '', address: '' });
    repo.saveClient({ ...b, email: 'z@example.com' });
    expect(repo.listClients().map((c) => c.name)).toEqual(['alpha', 'Zeta']);
    expect(repo.getClient(b.id!)!.email).toBe('z@example.com');
  });

  it('numbers new invoices and stores the total with taxes', () => {
    const c = repo.saveClient({ name: 'C', email: '', address: '' });
    const first = repo.saveInvoice(draft(c.id!));
    const second = repo.saveInvoice(draft(c.id!));
    expect([first.number, second.number]).toEqual(['INV-2026-0001', 'INV-2026-0002']);
    expect(repo.listInvoices().find((r) => r.id === first.id)!.total).toBe(11200);
  });

  it('replaces the lines when an invoice is edited', () => {
    const c = repo.saveClient({ name: 'C', email: '', address: '' });
    const inv = repo.saveInvoice(draft(c.id!));
    const edited = repo.saveInvoice({ ...inv, lines: [{ description: 'A', quantity: 1, unitPrice: 100 }, { description: 'B', quantity: 3, unitPrice: 200 }] });
    expect(edited.lines.map((l) => l.description)).toEqual(['A', 'B']);
    expect(edited.number).toBe(inv.number);
  });

  it('refuses an invoice without lines or with an unknown client', () => {
    const c = repo.saveClient({ name: 'C', email: '', address: '' });
    expect(() => repo.saveInvoice(draft(c.id!, { lines: [] }))).toThrow();
    expect(() => repo.saveInvoice(draft(999))).toThrow('Unknown client');
  });

  it('keeps a client that has invoices', () => {
    const c = repo.saveClient({ name: 'C', email: '', address: '' });
    repo.saveInvoice(draft(c.id!));
    expect(() => repo.deleteClient(c.id!)).toThrow(ClientInUseError);
  });

  it('deleting an invoice removes its lines', () => {
    const c = repo.saveClient({ name: 'C', email: '', address: '' });
    const inv = repo.saveInvoice(draft(c.id!));
    repo.deleteInvoice(inv.id!);
    const left = repo.db.exec('SELECT COUNT(*) FROM invoice_lines')[0].values[0][0];
    expect(left).toBe(0);
  });

  it('summarises unpaid, overdue and paid amounts', () => {
    seedDemo(repo, '2026-12-15');
    expect(repo.summary('2026-12-15')).toEqual({
      unpaidTotal: 425600 + 291200 + 12600, unpaidCount: 3, overdueCount: 1, paidThisYear: 285600, invoiceCount: 4,
    });
  });

  it('survives a save and reload of the database file', () => {
    const c = repo.saveClient({ name: 'C', email: '', address: '' });
    repo.saveInvoice(draft(c.id!, { status: 'sent' }));
    const reopened = new Repository(SQL, repo.export());
    expect(reopened.listInvoices()).toHaveLength(1);
    expect(reopened.listInvoices()[0].status).toBe('sent');
  });
});
