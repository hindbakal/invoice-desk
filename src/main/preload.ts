import { contextBridge, ipcRenderer } from 'electron';

const invoke = (channel: string) => (...args: unknown[]) => ipcRenderer.invoke(channel, ...args);

// The only bridge between the page and the system: no Node access in the renderer.
contextBridge.exposeInMainWorld('api', {
  getBusiness: invoke('business:get'),
  saveBusiness: invoke('business:save'),
  listClients: invoke('clients:list'),
  saveClient: invoke('clients:save'),
  deleteClient: invoke('clients:delete'),
  listInvoices: invoke('invoices:list'),
  getInvoice: invoke('invoices:get'),
  nextNumber: invoke('invoices:next'),
  saveInvoice: invoke('invoices:save'),
  setStatus: invoke('invoices:status'),
  deleteInvoice: invoke('invoices:delete'),
  exportPdf: invoke('invoices:pdf'),
  summary: invoke('summary'),
});
