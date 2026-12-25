import type { Cents, Locale } from './money';
import type { LineInput } from './tax';

export type InvoiceStatus = 'draft' | 'sent' | 'paid';

export interface Business {
  name: string;
  address: string;
  email: string;
  gstNumber: string;
  uiLocale: Locale;
}

export interface Client {
  id?: number;
  name: string;
  email: string;
  address: string;
}

export interface Invoice {
  id?: number;
  number: string;
  clientId: number;
  issueDate: string; // YYYY-MM-DD
  dueDate: string;
  locale: Locale; // language the invoice is written in
  chargeGst: boolean;
  chargePst: boolean;
  status: InvoiceStatus;
  notes: string;
  lines: LineInput[];
}

export interface InvoiceRow extends Invoice {
  id: number;
  clientName: string;
  total: Cents;
}

export interface Summary {
  unpaidTotal: Cents;
  unpaidCount: number;
  overdueCount: number;
  paidThisYear: Cents;
  invoiceCount: number;
}
