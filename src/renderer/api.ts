import type { Business, Client, Invoice, InvoiceRow, InvoiceStatus, Summary } from '../core/types';

export interface Api {
  getBusiness(): Promise<Business>;
  saveBusiness(b: Business): Promise<Business>;
  listClients(): Promise<Client[]>;
  saveClient(c: Client): Promise<Client>;
  deleteClient(id: number): Promise<{ ok: boolean }>;
  listInvoices(): Promise<InvoiceRow[]>;
  getInvoice(id: number): Promise<Invoice | undefined>;
  nextNumber(date: string): Promise<string>;
  saveInvoice(i: Invoice): Promise<Invoice>;
  setStatus(id: number, s: InvoiceStatus): Promise<void>;
  deleteInvoice(id: number): Promise<void>;
  exportPdf(id: number): Promise<{ saved: boolean; filePath?: string }>;
  summary(): Promise<Summary>;
}

declare global {
  interface Window {
    api: Api;
    __go?: (view: string, locale: 'en' | 'fr', invoiceId?: number) => void;
  }
}

export const api = (): Api => window.api;
