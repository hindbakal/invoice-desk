import type { Database, SqlJsStatic, SqlValue } from 'sql.js';
import { computeTotals } from './tax';
import { nextInvoiceNumber } from './numbering';
import type { Business, Client, Invoice, InvoiceRow, InvoiceStatus, Summary } from './types';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL UNIQUE,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  issue_date TEXT NOT NULL, due_date TEXT NOT NULL,
  locale TEXT NOT NULL CHECK (locale IN ('en','fr')),
  charge_gst INTEGER NOT NULL, charge_pst INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft','sent','paid')),
  notes TEXT NOT NULL DEFAULT '',
  total_cents INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS invoice_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  description TEXT NOT NULL, quantity REAL NOT NULL, unit_price_cents INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_lines_invoice ON invoice_lines(invoice_id);
`;

export const DEFAULT_BUSINESS: Business = { name: '', address: '', email: '', gstNumber: '', uiLocale: 'en' };

export class ClientInUseError extends Error {}

/** All data access for the app, on top of SQLite (sql.js, so it needs no native build). */
export class Repository {
  readonly db: Database;

  constructor(SQL: SqlJsStatic, data?: Uint8Array) {
    this.db = data ? new SQL.Database(data) : new SQL.Database();
    this.db.run('PRAGMA foreign_keys = ON;');
    this.db.run(SCHEMA);
  }

  export(): Uint8Array {
    return this.db.export();
  }

  private all<T>(sql: string, params: SqlValue[] = []): T[] {
    const stmt = this.db.prepare(sql);
    stmt.bind(params);
    const rows: T[] = [];
    while (stmt.step()) rows.push(stmt.getAsObject() as T);
    stmt.free();
    return rows;
  }

  private one<T>(sql: string, params: SqlValue[] = []): T | undefined {
    return this.all<T>(sql, params)[0];
  }

  private lastId(): number {
    return Number(this.one<{ id: number }>('SELECT last_insert_rowid() AS id')!.id);
  }

  private transaction<T>(fn: () => T): T {
    this.db.run('BEGIN');
    try {
      const result = fn();
      this.db.run('COMMIT');
      return result;
    } catch (error) {
      this.db.run('ROLLBACK');
      throw error;
    }
  }

  // Settings ---------------------------------------------------------------

  getBusiness(): Business {
    const row = this.one<{ value: string }>("SELECT value FROM settings WHERE key = 'business'");
    return row ? { ...DEFAULT_BUSINESS, ...JSON.parse(row.value) } : { ...DEFAULT_BUSINESS };
  }

  saveBusiness(business: Business): Business {
    this.db.run("INSERT INTO settings (key, value) VALUES ('business', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [JSON.stringify(business)]);
    return this.getBusiness();
  }

  // Clients ----------------------------------------------------------------

  listClients(): Client[] {
    return this.all<Client>('SELECT id, name, email, address FROM clients ORDER BY name COLLATE NOCASE');
  }

  getClient(id: number): Client | undefined {
    return this.one<Client>('SELECT id, name, email, address FROM clients WHERE id = ?', [id]);
  }

  saveClient(client: Client): Client {
    if (!client.name.trim()) throw new Error('Client name is required.');
    if (client.id) {
      this.db.run('UPDATE clients SET name = ?, email = ?, address = ? WHERE id = ?', [client.name.trim(), client.email.trim(), client.address.trim(), client.id]);
      return this.getClient(client.id)!;
    }
    this.db.run('INSERT INTO clients (name, email, address) VALUES (?, ?, ?)', [client.name.trim(), client.email.trim(), client.address.trim()]);
    return this.getClient(this.lastId())!;
  }

  deleteClient(id: number): void {
    const used = this.one<{ n: number }>('SELECT COUNT(*) AS n FROM invoices WHERE client_id = ?', [id])!;
    if (used.n > 0) throw new ClientInUseError('This client has invoices.');
    this.db.run('DELETE FROM clients WHERE id = ?', [id]);
  }

  // Invoices ---------------------------------------------------------------

  nextNumber(issueDate: string): string {
    const year = Number(issueDate.slice(0, 4));
    const numbers = this.all<{ number: string }>('SELECT number FROM invoices').map((r) => r.number);
    return nextInvoiceNumber(year, numbers);
  }

  saveInvoice(invoice: Invoice): Invoice {
    if (!invoice.lines.length) throw new Error('An invoice needs at least one line.');
    if (!this.getClient(invoice.clientId)) throw new Error('Unknown client.');
    const total = computeTotals(invoice.lines, { gst: invoice.chargeGst, pst: invoice.chargePst }).total;

    return this.transaction(() => {
      const values: SqlValue[] = [
        invoice.clientId, invoice.issueDate, invoice.dueDate, invoice.locale,
        invoice.chargeGst ? 1 : 0, invoice.chargePst ? 1 : 0, invoice.status, invoice.notes, total,
      ];
      let id = invoice.id;
      if (id) {
        this.db.run(`UPDATE invoices SET client_id = ?, issue_date = ?, due_date = ?, locale = ?, charge_gst = ?, charge_pst = ?,
          status = ?, notes = ?, total_cents = ? WHERE id = ?`, [...values, id]);
        this.db.run('DELETE FROM invoice_lines WHERE invoice_id = ?', [id]);
      } else {
        const number = invoice.number || this.nextNumber(invoice.issueDate);
        this.db.run(`INSERT INTO invoices (client_id, issue_date, due_date, locale, charge_gst, charge_pst, status, notes, total_cents, number)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [...values, number]);
        id = this.lastId();
      }
      invoice.lines.forEach((line, position) => {
        this.db.run('INSERT INTO invoice_lines (invoice_id, position, description, quantity, unit_price_cents) VALUES (?, ?, ?, ?, ?)',
          [id!, position, line.description, line.quantity, line.unitPrice]);
      });
      return this.getInvoice(id!)!;
    });
  }

  getInvoice(id: number): Invoice | undefined {
    const row = this.one<Record<string, SqlValue>>('SELECT * FROM invoices WHERE id = ?', [id]);
    if (!row) return undefined;
    const lines = this.all<{ description: string; quantity: number; unit_price_cents: number }>(
      'SELECT description, quantity, unit_price_cents FROM invoice_lines WHERE invoice_id = ? ORDER BY position', [id],
    ).map((l) => ({ description: l.description, quantity: l.quantity, unitPrice: l.unit_price_cents }));
    return {
      id: Number(row.id), number: String(row.number), clientId: Number(row.client_id),
      issueDate: String(row.issue_date), dueDate: String(row.due_date), locale: row.locale as Invoice['locale'],
      chargeGst: row.charge_gst === 1, chargePst: row.charge_pst === 1, status: row.status as InvoiceStatus,
      notes: String(row.notes), lines,
    };
  }

  listInvoices(): InvoiceRow[] {
    const rows = this.all<Record<string, SqlValue>>(`SELECT i.id, c.name AS client_name, i.total_cents FROM invoices i
      JOIN clients c ON c.id = i.client_id ORDER BY i.issue_date DESC, i.number DESC`);
    return rows.map((r) => ({ ...this.getInvoice(Number(r.id))!, id: Number(r.id), clientName: String(r.client_name), total: Number(r.total_cents) }));
  }

  setStatus(id: number, status: InvoiceStatus): void {
    this.db.run('UPDATE invoices SET status = ? WHERE id = ?', [status, id]);
  }

  deleteInvoice(id: number): void {
    this.db.run('DELETE FROM invoices WHERE id = ?', [id]);
  }

  summary(today: string): Summary {
    const s = this.one<Record<string, number | null>>(`SELECT
        SUM(CASE WHEN status != 'paid' THEN total_cents END) AS unpaid_total,
        SUM(CASE WHEN status != 'paid' THEN 1 ELSE 0 END) AS unpaid_count,
        SUM(CASE WHEN status != 'paid' AND due_date < ? THEN 1 ELSE 0 END) AS overdue_count,
        SUM(CASE WHEN status = 'paid' AND substr(issue_date, 1, 4) = ? THEN total_cents END) AS paid_year,
        COUNT(*) AS n
      FROM invoices`, [today, today.slice(0, 4)])!;
    return {
      unpaidTotal: Number(s.unpaid_total ?? 0), unpaidCount: Number(s.unpaid_count ?? 0),
      overdueCount: Number(s.overdue_count ?? 0), paidThisYear: Number(s.paid_year ?? 0), invoiceCount: Number(s.n ?? 0),
    };
  }
}
